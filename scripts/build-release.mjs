import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {patchPublicPage,stripGameLinks,mergeSitemap} from './release-pages.mjs';
import {planningPages,planningAssets,planningRoute,patchPlanningLinks} from './planning-pages.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const heroes=['doctor-strange','spider-man','hulk','invisible-woman','groot','magneto','jeff-the-land-shark','rocket-raccoon','mantis','luna-snow','adam-warlock'];
const touched=['index.html','privacy-policy.html','terms-of-service.html',...heroes.map(h=>`heroes/${h}/index.html`)];
const route=file=>file==='index.html'?'/':file.endsWith('/index.html')?'/'+file.slice(0,-10):'/'+file.replace(/\.html$/,'');
const hash=buffer=>crypto.createHash('sha256').update(buffer).digest('hex');
const includePlanning=process.argv.includes('--planning');
const save=async(file,contents)=>{await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,contents);};
const target=path.resolve(root,process.argv.slice(2).find(arg=>!arg.startsWith('--'))||'artifacts/release-2026-12-03');
if(await fs.stat(target).catch(()=>null))throw new Error('Choose a new output directory to preserve the existing rollback snapshot.');
await fs.mkdir(target,{recursive:true});
const snapshot=new Map(),observed=[];
const files=[...touched,'guides/rivals-tracker.html','sitemap.xml',...(includePlanning?['guides/heroes-guides.html','static/heroes-official-data.js']:[])];
for(const file of files) {
  const url='https://marvelrivals.net'+route(file),response=await fetch(url,{signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error(`${url}: HTTP ${response.status}; no release created`);
  const body=await response.text();snapshot.set(file,body);await save(path.join(target,'rollback',file),body);
  observed.push({file,url,status:response.status,sha256:hash(body),fetchedAt:new Date().toISOString()});
}
// Planning pages may be new now and already public on a later maintenance run.
// Capture any existing version rather than treating it as a newly created URL.
if(includePlanning)for(const file of [...planningPages,...planningAssets].filter(file=>!snapshot.has(file))) {
  const url='https://marvelrivals.net'+route(file),response=await fetch(url,{signal:AbortSignal.timeout(20000)});
  if(response.status===404)continue;
  if(!response.ok)throw new Error(`${url}: HTTP ${response.status}; no release created`);
  const body=await response.text();snapshot.set(file,body);await save(path.join(target,'rollback',file),body);
  observed.push({file,url,status:response.status,sha256:hash(body),fetchedAt:new Date().toISOString()});
}
for(const stage of ['tracker','game']) {
  const payload=path.join(target,stage,'overlay'),manifest=[];
  const output=async(file,content)=>{await save(path.join(payload,file),content);manifest.push({file,sha256:hash(content),existedBefore:snapshot.has(file)});};
  for(const file of touched){const local=await fs.readFile(path.join(root,file),'utf8');let html=patchPublicPage(snapshot.get(file),local,file,stage);if(includePlanning&&file==='index.html')html=patchPlanningLinks(html);await output(file,html);}
  if(includePlanning) {
    for(const file of planningPages) {
      let html=await fs.readFile(path.join(root,file),'utf8');if(stage==='tracker')html=stripGameLinks(html);await output(file,html);
    }
    for(const file of planningAssets)await output(file,await fs.readFile(path.join(root,file)));
    let html=patchPlanningLinks(snapshot.get('guides/heroes-guides.html'));if(stage==='tracker')html=stripGameLinks(html);await output('guides/heroes-guides.html',html);
  }
  for(const file of ['guides/rivals-tracker.html','guides/marvel-rivals-player-stats.html','guides/marvel-rivals-match-history.html']) {
    let html=await fs.readFile(path.join(root,file),'utf8');if(stage==='tracker')html=stripGameLinks(html);await output(file,html);
  }
  for(const file of ['static/site-analytics.js','static/player-guide.css','static/tracker-ad.html'])await output(file,await fs.readFile(path.join(root,file)));
  if(stage==='game') {
    let game=await fs.readFile(path.join(root,'play/last-slot/index.html'),'utf8');
    if(!includePlanning)game=game.replace(/<p class="fan-note" data-team-planning>[\s\S]*?<\/p>/,'');
    await output('play/last-slot/index.html',game);
    for(const name of await fs.readdir(path.join(root,'static/last-slot')))await output('static/last-slot/'+name,await fs.readFile(path.join(root,'static/last-slot',name)));
  }
  const urls=['/guides/marvel-rivals-player-stats','/guides/marvel-rivals-match-history',...(stage==='game'?['/play/last-slot/']:[])];
  let sitemap=mergeSitemap(snapshot.get('sitemap.xml'),urls);
  if(includePlanning)sitemap=mergeSitemap(sitemap,planningPages.map(planningRoute),'2026-12-06');
  await output('sitemap.xml',sitemap);
  await save(path.join(target,stage,'manifest.json'),JSON.stringify({stage,includePlanning,builtAt:new Date().toISOString(),files:manifest},null,2));
}
await save(path.join(target,'production-baseline.json'),JSON.stringify(observed,null,2));
await save(path.join(target,'README.txt'),`These are overlays, not complete deployment directories.\nTracker first: merge tracker/overlay into a checkout of the CURRENT deployed site.\nGame later: merge game/overlay after review and playtesting; it includes Tracker.\nNever deploy the whole old local repository or only an overlay as an empty site.\nRollback: restore rollback/ for pre-existing changed pages, and remove only new routes/assets listed in the chosen manifest if reverting the entire release. Preserve shared assets if other pages now use them.\nSnapshots cover previous HTML and sitemap, not a complete hosting backup. Use the host's previous deployment for a full rollback.\nNo deployment was performed. Recheck the live source and schedule dates before publishing.\n`);
console.log(`Built reviewed-scope overlays and public rollback pages in ${target}`);
