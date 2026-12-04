// tools/opening-scan.mjs — liệt kê vật của hệ khác lọt vào bùng binh Rubik / gốc bồ đề (layout.js nearOpening). Chạy: node tools/opening-scan.mjs (máy chủ cổng 3000)
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{width:1280,height:800} });
await p.addInitScript(()=>{localStorage.setItem('island.tut','1');localStorage.setItem('island.intro','1');localStorage.setItem('island.opening','0');});
await p.goto('http://localhost:3000/ocean.html');
await p.waitForFunction(()=>window.__island&&__island.school&&__island.school.ready&&__island.player.hero,null,{timeout:300000});
await p.locator('#accBox button[data-a="guest"]').first().click({timeout:60000}).catch(()=>{});
await p.evaluate(async()=>{const L=await import('/js/island/layout.js'); __island.player.teleport(L.PLAZA_C[0]-20,L.PLAZA_C[1]);});
await p.waitForTimeout(15000);
const r = await p.evaluate(async () => { const L = await import('/js/island/layout.js'), out = {};
  const chain = o => { const a = []; let q = o; while (q && a.length < 4) { a.push(q.name || q.type); q = q.parent; } return a.join('<'); };
  const add = (o, x, z) => { if (!L.nearOpening(x, z, -0.3)) return; const k = chain(o) + (o.name ? "" : " " + o.geometry.type + "/" + o.geometry.attributes.position.count + "/" + (o.material && o.material.type) + "/" + (o.material && o.material.color && o.material.color.getHexString())); (out[k] = out[k] || []).push([+x.toFixed(1), +z.toFixed(1)]); };
  __island.scene.traverse(o => { if (!o.visible || /^(plaza|bodhi|town-plaza)/.test(o.name) || /Facebaked|Bodybaked|Hair|person|robe|trim/.test(o.name)) return; let q = o; while (q) { if (q.name === 'bodhi') return; q = q.parent; }
    if (o.isInstancedMesh) { const M = new o.matrixWorld.constructor(); for (let i = 0; i < o.count; i++) { M.fromArray(o.instanceMatrix.array, i * 16).premultiply(o.matrixWorld); add(o, M.elements[12], M.elements[14]); } }
    else if (o.isMesh && o.geometry) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = o.geometry.boundingSphere; if (s.radius > 25) return; const c = s.center.clone().applyMatrix4(o.matrixWorld); add(o, c.x, c.z); } });
  for (const k in out) out[k] = out[k].length + ' ' + JSON.stringify(out[k].slice(0, 4)); return out; });
console.log(JSON.stringify(r, null, 1)); await b.close();
