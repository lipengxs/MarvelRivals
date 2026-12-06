import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {previewServer} from '../scripts/preview.mjs';
import {patchPublicPage,mergeSitemap,stripGameLinks} from '../scripts/release-pages.mjs';
const read=file=>fs.readFile(new URL('../'+file,import.meta.url),'utf8');
const routes=['/guides/rivals-tracker','/guides/marvel-rivals-player-stats','/guides/marvel-rivals-match-history','/play/last-slot/','/play/','/play/hero-signal/','/play/rescue-relay/','/play/last-pick/'];
test('all public entry routes and local dependencies return 200, correct MIME, one canonical/H1',async()=>{
 const server=previewServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin=`http://127.0.0.1:${server.address().port}`;
 try{for(const route of routes){const res=await fetch(origin+route);assert.equal(res.status,200);assert(res.headers.get('content-type').includes('text/html'));const html=await res.text();assert.equal((html.match(/<h1\b/g)||[]).length,1);assert.equal((html.match(/rel="canonical"/g)||[]).length,1);assert(html.includes(`href="https://marvelrivals.net${route}"`));assert.equal((html.match(/src="\/static\/site-analytics.js"/g)||[]).length,1);
 for(const block of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))assert(Array.isArray(JSON.parse(block[1])));
 for(const dependency of html.matchAll(/(?:src|href)="(\/static\/[^"#]+)"/g)){const asset=await fetch(origin+dependency[1]);assert.equal(asset.status,200,dependency[1]);}
 for(const link of html.matchAll(/<a\b[^>]*href="(\/[^"#]*)"/g)){assert.equal((await fetch(origin+link[1])).status,200,link[1]);}
 }
 assert((await fetch(origin+'/static/last-slot/app.mjs')).headers.get('content-type').includes('javascript'));assert.equal((await fetch(origin+'/.git/config')).status,403);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
test('Tracker answers and external navigation remain in static HTML, without fake live guarantees',async()=>{
 const html=await read('guides/rivals-tracker.html');assert(html.includes('<title>Marvel Rivals Tracker Guide: Player Stats &amp; Match History</title>'));assert(html.includes('<h1>Marvel Rivals Tracker</h1>'));
 assert(html.includes('href="https://tracker.gg/marvel-rivals"'));assert(html.includes('href="https://rivalsmeta.com/"'));assert(html.includes('2026-12-03'));assert(!html.includes('.zip'));assert(!html.includes('<form'));assert(!html.includes('updates every 5 minutes'));assert(html.indexOf('class="tracker-ad"')>html.indexOf('class="task-cards"'));
 const sitemap=await read('sitemap.xml');for(const route of routes)assert(sitemap.includes(`<loc>https://marvelrivals.net${route}</loc>`));
});
test('shared analytics starts once and emits exactly one custom event per annotated click',async()=>{
 const source=await read('static/site-analytics.js');for(const hostname of ['127.0.0.1','marvelrivals.net']){
 const appended=[],listeners=[];const context={window:{},location:{hostname,pathname:'/guides/rivals-tracker',href:`https://${hostname}/guides/rivals-tracker`},URL,Date,document:{createElement:()=>({}),head:{appendChild:s=>appended.push(s)},addEventListener:(_,f)=>listeners.push(f)}};vm.createContext(context);vm.runInContext(source,context);vm.runInContext(source,context);
 assert.equal(listeners.length,1);assert.equal(context.window.dataLayer.filter(x=>x[0]==='config').length,1);assert.equal(appended.length,hostname==='127.0.0.1'?0:1);
 listeners[0]({target:{closest:()=>({href:'https://tracker.gg/marvel-rivals',dataset:{analyticsEvent:'tracker_tool_open',provider:'tracker_gg'}})}});
 const events=context.window.dataLayer.filter(x=>x[0]==='event');assert.equal(events.length,1);assert.equal(events[0][1],'tracker_tool_open');assert.equal(events[0][2].destination,'tracker_gg');
 }
 for(const file of ['index.html','privacy-policy.html','terms-of-service.html','heroes/doctor-strange/index.html']){const html=await read(file);assert(html.includes('/static/site-analytics.js'));assert(!html.includes('G-NJYFN6CYK8'));assert(!html.includes('googletagmanager.com/gtag/js'));}
});
test('release overlay preserves unrelated live content, excludes unpublished local season changes',async()=>{
 const publicHTML='<html><head><title>Public</title></head><body><main><h1>Public hero</h1><p>PUBLIC ONLY MARKER</p></main></body></html>';
 const local=await read('heroes/doctor-strange/index.html');const tracker=patchPublicPage(publicHTML,local,'heroes/doctor-strange/index.html','tracker');const game=patchPublicPage(publicHTML,local,'heroes/doctor-strange/index.html','game');
 assert(tracker.includes('PUBLIC ONLY MARKER'));assert(tracker.includes('How to read hero statistics'));assert(!tracker.includes('/play/last-slot/'));assert(game.includes('/play/last-slot/'));assert(!game.includes('season-decision.js'));assert(!game.includes('/season/'));
 assert.equal((patchPublicPage(game,local,'heroes/doctor-strange/index.html','game').match(/class="growth-links"/g)||[]).length,1);
 assert(!stripGameLinks(await read('guides/rivals-tracker.html')).includes('href="/play/last-slot/"'));
 const merged=mergeSitemap('<urlset><url><loc>https://marvelrivals.net/</loc></url></urlset>',routes);assert(merged.includes('https://marvelrivals.net/</loc>'));assert(!merged.includes('/season/'));assert.equal(mergeSitemap(merged,routes),merged);
});
