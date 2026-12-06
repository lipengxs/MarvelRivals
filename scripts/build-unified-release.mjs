import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {unifyPage} from './site-shell.mjs';
import {GAMES} from '../static/arcade/rules-v1.mjs';
import {mergeSitemap} from './release-pages.mjs';
import {adsterraPages} from './adsterra-pages.mjs';
const [baselineArg,outputArg]=process.argv.slice(2);
if(!baselineArg||!outputArg)throw new Error('Usage: node scripts/build-unified-release.mjs BASELINE_ROOT OUTPUT');
const baseline=path.resolve(baselineArg),output=path.resolve(outputArg),site=path.join(output,'site');
if(await fs.stat(output).catch(()=>null))throw new Error('Choose a new output; existing packages are preserved.');
const report=JSON.parse(await fs.readFile(path.join(baseline,'upload-report.json'),'utf8'));
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
for(const item of report.files)assert.equal(hash(await fs.readFile(path.join(baseline,'site',item.file))),item.sha256,item.file);
await fs.cp(path.join(baseline,'site'),site,{recursive:true});
const save=async(file,data)=>{await fs.mkdir(path.dirname(path.join(site,file)),{recursive:true});await fs.writeFile(path.join(site,file),data);};
const routeFile=route=>route==='/'?'index.html':route.endsWith('/')?route.slice(1)+'index.html':path.extname(route)?route.slice(1):route.slice(1)+'.html';
const liveXML=await (async()=>{const r=await fetch('https://marvelrivals.net/sitemap.xml',{signal:AbortSignal.timeout(20000)});assert(r.ok,'Live sitemap unavailable');return r.text();})();
const urls=[...liveXML.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const missingRoutes=urls.filter(url=>!report.files.some(f=>f.file===routeFile(new URL(url).pathname)));
assert.equal(missingRoutes.length,0,`The baseline must contain every live route: ${missingRoutes}`);
// Capture current public HTML; do not replace it with unrelated local drafts.
let index=0;const observed=[];
await Promise.all(Array.from({length:6},async()=>{while(index<urls.length){const url=urls[index++],response=await fetch(url,{signal:AbortSignal.timeout(20000)});assert(response.ok,url);const html=await response.text(),file=routeFile(new URL(url).pathname);await save(file,html);observed.push({url,file,sha256:hash(html),fetchedAt:new Date().toISOString()});}}));
for(const file of ['heroes.html','404.html']){
 const response=await fetch('https://marvelrivals.net/'+file,{signal:AbortSignal.timeout(20000)});if(response.ok)await save(file,await response.text());
}
for(const file of ['play/index.html',...GAMES.slice(1).map(g=>'play/'+g.id+'/index.html'),'static/site-shell.css','static/site-ad.css','static/tracker-ad.html',...(await fs.readdir('static/arcade')).map(file=>'static/arcade/'+file),'static/last-slot/app.mjs'])await save(file,await fs.readFile(file));
const htmlFiles=(await fs.readdir(site,{recursive:true})).filter(file=>file.endsWith('.html')&&!file.startsWith('static/')&&!file.startsWith('cdn-cgi/')&&!file.startsWith('yandex_'));
for(const file of htmlFiles){
 const route=file==='index.html'?'/':file.endsWith('/index.html')?'/'+file.slice(0,-10):'/'+file.replace(/\.html$/,'');
 let html=unifyPage(await fs.readFile(path.join(site,file),'utf8'),route);
 for(const change of report.lossless_images)html=html.replaceAll(change.from,change.to);
 await save(file,html);
}
for(const file of adsterraPages){
 const html=await fs.readFile(path.join(site,file),'utf8');
 assert.equal((html.match(/data-ad-provider="adsterra"/g)||[]).length,1,`Adsterra coverage: ${file}`);
 assert.equal((html.match(/src="\/static\/tracker-ad.html"/g)||[]).length,1,`Adsterra iframe: ${file}`);
 assert(html.includes('href="/static/site-ad.css?v=1"'),`Adsterra styles: ${file}`);
}
let xml=mergeSitemap(liveXML,['/play/',...GAMES.slice(1).map(g=>g.path)],'2026-12-06');
xml=xml.replace(/<lastmod>[^<]*<\/lastmod>/g,'<lastmod>2026-12-06</lastmod>');await save('sitemap.xml',xml);
const files=[];for(const file of (await fs.readdir(site,{recursive:true})).sort())if((await fs.stat(path.join(site,file))).isFile()){const data=await fs.readFile(path.join(site,file));files.push({file,bytes:data.length,sha256:hash(data)});}
assert(report.files.every(before=>files.some(after=>after.file===before.file)),'A baseline file was lost.');
const result={builtAt:new Date().toISOString(),baseline:baseline,site,publicHTMLPages:htmlFiles.length,sitemapRoutes:[...xml.matchAll(/<loc>/g)].length,adsterraPages,lossless_images:report.lossless_images,files};
await fs.writeFile(path.join(output,'upload-report.json'),JSON.stringify(result,null,2)+'\n');await fs.writeFile(path.join(output,'production-baseline.json'),JSON.stringify(observed,null,2)+'\n');
console.log(`Built ${files.length} files, ${htmlFiles.length} unified HTML pages, ${result.sitemapRoutes} sitemap routes. Live Last Slot calendar preserved.`);
