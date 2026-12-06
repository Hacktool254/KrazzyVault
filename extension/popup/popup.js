/**
 * KrazzyVault extension popup.
 * 360×500px. Shows: lock status, current site matches, autofill buttons,
 * generator tab, and locked/unlock state.
 */

'use strict';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

let state = { locked: true, entries: [], domain: '', tab: 'vault', generatedPw: '' };

// ─── Render ───────────────────────────────────────────────────────────────────

function render() {
  const root = document.getElementById('root');
  root.innerHTML = state.locked ? renderLocked() : renderUnlocked();
  bindEvents();
}

function renderLocked() {
  return `
    <div style="display:flex;flex-direction:column;gap:0;">
      ${renderHeader(true)}
      <div style="padding:24px 16px;display:flex;flex-direction:column;gap:16px;">
        <div style="text-align:center;">
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="var(--ink3)" stroke-width="1.5" stroke-linecap="round" style="margin:0 auto 12px;">
            <rect x="8" y="18" width="24" height="18" rx="4"/>
            <path d="M13 18V13a7 7 0 0 1 14 0v5"/>
          </svg>
          <p style="color:var(--ink2);font-size:12px;">Vault is locked</p>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          <label style="font-size:11px;color:var(--ink2);text-transform:uppercase;letter-spacing:0.08em;">Master password</label>
          <div style="position:relative;">
            <input id="pw-input" type="password" placeholder="Enter master password" style="
              width:100%;background:var(--surface-el);border:1px solid var(--border);
              border-radius:8px;padding:10px 12px;color:var(--ink);font-size:13px;
              font-family:monospace;outline:none;
            "/>
          </div>
        </div>
        <button id="unlock-btn" style="
          width:100%;background:var(--accent);color:var(--bg);border:none;
          border-radius:8px;padding:11px;font-size:13px;font-weight:600;
          cursor:pointer;
        ">Unlock Vault</button>
        <p id="unlock-error" style="color:var(--danger);font-size:11px;text-align:center;display:none;"></p>
      </div>
    </div>
  `;
}

function renderUnlocked() {
  const tabs = [
    { id: 'vault', label: 'Vault' },
    { id: 'generator', label: 'Generator' },
  ];
  return `
    <div style="display:flex;flex-direction:column;height:100%;">
      ${renderHeader(false)}
      <div style="display:flex;border-bottom:1px solid var(--border);">
        ${tabs.map((t) => `
          <button data-tab="${t.id}" style="
            flex:1;padding:8px;font-size:12px;font-weight:500;
            background:${state.tab === t.id ? 'var(--surface-el)' : 'transparent'};
            color:${state.tab === t.id ? 'var(--accent)' : 'var(--ink2)'};
            border:none;cursor:pointer;border-bottom:2px solid ${state.tab === t.id ? 'var(--accent)' : 'transparent'};
          ">${t.label}</button>
        `).join('')}
      </div>
      <div style="flex:1;overflow-y:auto;">
        ${state.tab === 'vault' ? renderVaultTab() : renderGeneratorTab()}
      </div>
      ${renderFooter()}
    </div>
  `;
}

function renderHeader(locked) {
  return `
    <div style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--border);">
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-linecap="round">
        <rect x="3" y="2" width="12" height="14" rx="2.5"/>
        <circle cx="9" cy="9" r="2"/>
      </svg>
      <span style="font-size:13px;font-weight:600;color:var(--ink);flex:1;">KrazzyVault</span>
      <span style="
        width:8px;height:8px;border-radius:50%;
        background:${locked ? 'var(--warning)' : 'var(--accent)'};
        display:inline-block;
      " title="${locked ? 'Locked' : 'Unlocked'}"></span>
    </div>
  `;
}

function renderVaultTab() {
  const domain = state.domain || window.location.hostname;
  if (state.entries.length === 0) {
    return `
      <div style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:24px 16px;text-align:center;">
        <p style="color:var(--ink2);font-size:12px;">No entries for <strong style="color:var(--ink);">${escHtml(domain)}</strong></p>
        <button id="add-btn" style="
          font-size:12px;color:var(--accent);background:none;border:none;cursor:pointer;padding:4px;
        ">+ Add new entry</button>
      </div>
    `;
  }
  return `
    <div style="padding:8px 0;">
      <p style="padding:6px 12px;font-size:10px;color:var(--ink3);text-transform:uppercase;letter-spacing:0.08em;">
        ${escHtml(domain)} · ${state.entries.length} match${state.entries.length !== 1 ? 'es' : ''}
      </p>
      ${state.entries.map((e) => renderEntryCard(e)).join('')}
    </div>
  `;
}

