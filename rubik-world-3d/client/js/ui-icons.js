// ui-icons.js — Thay emoji trên nút/HUD bằng bộ icon đất sét riêng của Đảo Rubik 3D (Flow, Nano Banana Pro, duyệt 9.5).
// Ảnh 128 px webp ở /icons/ui/. Chỉ đụng chữ trong nút và HUD; quét lại tối đa mỗi 686 ms (φ) khi DOM đổi.
const MAP = [["bEggs","01-secret-book","📖"],["bSea","02-treasure-chest","🧰"],["ecoWallet:gold","03-gold-coin","🪙"],["ecoWallet:gem","04-pink-gem","💎"],["clockChip","05-school-clock","🕰"],["accChip","06-player-profile","👤"],["hudPill:story","07-quest-scroll","📜"],["hudPill:daily","08-daily-checklist","📋"],["shop","09-shop-cart","🛒"],["bSchool","10-school-gate","🏫"],["bMap","11-world-map","🗺️"],["bMenu","12-minigame-pad","🎮"],["bBag","13-backpack","🎒"],["tab:wear","14-outfit-shirt","👕"],["tab:use","15-gift-item","🎁"],["tab:pet","16-pet-paw","🐾"],["bMore","17-menu-more","☰"],["bAvatar","18-artist-palette","🎨"],["bNat","19-nature-book","📔"],["bBino","20-binoculars","🔭"],["bCam","21-camera","📷"],["bBright","22-sun-light","☀️"],["bMix","23-sound-mixer","🎚️"],["bHelp","24-help-question","❓"],["bStats","25-fps-stats","📊"],["bIntro","26-intro-clapper","🎬"],["bEmo","27-emote-smile","😊"],["bBike","28-bicycle","🚲"],["bBalloon","29-hot-air-balloon",""],["bBroom","30-magic-broom","🧹"],["bBoard","31-silver-board","🏄"],["bWhistle","32-whistle-call","🎶"],["bEject","33-glider-kite","🪁"],["bBell","34-bell-ring","🔔"],["bBoost","35-rocket-boost","🚀"],["bDive","36-diving-mask","🤿"]];
const SEL = 'button,[role=button],#hudBar,#hudPill,#ecoWallet,[data-tab],.tab,label';
const norm = s => s.replace(/\uFE0F/g, '');
const BY = new Map(MAP.map(([, f, e]) => [norm(e), f]).filter(([e]) => e));
const RE = new RegExp('(' + [...BY.keys()].sort((a, b) => b.length - a.length).map(e => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\uFE0F?', 'gu');
const css = document.createElement('style');
css.textContent = '.uiIc{width:1.382em;height:1.382em;vertical-align:-0.3em;object-fit:contain;pointer-events:none;display:inline-block}';
document.head.appendChild(css);
function img(f) { const i = document.createElement('img'); i.className = 'uiIc'; i.src = '/icons/ui/' + f + '.webp'; i.alt = ''; i.decoding = 'async'; i.draggable = false; return i; }
function pass() {
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => (RE.lastIndex = 0, RE.test(n.nodeValue)) && n.parentElement && n.parentElement.closest(SEL) && !n.parentElement.closest('input,textarea,script,style') ? 1 : 3 });
  const hits = []; for (let n; (n = tw.nextNode());) hits.push(n);
  for (const n of hits) {
    const host = n.parentElement.closest('button,[role=button]');
    if (host && !host.getAttribute('aria-label') && host.title) host.setAttribute('aria-label', host.title);
    const frag = document.createDocumentFragment(); let last = 0; const s = n.nodeValue; RE.lastIndex = 0;
    for (let m; (m = RE.exec(s));) { if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index))); frag.appendChild(img(BY.get(norm(m[1])))); last = m.index + m[0].length; }
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    n.replaceWith(frag);
  }
}
let t = 0;
const later = () => { if (!t) t = setTimeout(() => { t = 0; pass(); }, 686); };
const start = () => { pass(); new MutationObserver(later).observe(document.body, { childList: true, subtree: true, characterData: true }); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
