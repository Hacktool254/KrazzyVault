/**
 * KrazzyVault autofill content script.
 * Detects login forms, injects a Shadow DOM badge into password/username fields,
 * and handles fill requests from the background service worker.
 *
 * Shadow DOM is used to isolate all injected styles (devrules §7).
 */

'use strict';

const KV_ATTR = 'data-kv-injected';

// ─── Form detection heuristics ───────────────────────────────────────────────

function findLoginForms() {
  const forms = [];
  const passwordFields = document.querySelectorAll('input[type="password"]');

  passwordFields.forEach((pwField) => {
    if (pwField.hasAttribute(KV_ATTR)) return;

    // Walk up to find a containing form or nearby username field
    const form = pwField.closest('form');
    const container = form ?? pwField.parentElement?.parentElement ?? pwField.parentElement;

    const userField = container?.querySelector(
      'input[type="email"], input[type="text"], input[autocomplete="username"], input[autocomplete="email"], input[name*="user"], input[name*="email"], input[id*="user"], input[id*="email"]'
    ) ?? null;

    forms.push({ pwField, userField, form });
  });

  return forms;
}

// ─── Badge injection ─────────────────────────────────────────────────────────

function injectBadge(field, entries) {
  if (field.hasAttribute(KV_ATTR)) return;
  field.setAttribute(KV_ATTR, 'true');

  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'position:relative;display:inline-block;width:100%;';

  field.parentNode.insertBefore(wrapper, field);
  wrapper.appendChild(field);

  const shadowHost = document.createElement('span');
  shadowHost.style.cssText = 'position:absolute;right:8px;top:50%;transform:translateY(-50%);z-index:2147483647;';
  wrapper.appendChild(shadowHost);

  const shadow = shadowHost.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = `
    .kv-badge {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      border-radius: 4px;
      background: #0A0A0F;
      border: 1px solid rgba(0,200,150,0.4);
      cursor: pointer;
      user-select: none;
    }
    .kv-badge:hover { border-color: #00C896; }
    .kv-dropdown {
      position: absolute;
      right: 0;
      top: 26px;
      width: 240px;
      background: #111118;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 8px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.5);
      overflow: hidden;
      z-index: 2147483647;
    }
    .kv-entry {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      cursor: pointer;
      font-size: 13px;
      font-family: system-ui, sans-serif;
      color: #F0F0F5;
      border-bottom: 1px solid rgba(255,255,255,0.06);
    }
    .kv-entry:last-child { border-bottom: none; }
    .kv-entry:hover { background: rgba(255,255,255,0.05); }
    .kv-entry-name { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .kv-entry-user { font-size: 11px; color: #8A8A9E; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .kv-no-match { padding: 10px 12px; font-size: 12px; color: #8A8A9E; font-family: system-ui; }
    .kv-locked { padding: 10px 12px; font-size: 12px; color: #D4944A; font-family: system-ui; }
  `;
  shadow.appendChild(style);

  const badge = document.createElement('div');
  badge.className = 'kv-badge';
  // KrazzyVault shield icon as inline SVG
  badge.innerHTML = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#00C896" stroke-width="1.5" stroke-linecap="round"><path d="M6 1L2 3v3c0 2.2 1.8 4 4 4s4-1.8 4-4V3L6 1z"/></svg>`;
  shadow.appendChild(badge);

  let dropdownVisible = false;
  let dropdown = null;

  badge.addEventListener('click', (e) => {
    e.stopPropagation();
    if (dropdownVisible) {
      dropdown?.remove();
      dropdownVisible = false;
      return;
    }

    dropdown = document.createElement('div');
    dropdown.className = 'kv-dropdown';

    if (!entries || entries.length === 0) {
      const noMatch = document.createElement('div');
      noMatch.className = 'kv-no-match';
      noMatch.textContent = 'No entries for this site';
      dropdown.appendChild(noMatch);
    } else {
      entries.slice(0, 5).forEach((entry) => {
        const item = document.createElement('div');
        item.className = 'kv-entry';
        item.innerHTML = `
          <div style="flex:1;min-width:0;">
            <div class="kv-entry-name">${escapeHtml(entry.title)}</div>
            <div class="kv-entry-user">${escapeHtml(entry.username ?? '')}</div>
          </div>
          <span style="color:#00C896;font-size:11px;font-family:system-ui;">Fill</span>
        `;
        item.addEventListener('click', (e) => {
          e.stopPropagation();
          // Dispatch fill request back to background
          document.dispatchEvent(new CustomEvent('kv:fill-request', {
            detail: { username: entry.username, password: '***' }, // password fetched by background
          }));
          chrome.runtime.sendMessage({ type: 'autofill', tabId: null, entryId: entry.id });
          dropdown?.remove();
          dropdownVisible = false;
        });
        dropdown.appendChild(item);
      });
    }

    shadow.appendChild(dropdown);
    dropdownVisible = true;

    // Close on outside click
    document.addEventListener('click', () => {
      dropdown?.remove();
      dropdownVisible = false;
    }, { once: true });
  });
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ─── Fill handler ─────────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'kv_fill') {
    const forms = findLoginForms();
    if (forms.length > 0) {
      const { pwField, userField } = forms[0];
      if (userField && msg.username) {
        setNativeValue(userField, msg.username);
      }
      if (msg.password) {
        setNativeValue(pwField, msg.password);
      }
    }
  }

  if (msg.type === 'kv_matches') {
    const forms = findLoginForms();
    forms.forEach(({ pwField }) => injectBadge(pwField, msg.entries ?? []));
  }
});

// React/Vue-compatible value setter
function setNativeValue(element, value) {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
  nativeInputValueSetter?.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

// ─── Save prompt (on form submit) ────────────────────────────────────────────

document.addEventListener('submit', (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;

  const pwField = form.querySelector('input[type="password"]');
  const userField = form.querySelector('input[type="email"], input[type="text"], input[autocomplete="username"]');

  if (!pwField || !userField) return;

  const username = userField.value;
  const password = pwField.value;
  if (!username || !password) return;

  chrome.runtime.sendMessage({
    type: 'prompt_save',
    domain: window.location.hostname,
    username,
    password,
  });
}, true);

// ─── Initial injection after page load ───────────────────────────────────────

chrome.runtime.sendMessage({ type: 'get_status' }, (resp) => {
  if (resp && !resp.locked && resp.matchCount > 0) {
    // We need to get entries — ask background for them
    chrome.runtime.sendMessage({ type: 'get_matches', domain: resp.domain }, (matchResp) => {
      if (matchResp?.entries) {
        const forms = findLoginForms();
        forms.forEach(({ pwField }) => injectBadge(pwField, matchResp.entries));
      }
    });
  } else {
    // Still inject badge (shows "no entries" state)
    const forms = findLoginForms();
    forms.forEach(({ pwField }) => injectBadge(pwField, []));
  }
});
