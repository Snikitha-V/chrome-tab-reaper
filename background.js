/* Session storage survives service-worker suspension but is cleared on browser restart. */
const DEFAULTS = { minutes: 180, style: 'sheet', smoke: 45, saturation: 45, debug: false };
const ALARM = 'ghost-watch';
// Chrome error messages can contain full URLs; remove them before logging.
const safeError = error => String(error?.message || error).replace(/https?:\/\/\S+/gi, '[URL]');
let queue = Promise.resolve();
function enqueue(name, fn) {
  queue = queue.then(fn).catch(error => console.error(`[Do or Dies ${new Date().toISOString()}] ${name} failed`, safeError(error)));
  return queue;
}
async function log(message, context = {}) {
  const { settings } = await chrome.storage.local.get('settings');
  if (settings?.debug) console.info(`[Do or Dies ${new Date().toISOString()}] ${message}`, context);
}
function normalize(input = {}) {
  const number = (value, fallback, min, max) => Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Number(value))) : fallback;
  return { minutes: number(input.minutes, 180, 0.1, 10080), style: ['sheet', 'cat', 'scrooge', 'wisp'].includes(input.style) ? input.style : 'sheet', smoke: number(input.smoke, 45, 0, 100), saturation: number(input.saturation, 45, 0, 100), debug: input.debug === true };
}
async function settings() { return normalize((await chrome.storage.local.get('settings')).settings); }
function eligible(tab) { return !!tab && !tab.pinned && /^https?:\/\//i.test(tab.url || ''); }
async function state() { return (await chrome.storage.session.get('haunt')).haunt || { tabs: {}, focusedWindow: chrome.windows.WINDOW_ID_NONE }; }
async function save(s) { await chrome.storage.session.set({ haunt: s }); }
async function paint(tabId, haunted, opts, action) {
  try {
    await chrome.scripting.insertCSS({ target: { tabId }, files: ['content.css'] });
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    await chrome.tabs.sendMessage(tabId, { type: 'scene', haunted, settings: opts, action });
    return true;
  } catch (error) {
    await log('Page effects unavailable', { tabId, reason: safeError(error) });
    return false;
  }
}
async function reconcile() {
  const s = await state(), opts = await settings(), tabs = await chrome.tabs.query({}), now = Date.now();
  const known = new Set(tabs.map(t => String(t.id)));
  for (const id of Object.keys(s.tabs)) if (!known.has(id)) delete s.tabs[id];
  for (const tab of tabs) {
    if (!eligible(tab)) { if (s.tabs[tab.id]?.ghost) await paint(tab.id, false, opts); delete s.tabs[tab.id]; continue; }
    let record = s.tabs[tab.id];
    if (!record) record = s.tabs[tab.id] = { inactiveSince: now, ghost: false };
    const viewing = tab.active && tab.windowId === s.focusedWindow;
    // Check the elapsed inactive period before a visit clears its timestamp.
    if (!record.ghost && record.inactiveSince !== null && now - record.inactiveSince >= opts.minutes * 60000) {
      record.ghost = true;
      await log('Tab ghosted', { tabId: tab.id });
      await paint(tab.id, true, opts);
    }
    if (viewing) record.inactiveSince = null;
    else if (record.inactiveSince === null) record.inactiveSince = now;
  }
  await save(s);
}
async function initialize() {
  const existing = await chrome.storage.session.get('haunt');
  if (!existing.haunt) {
    let focusedWindow = chrome.windows.WINDOW_ID_NONE;
    try { const win = await chrome.windows.getLastFocused(); if (win.focused) focusedWindow = win.id; } catch (_) { /* no browser window */ }
    await save({ tabs: {}, focusedWindow });
    await log('Browser session initialized');
  } else await log('Service worker resumed');
  await chrome.alarms.create(ALARM, { periodInMinutes: 0.5 });
  await reconcile();
}
enqueue('startup', initialize);
chrome.runtime.onStartup.addListener(() => enqueue('browser startup', async () => { await chrome.storage.session.remove('haunt'); await initialize(); }));
chrome.alarms.onAlarm.addListener(alarm => { if (alarm.name === ALARM) enqueue('alarm', reconcile); });
chrome.tabs.onActivated.addListener(info => enqueue('tab activation', async () => { await log('Tab activated', { tabId: info.tabId, windowId: info.windowId }); await reconcile(); }));
chrome.windows.onFocusChanged.addListener(id => enqueue('window focus', async () => { const s = await state(); s.focusedWindow = id; await save(s); await log('Window focus changed', { windowId: id }); await reconcile(); }));
chrome.tabs.onCreated.addListener(() => enqueue('tab created', reconcile));
chrome.tabs.onRemoved.addListener(id => enqueue('tab removed', async () => { const s = await state(); delete s.tabs[id]; await save(s); await log('Tab closed', { tabId: id }); }));
chrome.tabs.onUpdated.addListener((id, change, tab) => enqueue('tab updated', async () => {
  if (change.pinned !== undefined || change.url) await reconcile();
  if (change.status === 'complete' && eligible(tab)) { const s = await state(); if (s.tabs[id]?.ghost) await paint(id, true, await settings()); }
}));
chrome.commands.onCommand.addListener(command => enqueue('shortcut', async () => {
  if (!['revive-tab', 'close-tab'].includes(command)) return;
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id) return;
  const opts = await settings(), s = await state();
  if (command === 'revive-tab') {
    if (s.tabs[tab.id]) { s.tabs[tab.id].ghost = false; s.tabs[tab.id].inactiveSince = null; await save(s); }
    await paint(tab.id, false, opts, 'fairy');
    await log('Tab revived', { tabId: tab.id });
  } else {
    const animated = await paint(tab.id, !!s.tabs[tab.id]?.ghost, opts, 'reaper');
    await log('Reaper summoned', { tabId: tab.id, animated });
    if (animated) await new Promise(resolve => setTimeout(resolve, 1200));
    try { await chrome.tabs.remove(tab.id); } catch (error) { await log('Tab close failed', { tabId: tab.id, reason: safeError(error) }); }
  }
}));
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id) return;
  if (message.type === 'open-ghost') { enqueue('open ghost', async () => {
    try {
      const s = await state();
      if (!Number.isInteger(message.tabId) || !s.tabs[message.tabId]?.ghost) { respond({ ok: false }); return; }
      const tab = await chrome.tabs.get(message.tabId);
      if (!eligible(tab)) { respond({ ok: false }); return; }
      await chrome.windows.update(tab.windowId, { focused: true });
      await chrome.tabs.update(tab.id, { active: true });
      respond({ ok: true });
    } catch (_) { respond({ ok: false }); }
  }); return true; }
  if (message.type === 'close-ghosts') { enqueue('close ghosts', async () => {
    const s = await state(); let closed = 0, failed = 0;
    const ids = Array.isArray(message.tabIds) ? [...new Set(message.tabIds.filter(Number.isInteger))] : [];
    for (const id of ids) {
      if (!s.tabs[id]?.ghost) continue;
      try { const tab = await chrome.tabs.get(id); if (!eligible(tab)) continue; await chrome.tabs.remove(id); closed++; }
      catch (_) { failed++; }
    }
    respond({ closed, failed });
  }); return true; }
  if (message.type === 'get-popup') { enqueue('popup', async () => { await reconcile(); const s = await state(); const tabs = await chrome.tabs.query({}); respond({ settings: await settings(), ghosts: tabs.filter(t => s.tabs[t.id]?.ghost && eligible(t)).map(t => ({ id: t.id, title: t.title || 'Untitled', site: new URL(t.url).hostname })) }); }); return true; }
  if (message.type === 'save-settings') { enqueue('settings', async () => { const opts = normalize(message.settings); await chrome.storage.local.set({ settings: opts }); await log('Settings changed', opts); await reconcile(); const s = await state(); for (const id of Object.keys(s.tabs)) if (s.tabs[id].ghost) await paint(Number(id), true, opts); respond({ settings: opts }); }); return true; }
});
