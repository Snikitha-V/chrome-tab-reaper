const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
function harness() {
  let now = 1000000; const session = {}, local = {}; const events = {}; const tabs = [{id:1, windowId:1, active:true, pinned:false, url:'https://example.com/', title:'Example'}, {id:2, windowId:1, active:false, pinned:false, url:'https://other.test/', title:'Other'}];
  const event = name => ({addListener(fn) { events[name] = fn; }});
  const area = data => ({async get(key) { return {[key]: data[key]}; }, async set(values) { Object.assign(data, structuredClone(values)); }, async remove(key) { delete data[key]; }});
  const chrome = {storage:{session:area(session),local:area(local)}, windows:{WINDOW_ID_NONE:-1, async update(id, changes){return {id, ...changes}}, async getLastFocused(){return {id:1,focused:true}}, onFocusChanged:event('focus')}, alarms:{async create(){},onAlarm:event('alarm')}, tabs:{async get(id){const tab=tabs.find(t=>t.id===id); if (!tab) throw new Error('No tab'); return tab},async update(id,changes){const tab=tabs.find(t=>t.id===id); if (!tab) throw new Error('No tab'); if (changes.active) { for (const t of tabs) if (t.windowId===tab.windowId) t.active=false; tab.active=true; } return tab},async query(query){return query.active ? tabs.filter(t=>t.active) : tabs.slice()},async sendMessage(){},async remove(id){tabs.splice(tabs.findIndex(t=>t.id===id),1)},onActivated:event('activated'),onCreated:event('created'),onRemoved:event('removed'),onUpdated:event('updated')}, scripting:{async insertCSS(){},async executeScript(){}}, commands:{onCommand:event('command')},runtime:{id:'extension',onStartup:event('startup'),onMessage:event('message')}};
  class FakeDate extends Date { constructor(...args){super(...(args.length ? args : [now]))} static now(){return now} }
  const startWorker = () => vm.runInNewContext(fs.readFileSync('background.js','utf8'), {chrome, Date:FakeDate, URL, console, setTimeout, Promise});
  startWorker();
  const flush = () => new Promise(resolve => setTimeout(resolve, 10));
  const send = message => new Promise(resolve => events.message(message,{id:'extension'},resolve));
  return {events,tabs,session,local,chrome,flush,send,startWorker,advance(ms){now+=ms}};
}
test('inactivity, focus, pinned tabs, revival, settings and browser restart', async () => {
  const h=harness(); await h.flush();
  await h.send({type:'save-settings',settings:{minutes:0.1,style:'cat',smoke:20,saturation:30,debug:false}});
  h.advance(6100); h.events.alarm({name:'ghost-watch'}); await h.flush();
  let data=await h.send({type:'get-popup'}); assert.deepEqual(Array.from(data.ghosts,x=>x.id),[2]); assert.equal(data.settings.style,'cat');
  h.tabs[0].active=false; h.tabs[1].active=true; h.events.activated({tabId:2,windowId:1}); await h.flush();
  assert.equal((await h.send({type:'get-popup'})).ghosts.length,1, 'viewing does not revive');
  h.events.command('revive-tab'); await h.flush(); assert.equal((await h.send({type:'get-popup'})).ghosts.length,0);
  h.events.focus(-1); await h.flush(); h.advance(6100); h.events.alarm({name:'ghost-watch'}); await h.flush();
  assert.equal((await h.send({type:'get-popup'})).ghosts.length,2, 'selected tab ages when browser loses focus');
  h.tabs[0].pinned=true; h.events.updated(1,{pinned:true},h.tabs[0]); await h.flush(); assert.equal((await h.send({type:'get-popup'})).ghosts.length,1);
  h.events.startup(); await h.flush(); data=await h.send({type:'get-popup'}); assert.equal(data.ghosts.length,0); assert.equal(data.settings.style,'cat');
});
test('service worker session survives an alarm and invalid settings are clamped', async () => {
  const h=harness(); await h.flush(); const result=await h.send({type:'save-settings',settings:{minutes:-2,style:'bogus',smoke:999,saturation:-5}});
  assert.equal(result.settings.minutes,.1); assert.equal(result.settings.style,'sheet'); assert.equal(result.settings.smoke,100); assert.equal(result.settings.saturation,0);
  h.advance(6100); h.events.alarm({name:'ghost-watch'}); await h.flush(); assert.equal((await h.send({type:'get-popup'})).ghosts.length,1);
});
test('returning after the threshold ghosts a tab even before the alarm fires', async () => {
  const h = harness(); await h.flush();
  await h.send({type:'save-settings',settings:{minutes:0.1}});
  h.advance(6100);
  h.tabs[0].active = false; h.tabs[1].active = true;
  h.events.activated({tabId:2,windowId:1}); await h.flush();
  assert.deepEqual(Array.from((await h.send({type:'get-popup'})).ghosts,x=>x.id),[2]);
});

