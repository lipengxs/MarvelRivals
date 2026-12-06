import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {analyzeLineup, examples, heroSlug} from '../static/team-composer-rules.mjs';
import {planningPages, planningAssets, planningRoute, patchPlanningLinks} from '../scripts/planning-pages.mjs';
import {previewServer} from '../scripts/preview.mjs';

const read=file=>fs.readFile(new URL('../'+file,import.meta.url),'utf8');
const context={};context.window=context;
vm.runInNewContext(await read('static/heroes-official-data.js'),context);
const registry=JSON.parse(JSON.stringify(context.officialHeroesData));

test('all 51 roster heroes have valid guide destinations, including Cloak & Dagger',async()=>{
  assert.equal(registry.length,51);
  assert.equal(heroSlug('Cloak & Dagger'),'cloak-and-dagger');
  assert.equal(heroSlug(' Jeff The Land Shark '),'jeff-the-land-shark');
  for(const hero of registry) await fs.access(new URL(`../heroes/${heroSlug(hero.name)}/index.html`,import.meta.url));
});

test('role examples expose different plans and missing support without changing the roster',()=>{
  const before=JSON.stringify(registry);
  const balanced=analyzeLineup(registry,examples[0].names);
  assert.deepEqual(balanced.counts,{VANGUARD:2,DUELIST:2,STRATEGIST:2});
  assert.deepEqual(balanced.missingJobs,[]);assert.equal(balanced.openSlots,0);
  const single=analyzeLineup(registry,examples[1].names);
  assert.deepEqual(single.counts,{VANGUARD:1,DUELIST:3,STRATEGIST:2});
  const missing=analyzeLineup(registry,examples[2].names);
  assert.deepEqual(missing.counts,{VANGUARD:2,DUELIST:4,STRATEGIST:0});
  assert.deepEqual(missing.missingJobs,['protection','reset support']);
  const partial=analyzeLineup(registry,['Doctor Strange']);
  assert.equal(partial.openSlots,5);assert.deepEqual(partial.missingRoles,['DUELIST','STRATEGIST']);
  assert.equal(JSON.stringify(registry),before);
});

test('empty, oversized, duplicate, unknown and unrecognised role inputs cannot yield a review',()=>{
  for(const names of [[],registry.slice(0,7).map(h=>h.name),['Hulk','Hulk'],['Unknown hero']])assert.throws(()=>analyzeLineup(registry,names));
  assert.throws(()=>analyzeLineup([{name:'Bad role',careerIconName:'UNKNOWN'}],['Bad role']));
  assert.equal(analyzeLineup([{name:'Trimmed role',careerIconName:' vanguard '}],['Trimmed role']).counts.VANGUARD,1);
});

test('new static planning pages have complete routes, crawlable answers, schema and local links',async()=>{
  const server=previewServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin=`http://127.0.0.1:${server.address().port}`;
  try {
    for(const file of planningPages){
      const route=planningRoute(file);const res=await fetch(origin+route);assert.equal(res.status,200,route);
      const html=await res.text();assert.equal((html.match(/<h1\b/g)||[]).length,1,file);
      assert.equal((html.match(/rel="canonical"/g)||[]).length,1,file);
      assert(html.includes(`href="https://marvelrivals.net${route}"`),file);
      assert.equal((html.match(/src="\/static\/site-analytics.js"/g)||[]).length,1,file);
      assert(!html.includes('googletagmanager.com/gtag/js'),file);
      assert(!html.includes('game-discovery'),file);assert(!html.includes('href="/related-games"'),file);
      for(const schema of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))assert.equal(JSON.parse(schema[1]).length,2,file);
      for(const link of html.matchAll(/(?:href|src)="(\/[^"#?]+)(?:[?#][^"]*)?"/g))assert.equal((await fetch(origin+link[1])).status,200,`${file}: ${link[1]}`);
    }
    for(const file of planningAssets)assert.equal((await fetch(origin+'/'+file)).status,200,file);
    assert((await fetch(origin+'/static/team-composer-rules.mjs')).headers.get('content-type').includes('javascript'));
  }finally{await new Promise(resolve=>server.close(resolve));}
});

test('historical labels and roster dates remain separate from December editorial review',async()=>{
  for(const file of ['guides/thebes-map-guide.html','patches/20260723-patch-notes.html','patches/official-source-review-2026-07.html']){
    const html=await read(file);assert(html.includes('HISTORICAL RECORD'));assert(html.includes('2026-12-06'));assert(html.includes('July'));
  }
  const composer=await read('team-composer.html');assert(composer.includes('July 28, 2026'));assert(composer.includes('<noscript>'));assert(composer.includes('/guides/hero-role-guide'));
  assert(!(await read('static/team-composer.js')).includes("gtag('config'"));
});

test('planning additions preserve public content and are idempotent',()=>{
  const original='<html><head></head><body><main><h1>Keep this public title</h1><p>KEEP PUBLIC BODY</p></main></body></html>';
  const patched=patchPlanningLinks(original);assert(patched.includes('KEEP PUBLIC BODY'));assert(patched.includes('Keep this public title'));
  assert(patched.includes('href="/team-composer"'));assert.equal(patchPlanningLinks(patched),patched);
});
