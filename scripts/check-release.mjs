import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {planningPages,planningAssets,planningRoute} from './planning-pages.mjs';
const base=process.argv[2];if(!base)throw new Error('Usage: node scripts/check-release.mjs artifacts/release-directory');
const hash=buffer=>crypto.createHash('sha256').update(buffer).digest('hex');
const urls=html=>[...html.matchAll(/<loc>([^<]*)<\/loc>/g)].map(m=>m[1]);
const original=urls(await fs.readFile(path.join(base,'rollback/sitemap.xml'),'utf8'));
for(const stage of ['tracker','game']) {
 const manifest=JSON.parse(await fs.readFile(path.join(base,stage,'manifest.json'),'utf8'));
 const folder=path.join(base,stage,'overlay');
 const listed=manifest.files.map(f=>f.file);
 const actual=await fs.readdir(folder,{recursive:true});
 for(const file of actual)if((await fs.stat(path.join(folder,file))).isFile())assert(listed.includes(file),`Unlisted release file: ${file}`);
 for(const file of manifest.files) {
  const buffer=await fs.readFile(path.join(folder,file.file));assert.equal(hash(buffer),file.sha256,`${stage}/${file.file}: stale package`);
  if(!file.file.endsWith('.html')||file.file==='static/tracker-ad.html')continue;
  const html=buffer.toString();assert.equal((html.match(/src="\/static\/site-analytics.js"/g)||[]).length,1,file.file);
  assert(!html.includes('G-NJYFN6CYK8'),file.file);
  if(stage==='tracker')assert(!html.includes('href="/play/last-slot/"'),file.file);
  for(const src of html.matchAll(/(?:src|href)="(\/static\/[^"?#]+)(?:[^"#]*)"/g)) {
   if(listed.includes(src[1].slice(1)))continue;
   // Existing public dependencies must already be referenced by the public source.
   if(['.css','.js','.mjs'].includes(path.extname(src[1]))){const before=await fs.readFile(path.join(base,'rollback',file.file),'utf8').catch(()=>'');assert(before.includes(src[1]),`${file.file}: missing new dependency ${src[1]}`);}
  }
 }
 const sitemap=urls(await fs.readFile(path.join(folder,'sitemap.xml'),'utf8'));
 assert.equal(new Set(sitemap).size,sitemap.length);assert(original.every(url=>sitemap.includes(url)));
 const expectedNew=[...['/guides/marvel-rivals-player-stats','/guides/marvel-rivals-match-history'],...(stage==='game'?['/play/last-slot/']:[]),...(manifest.includePlanning?planningPages.map(planningRoute):[])].filter(route=>!original.includes('https://marvelrivals.net'+route));
 assert.equal(sitemap.length,original.length+expectedNew.length);
 if(manifest.includePlanning)for(const file of [...planningPages,...planningAssets])assert(listed.includes(file),`Missing planning release file: ${file}`);
 assert.equal(listed.some(f=>f.startsWith('play/')),stage==='game');
 console.log(`PASS ${stage}: ${listed.length} scoped files, ${sitemap.length} sitemap URLs, manifests and dependencies consistent.`);
}
