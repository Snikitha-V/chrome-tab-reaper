const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
test('haunted scene scatters static selected visitors and clears on revival', () => {
  let listener, currentHost;
  function element(tag) {
    const el = {tag, dataset:{}, children:[], style:{setProperty(){}}, append(child){this.children.push(child)}, remove(){this.removed=true}, attachShadow(){return this.shadow=element('shadow')}};
    return el;
  }
  const root = element('html'); root.classList={toggle(){}}; root.append = child => { currentHost=child; };
  const head = element('head'); head.lastElementChild=null; head.append=child=>{child.isConnected=true; head.lastElementChild=child};
  const document={documentElement:root,head,createElement:element,querySelectorAll(){return []}};
  const chrome={runtime:{getURL:path=>`extension://${path}`,onMessage:{addListener(fn){listener=fn}}}};
  vm.runInNewContext(fs.readFileSync('content.js','utf8'),{window:{},document,chrome,MutationObserver:class {observe(){} disconnect(){}},setTimeout});
  listener({type:'scene',haunted:true,settings:{style:'cat',smoke:45,saturation:45}});
  const ghosts=currentHost.shadow.children.filter(node=>node.className==='ghost');
  assert.equal(ghosts.length,11); assert.ok(ghosts.every(ghost=>ghost.src==='extension://assets/cat.png' && ghost.alt===''));
  const css=currentHost.shadow.children[0].textContent;
  assert.match(css,/pointer-events:none/); assert.doesNotMatch(css,/animation:float|animation:mist/);
  const old=currentHost;
  listener({type:'scene',haunted:false,settings:{style:'cat',smoke:45,saturation:45}});
  assert.equal(old.removed,true);
});
