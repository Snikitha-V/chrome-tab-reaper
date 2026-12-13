(() => {
  if (window.__doOrDiesInstalled) return;
  window.__doOrDiesInstalled = true;
  let host, icon, observer;
  const artwork = style => ({ sheet: 'assets/sheet.png', cat: 'assets/cat.png', scrooge: 'assets/hat.png' }[style] || 'assets/sheet.png');
  function favicon(on, style) {
    if (on) {
      const href = chrome.runtime.getURL(artwork(style));
      if (!icon || !icon.isConnected) {
        observer?.disconnect();
        document.querySelectorAll('link[data-do-or-dies]').forEach(n => n.remove());
        icon = document.createElement('link'); icon.rel = 'icon'; icon.type = 'image/png'; icon.dataset.doOrDies = 'true';
        document.head?.append(icon);
        observer = new MutationObserver(() => { if (icon?.isConnected && icon !== document.head.lastElementChild) document.head.append(icon); });
        if (document.head) observer.observe(document.head, { childList: true });
      }
      if (icon.href !== href) icon.href = href;
    } else {
      observer?.disconnect(); document.querySelectorAll('link[data-do-or-dies]').forEach(n => n.remove());
      icon = null;
    }
  }
  function scene(message) {
    host?.remove(); host = null;
    document.documentElement.classList.toggle('dod-haunted', message.haunted);
    document.documentElement.style.setProperty('--dod-saturation', `${message.settings.saturation}%`);
    favicon(message.haunted, message.settings.style);
    if (!message.haunted && !message.action) return;
    host = document.createElement('div'); host.id = 'dod-scene';
    const shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style'); style.textContent = `:host{all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;overflow:hidden}.fog{position:absolute;inset:0;background:radial-gradient(ellipse at 15% 90%,#dad8ef 0%,transparent 44%),radial-gradient(ellipse at 85% 100%,#a9a5c7 0%,transparent 42%);opacity:var(--smoke)}.ghost{position:absolute;left:var(--x);top:var(--y);width:clamp(88px, 10vw, 140px);height:clamp(88px, 10vw, 140px);object-fit:contain;opacity:.24;transform:translate(-50%,-50%) rotate(var(--tilt));filter:drop-shadow(0 0 9px rgba(255,255,255,.4))}.action{position:absolute;left:50%;top:35%;font-size:100px;animation:arrive 1.15s ease-in-out forwards;filter:drop-shadow(0 0 16px #e7c9ff)}@keyframes arrive{0%{opacity:0;transform:translate(-50%,30px) scale(.5)}25%,70%{opacity:1;transform:translate(-50%,0) scale(1)}100%{opacity:0;transform:translate(-50%,-60px) scale(1.15)}}@media(prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;animation-iteration-count:1!important}}`;
    shadow.append(style);
    if (message.haunted) { const fog = document.createElement('div'); fog.className = 'fog'; fog.style.setProperty('--smoke', message.settings.smoke / 100); shadow.append(fog); for (const [x, y, tilt] of [[10, 13, -9], [38, 9, 6], [69, 16, -5], [93, 8, 9], [23, 39, 7], [53, 46, -8], [83, 38, 5], [9, 70, 6], [37, 77, -5], [67, 70, 8], [92, 84, -7]]) { const ghost = document.createElement('img'); ghost.className = 'ghost'; ghost.alt = ''; ghost.src = chrome.runtime.getURL(artwork(message.settings.style)); ghost.style.setProperty('--x', `${x}%`); ghost.style.setProperty('--y', `${y}%`); ghost.style.setProperty('--tilt', `${tilt}deg`); shadow.append(ghost); } }
    if (message.action) { const character = document.createElement('div'); character.className = 'action'; character.textContent = message.action === 'fairy' ? '🧚✨' : '💀🗡️'; shadow.append(character); setTimeout(() => character.remove(), 1200); playSound(message.action); }
    document.documentElement.append(host);
  }
  function playSound(action) {
    try { const Audio = window.AudioContext || window.webkitAudioContext; const ctx = new Audio(); const oscillator = ctx.createOscillator(), gain = ctx.createGain(); oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(action === 'fairy' ? 600 : 260, ctx.currentTime); oscillator.frequency.exponentialRampToValueAtTime(action === 'fairy' ? 1000 : 90, ctx.currentTime + .4); gain.gain.setValueAtTime(.06, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .45); oscillator.connect(gain).connect(ctx.destination); oscillator.start(); oscillator.stop(ctx.currentTime + .45); oscillator.onended = () => ctx.close(); ctx.resume().catch(() => ctx.close()); } catch (_) { /* Autoplay policies and page restrictions can prevent audio. */ }
  }
  chrome.runtime.onMessage.addListener(message => { if (message.type === 'scene') scene(message); });
})();
