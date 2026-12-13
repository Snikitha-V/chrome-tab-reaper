const form = document.querySelector('#settings');
const byId = id => document.getElementById(id);
const styleInputs = [...document.querySelectorAll('input[name="style"]')];
let ghosts = [], debug = false;
function fill(settings) {
  for (const name of ['minutes', 'smoke', 'saturation']) byId(name).value = settings[name];
  debug = settings.debug;
  const style = styleInputs.find(input => input.value === settings.style) || styleInputs[0];
  style.checked = true;
  updateRanges();
}
function updateRanges() {
  for (const name of ['smoke', 'saturation']) byId(`${name}-value`).textContent = `${byId(name).value}%`;
  document.documentElement.style.setProperty('--preview-smoke', byId('smoke').value / 100);
  document.documentElement.style.setProperty('--preview-saturation', `${byId('saturation').value}%`);
}
for (const name of ['smoke', 'saturation']) byId(name).addEventListener('input', updateRanges);
function renderGhosts() {
  const list = byId('ghosts'); list.replaceChildren();
  byId('count').textContent = ghosts.length;
  byId('count-label').textContent = ghosts.length === 1 ? 'ghost' : 'ghosts';
  byId('kill-all').disabled = ghosts.length === 0;
  if (!ghosts.length) { const empty = document.createElement('p'); empty.className = 'empty'; empty.textContent = 'All quiet in the graveyard. Your tabs are very much alive.'; list.append(empty); }
  for (const ghost of ghosts) {
    const row = document.createElement('button'); row.type = 'button'; row.className = 'ghost-row'; row.setAttribute('aria-label', `Open ${ghost.title} — ${ghost.site}`);
    row.addEventListener('click', async () => {
      try { const result = await chrome.runtime.sendMessage({ type: 'open-ghost', tabId: ghost.id }); if (result?.ok) window.close(); else { byId('status').textContent = 'That tab is no longer available.'; await load(); } }
      catch (_) { byId('status').textContent = 'Could not open that tab.'; }
    });
    const icon = document.createElement('span'); icon.className = 'row-icon'; icon.textContent = '♧'; icon.setAttribute('aria-hidden', 'true');
    const details = document.createElement('div'), title = document.createElement('strong'), site = document.createElement('small');
    title.textContent = ghost.title; title.title = ghost.title; site.textContent = ghost.site; site.title = ghost.site;
    details.append(title, site); row.append(icon, details); list.append(row);
  }
}
byId('kill-all').addEventListener('click', async () => {
  const ids = ghosts.map(ghost => ghost.id);
  if (!ids.length || !window.confirm(`Close ${ids.length} haunted ${ids.length === 1 ? 'tab' : 'tabs'}? Unsaved changes may be lost.`)) return;
  byId('kill-all').disabled = true;
  try {
    const result = await chrome.runtime.sendMessage({ type: 'close-ghosts', tabIds: ids });
    if (!result || !Number.isInteger(result.closed) || !Number.isInteger(result.failed)) {
      await load();
      byId('status').textContent = 'Extension update needed. Reload it from chrome://extensions and try again.';
      return;
    }
    await load();
    byId('status').textContent = result.failed ? `Could not close ${result.failed} tab${result.failed === 1 ? '' : 's'}.` : `Closed ${result.closed} haunted tab${result.closed === 1 ? '' : 's'}.`;
  } catch (_) { byId('status').textContent = 'Could not close haunted tabs.'; await load(); }
});
async function load() {
  try {
    const data = await chrome.runtime.sendMessage({ type: 'get-popup' });
    fill(data.settings); ghosts = data.ghosts; renderGhosts();
  } catch (error) { byId('ghosts').textContent = 'The graveyard could not be loaded. Try reopening the popup.'; console.error(`[Do or Dies ${new Date().toISOString()}] Popup load failed`, error.message); }
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  const settings = { minutes: byId('minutes').value, style: styleInputs.find(input => input.checked)?.value || 'sheet', smoke: byId('smoke').value, saturation: byId('saturation').value, debug };
  try { const result = await chrome.runtime.sendMessage({ type: 'save-settings', settings }); fill(result.settings); byId('status').textContent = 'Settings saved'; await load(); }
  catch (error) { byId('status').textContent = 'Could not save settings.'; console.error(`[Do or Dies ${new Date().toISOString()}] Settings save failed`, error.message); }
});
byId('shortcuts').addEventListener('click', event => { event.preventDefault(); chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }); });
load();
