/**
 * KrazzyVault background service worker.
 * Connects to the desktop app via Chrome Native Messaging.
 * Listens for tab updates, queries vault for matches, updates badge count.
 */

const NATIVE_HOST = 'com.krazzyvault.nativehost';

let nativePort = null;
let vaultLocked = true;
let pendingRequests = new Map(); // requestId -> { resolve, reject }
let requestCounter = 0;
let currentTabDomain = null;
let matchCount = 0;

// ─── Native messaging connection ─────────────────────────────────────────────

function connectNative() {
  try {
    nativePort = chrome.runtime.connectNative(NATIVE_HOST);

    nativePort.onMessage.addListener((msg) => {
      if (msg.requestId && pendingRequests.has(msg.requestId)) {
        const { resolve } = pendingRequests.get(msg.requestId);
        pendingRequests.delete(msg.requestId);
        resolve(msg);
        return;
      }

      // Unsolicited messages (e.g. vault-locked event)
      if (msg.type === 'vault_locked') {
        vaultLocked = true;
        updateBadge();
      } else if (msg.type === 'vault_unlocked') {
        vaultLocked = false;
        if (currentTabDomain) queryMatches(currentTabDomain);
      }
    });

    nativePort.onDisconnect.addListener(() => {
      nativePort = null;
      vaultLocked = true;
      updateBadge();
      // Reconnect after 5s
      setTimeout(connectNative, 5000);
    });
  } catch (e) {
    // Native host not installed yet
    nativePort = null;
  }
}

function sendToNative(message) {
  return new Promise((resolve, reject) => {
    if (!nativePort) {
      reject(new Error('Native host not connected'));
      return;
    }
    const requestId = ++requestCounter;
    pendingRequests.set(requestId, { resolve, reject });
    nativePort.postMessage({ ...message, requestId });
    // Timeout after 5s
    setTimeout(() => {
      if (pendingRequests.has(requestId)) {
        pendingRequests.delete(requestId);
        reject(new Error('Request timed out'));
      }
    }, 5000);
  });
}

// ─── Domain extraction (eTLD+1) ───────────────────────────────────────────────

function getDomain(url) {
  try {
    const u = new URL(url);
    const parts = u.hostname.split('.');
    if (parts.length >= 2) return parts.slice(-2).join('.');
    return u.hostname;
  } catch {
    return null;
  }
}

// ─── Badge ───────────────────────────────────────────────────────────────────

function updateBadge(count) {
  if (vaultLocked) {
    chrome.action.setBadgeText({ text: '🔒' });
    chrome.action.setBadgeBackgroundColor({ color: '#4A4A5E' });
  } else if (count != null && count > 0) {
    chrome.action.setBadgeText({ text: String(count) });
    chrome.action.setBadgeBackgroundColor({ color: '#00C896' });
  } else {
    chrome.action.setBadgeText({ text: '' });
  }
}

// ─── Query vault for matching entries ────────────────────────────────────────

async function queryMatches(domain) {
  if (!domain || !nativePort || vaultLocked) return;
  try {
    const resp = await sendToNative({ type: 'query_entries', domain });
    matchCount = resp.entries?.length ?? 0;
    updateBadge(matchCount);
    // Notify content scripts on this tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, { type: 'kv_matches', count: matchCount, entries: resp.entries ?? [] });
    }
  } catch {
    // ignore
  }
}

// ─── Tab listeners ───────────────────────────────────────────────────────────

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active && tab.url) {
    const domain = getDomain(tab.url);
    currentTabDomain = domain;
    queryMatches(domain);
  }
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (tab?.url) {
    const domain = getDomain(tab.url);
    currentTabDomain = domain;
    queryMatches(domain);
  }
});

// ─── Message from popup or content script ────────────────────────────────────

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'get_status') {
    sendResponse({ locked: vaultLocked, matchCount, domain: currentTabDomain });
    return true;
  }

  if (msg.type === 'autofill') {
    const { tabId, username, password } = msg;
    chrome.tabs.sendMessage(tabId, { type: 'kv_fill', username, password });
    sendResponse({ ok: true });
    return true;
  }

  if (msg.type === 'save_entry') {
    sendToNative({ type: 'create_entry', entry: msg.entry })
      .then((r) => sendResponse({ ok: r.success }))
      .catch((e) => sendResponse({ ok: false, error: e.message }));
    return true;
  }

  if (msg.type === 'unlock') {
    sendToNative({ type: 'unlock', password: msg.password, vaultPath: msg.vaultPath })
      .then((r) => {
        if (r.success) vaultLocked = false;
        sendResponse({ ok: r.success });
        if (r.success && currentTabDomain) queryMatches(currentTabDomain);
      })
      .catch((e) => sendResponse({ ok: false, error: e.message }));
    return true;
  }

  if (msg.type === 'generate_password') {
    sendToNative({ type: 'generate_password', opts: msg.opts })
      .then((r) => sendResponse({ password: r.password }))
      .catch((e) => sendResponse({ error: e.message }));
    return true;
  }
});

// ─── Init ────────────────────────────────────────────────────────────────────

connectNative();
updateBadge();