function renderEntryCard(entry) {
  return `
    <div style="
      display:flex;align-items:center;gap:10px;padding:8px 12px;
      border-bottom:1px solid var(--border);
    ">
      <div style="
        width:28px;height:28px;border-radius:6px;background:var(--surface-el);
        display:flex;align-items:center;justify-content:center;flex-shrink:0;
        border:1px solid var(--border);font-size:11px;color:var(--ink3);font-weight:700;
      ">${escHtml(entry.title.charAt(0).toUpperCase())}</div>
      <div style="flex:1;min-width:0;">
        <p style="font-size:12px;font-weight:500;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(entry.title)}</p>
        <p style="font-size:11px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(entry.username ?? '')}</p>
      </div>
      <div style="display:flex;gap:4px;">
        <button data-action="fill" data-id="${entry.id}" style="
          padding:4px 8px;background:var(--accent);color:var(--bg);
          border:none;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;
        ">Fill</button>
        <button data-action="copy-user" data-user="${escHtml(entry.username ?? '')}" style="
          padding:4px 6px;background:var(--surface-el);color:var(--ink2);
          border:1px solid var(--border);border-radius:6px;font-size:10px;cursor:pointer;
        " title="Copy username">U</button>
      </div>
    </div>
  `;
}

function renderGeneratorTab() {
  return `
    <div style="padding:16px;display:flex;flex-direction:column;gap:12px;">
      <div style="
        background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:12px;
        font-family:monospace;font-size:13px;color:var(--ink);word-break:break-all;min-height:44px;
      ">${state.generatedPw || '—'}</div>
      <div style="display:flex;gap:8px;">
        <button id="gen-btn" style="
          flex:1;background:var(--surface-el);border:1px solid var(--border);
          border-radius:8px;padding:8px;color:var(--ink);font-size:12px;cursor:pointer;
        ">Generate</button>
        <button id="copy-pw-btn" style="
          flex:1;background:var(--accent);color:var(--bg);border:none;
          border-radius:8px;padding:8px;font-size:12px;font-weight:600;cursor:pointer;
        ">Copy</button>
      </div>
    </div>
  `;
}

function renderFooter() {
  return `
    <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-top:1px solid var(--border);">
      <button id="open-app-btn" style="
        font-size:11px;color:var(--ink2);background:none;border:none;cursor:pointer;
      ">Open KrazzyVault ↗</button>
      <button id="lock-btn" style="
        font-size:11px;color:var(--ink3);background:none;border:none;cursor:pointer;
      ">Lock</button>
    </div>
  `;
}

function escHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ─── Events ───────────────────────────────────────────────────────────────────

function bindEvents() {
  // Unlock
  const unlockBtn = $('#unlock-btn');
  if (unlockBtn) {
    unlockBtn.addEventListener('click', async () => {
      const pw = $('#pw-input')?.value;
      if (!pw) return;
      unlockBtn.textContent = 'Unlocking…';
      const resp = await bg({ type: 'unlock', password: pw, vaultPath: '' });
      if (resp?.ok) {
        state.locked = false;
        await loadEntries();
        render();
      } else {
        const err = $('#unlock-error');
        if (err) { err.textContent = 'Incorrect password'; err.style.display = 'block'; }
        unlockBtn.textContent = 'Unlock Vault';
      }
    });
    $('#pw-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') unlockBtn.click();
    });
  }

  // Tab switch
  $$('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tab = btn.dataset.tab;
      render();
    });
  });

  // Autofill
  $$('[data-action="fill"]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        chrome.runtime.sendMessage({ type: 'autofill', tabId: tab.id, entryId: btn.dataset.id });
        window.close();
      }
    });
  });

  // Copy username
  $$('[data-action="copy-user"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard.writeText(btn.dataset.user ?? '');
      btn.textContent = '✓';
      setTimeout(() => { btn.textContent = 'U'; }, 1500);
    });
  });

  // Generator
  $('#gen-btn')?.addEventListener('click', async () => {
    const resp = await bg({ type: 'generate_password', opts: { length: 18, uppercase: true, lowercase: true, digits: true, symbols: true, excludeAmbiguous: true } });
    state.generatedPw = resp?.password ?? '';
    render();
  });
  $('#copy-pw-btn')?.addEventListener('click', () => {
    if (state.generatedPw) navigator.clipboard.writeText(state.generatedPw);
  });

  // Lock
  $('#lock-btn')?.addEventListener('click', async () => {
    await bg({ type: 'unlock', password: '__LOCK__' }); // triggers lock
    state.locked = true;
    state.entries = [];
    render();
  });

  // Open app
  $('#open-app-btn')?.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'open_app' });
    window.close();
  });
}

// ─── Background helper ────────────────────────────────────────────────────────

function bg(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (resp) => resolve(resp ?? null));
  });
}

async function loadEntries() {
  const status = await bg({ type: 'get_status' });
  state.domain = status?.domain ?? '';
  state.locked = status?.locked ?? true;

  if (!state.locked) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.url) {
      const domain = new URL(tab.url).hostname;
      const resp = await bg({ type: 'get_matches', domain });
      state.entries = resp?.entries ?? [];
    }
  }
}

// ─── Init ─────────────────────────────────────────────────────────────────────

(async () => {
  await loadEntries();
  render();
})();
