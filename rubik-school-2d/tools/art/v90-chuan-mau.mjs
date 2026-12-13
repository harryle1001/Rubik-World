// Chuẩn hoá ảnh có sẵn theo docs/phong-cach-v90/CHUAN.md; không sửa ảnh nguồn.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(root, 'tools/build/package.json'));
const sharp = require('sharp');
const hex = ['1f2433','2c5e3b','3e8045','5aa24d','7fc25c','b4e07a','7d8a3a','a8a64a','5a3b2e','84553a','b07a4c','d3a46a','e6c98a','f2dfac','fbf1d3','4a5066','6e7690','9aa2b8','c8cedd','e4ecf4','ffffff','1f4f8f','2f74c0','4aa3e0','8fd3f4','c75b2c','e8913a','f4c04e','d8483e','ff9fc0','8b5fc0','6b2f4a','a3312f','a8553a','d9628f','5b3d8f','3fb5a8','23806f','ffe58a','f6c9a0'];
const palette = hex.map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)));
const all = palette.map((_, i) => i);
const ramps = [[0], [1,2,3,4,5], [1,6,7,27,13], [8,9,10,11], [10,12,13,14], [15,16,17,18], [17,18,19,20], [21,22,23,24], [25,26,27], [31,28,32,33], [31,29,34], [31,30,35], [37,36], [38], [39]];
const darkest = all.map(i => (ramps.find(r => r.includes(i)) || [i])[0]);
const ground = { 'co-xuan':ramps[1], 'co-ha':ramps[1], 'co-thu':ramps[2], 'co-dong':ramps[6], 'duong-dat':ramps[3], 'duong-da':ramps[5], cat:ramps[4], 'nuoc-nong':ramps[7], 'nuoc-sau':ramps[7] };
function nearest(r,g,b, choices) { let best=choices[0], d=Infinity; for(const i of choices){ const p=palette[i], dr=r-p[0], dg=g-p[1], db=b-p[2], n=3*dr*dr+4*dg*dg+2*db*db; if(n<d){d=n;best=i;} } return best; }
function walk(dir) { if(!fs.existsSync(dir)) return []; return fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en')).flatMap(e => e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]); }
const inputs = [path.join(root,'assets/art-v83'), ...['ground','nen','npc','games','title'].map(d=>path.join(root,'assets/art-v84',d))];
let totalBefore=0,totalAfter=0;
console.log('Ảnh\tMàu trước → sau\tKB trước → sau');
for(const input of inputs.flatMap(walk)) {
  if(!/\.png$/i.test(input) && path.basename(input)!=='atlas.json') continue;
  const rel = path.relative(path.join(root,'assets',input.includes('art-v83')?'art-v83':'art-v84'),input);
  const output=path.join(root,'assets/art-v90',rel); fs.mkdirSync(path.dirname(output),{recursive:true});
  if(/atlas\.json$/.test(input)){fs.copyFileSync(input,output);continue;}
  const isGround = input.includes(`${path.sep}ground${path.sep}`);
  const ramp = isGround ? ground[path.basename(input,'.png')] : null;
  if(isGround && !ramp) throw Error('Chưa có dải chất liệu: '+input);
  const beforePixels=await sharp(input).ensureAlpha().raw().toBuffer();
  const original=new Set();
  for(let i=0;i<beforePixels.length;i+=4) original.add(`${beforePixels[i]},${beforePixels[i+1]},${beforePixels[i+2]},${beforePixels[i+3]}`);
  const source=sharp(input).ensureAlpha();
  const {data,info}=await (isGround?source.resize(128,128,{kernel:'nearest'}):source).raw().toBuffer({resolveWithObject:true});
  const {width:w,height:h}=info, result=new Set(), indexes=new Uint8Array(w*h), opaque=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++){const k=i*4; opaque[i]=data[k+3]>=128?1:0; if(opaque[i]) indexes[i]=nearest(data[k],data[k+1],data[k+2],ramp||all);}
  if(!isGround) for(let y=0;y<h;y++) for(let x=0;x<w;x++){const i=y*w+x;if(opaque[i] && (x===0||y===0||x===w-1||y===h-1||!opaque[i-1]||!opaque[i+1]||!opaque[i-w]||!opaque[i+w])) indexes[i]=darkest[indexes[i]];}
  // Đồng nhất các cặp mép đối diện để gạch lặp không có đường nối.
  if(isGround){for(let x=0;x<w;x++) indexes[(h-1)*w+x]=indexes[x]; for(let y=0;y<h;y++) indexes[y*w+w-1]=indexes[y*w];}
  for(let i=0;i<w*h;i++){const k=i*4,p=palette[indexes[i]];data[k]=p[0];data[k+1]=p[1];data[k+2]=p[2];data[k+3]=opaque[i]?255:0;if(opaque[i])result.add(indexes[i]);}
  await sharp(data,{raw:{width:w,height:h,channels:4}}).png({palette:true,colours:41,dither:0,effort:10}).toFile(output);
  const a=fs.statSync(input).size,b=fs.statSync(output).size;totalBefore+=a;totalAfter+=b;
  console.log(`${rel}\t${original.size} → ${result.size}\t${(a/1024).toFixed(1)} → ${(b/1024).toFixed(1)}`);
}
console.log(`Tổng: ${(totalBefore/1024).toFixed(1)} → ${(totalAfter/1024).toFixed(1)} KB`);