test('worker restart retains haunted state and settings', async () => {
  const h = harness(); await h.flush();
  await h.send({type:'save-settings',settings:{minutes:0.1,style:'cat'}});
  h.advance(6100); h.events.alarm({name:'ghost-watch'}); await h.flush();
  h.startWorker(); await h.flush();
  const data = await h.send({type:'get-popup'});
  assert.deepEqual(Array.from(data.ghosts,x=>x.id),[2]);
  assert.equal(data.settings.style,'cat');
});
test('reaper closes a restricted page when script injection fails', async () => {
  const h = harness(); await h.flush();
  h.tabs[0].url = 'chrome://extensions/';
  h.chrome.scripting.insertCSS = async () => { throw new Error('Cannot access page'); };
  h.events.command('close-tab'); await h.flush();
  assert.equal(h.tabs.some(tab => tab.id === 1), false);
});
test('returning to Chrome after the threshold does not erase the haunting', async () => {
  const h = harness(); await h.flush();
  await h.send({type:'save-settings',settings:{minutes:0.1}});
  h.events.focus(-1); await h.flush(); h.advance(6100);
  h.events.focus(1); await h.flush();
  const ids = Array.from((await h.send({type:'get-popup'})).ghosts,x=>x.id);
  assert.ok(ids.includes(1));
});

test('opening a graveyard entry focuses its exact tab without reviving it', async () => {
  const h = harness(); await h.flush();
  await h.send({type:'save-settings',settings:{minutes:0.1}});
  h.advance(6100); h.events.alarm({name:'ghost-watch'}); await h.flush();
  const result = await h.send({type:'open-ghost',tabId:2});
  assert.equal(result.ok, true);
  assert.equal(h.tabs.find(t => t.id === 2).active, true);
  assert.deepEqual(Array.from((await h.send({type:'get-popup'})).ghosts, x=>x.id), [2]);
});
test('bulk close only removes requested eligible haunted tabs', async () => {
  const h = harness(); await h.flush();
  await h.send({type:'save-settings',settings:{minutes:0.1}});
  h.advance(6100); h.events.alarm({name:'ghost-watch'}); await h.flush();
  const result = await h.send({type:'close-ghosts',tabIds:[1,2,2,999]});
  assert.equal(result.closed, 1); assert.equal(result.failed, 0);
  assert.deepEqual(h.tabs.map(tab => tab.id), [1]);
});
test('bulk close skips a ghost that was pinned after confirmation', async () => {
  const h = harness(); await h.flush();
  await h.send({type:'save-settings',settings:{minutes:0.1}});
  h.advance(6100); h.events.alarm({name:'ghost-watch'}); await h.flush();
  h.tabs[1].pinned = true;
  const result = await h.send({type:'close-ghosts',tabIds:[2]});
  assert.equal(result.closed, 0); assert.equal(h.tabs.length, 2);
});
