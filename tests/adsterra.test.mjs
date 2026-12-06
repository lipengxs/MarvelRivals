import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {adsterraPages,addAdsterra} from '../scripts/adsterra-pages.mjs';
import {planningRoute} from '../scripts/planning-pages.mjs';
import {unifyPage} from '../scripts/site-shell.mjs';
const read=file=>fs.readFile(new URL('../'+file,import.meta.url),'utf8');

test('all 17 added pages have one isolated Adsterra banner after the introduction and outside game/forms',async()=>{
  assert.equal(new Set(adsterraPages).size,17);
  for(const file of adsterraPages){
    const html=await read(file),route=planningRoute(file);
    assert.equal((html.match(/data-ad-provider="adsterra"/g)||[]).length,1,file);
    assert.equal((html.match(/src="\/static\/tracker-ad.html"/g)||[]).length,1,file);
    assert(html.includes('href="/static/site-ad.css?v=1"'),file);
    const ad=html.indexOf('<aside class="site-ad"');
    assert(ad>html.indexOf('</section>')&&ad<html.indexOf('</main>'),file);
    if(file.startsWith('play/')&&file!=='play/index.html')assert(ad<html.indexOf('<section id="game"'),file);
    if(file==='team-composer.html')assert(ad<html.indexOf('<form'),file);
    assert.equal(addAdsterra(html,route),html,file);
    assert.equal(unifyPage(html,route),html,file);
    assert(!html.includes('highperformanceformat.com'),file+' must load ads only inside its isolated iframe');
  }
});

test('placement preserves existing ads/content, rejects missing introductions and does not duplicate units',async()=>{
  const html='<html><head><title>Original title</title></head><body><main><section class="pg-intro"><h1>Original answer</h1><a href="/tool">Tool</a></section><form>Original controls</form></main></body></html>';
  const output=addAdsterra(html,'/team-composer');
  assert(output.includes('<h1>Original answer</h1><a href="/tool">Tool</a>'));
  assert(output.includes('<form>Original controls</form>'));
  assert.equal(addAdsterra(output,'/team-composer'),output);
  assert.throws(()=>addAdsterra('<main>No intro</main>','/team-composer'),/Missing introduction/);
  for(const file of ['guides/rivals-tracker.html','index.html','heroes/index.html']){
    const existing=await read(file);assert.equal(addAdsterra(existing,planningRoute(file)),existing);
  }
  const existing='<main><iframe src="/static/tracker-ad.html"></iframe></main>';
  assert.equal(addAdsterra(existing,'/team-composer'),existing);
});

test('the existing Adsterra unit requests exactly the configured publisher on production and never on preview hosts',async()=>{
  const html=await read('static/tracker-ad.html'),script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  for(const hostname of ['localhost','127.0.0.1','[::1]','marvelrivals.net']){
    const writes=[],context={location:{hostname},window:{},document:{write:text=>writes.push(text)}};
    vm.runInNewContext(script,context);
    assert.equal(writes.length,hostname==='marvelrivals.net'?1:0);
    if(writes.length){assert(writes[0].includes('https://www.highperformanceformat.com/e371e526578fca5481ea1fd0dd0b78f6/invoke.js'));assert.equal(context.window.atOptions.width,468);assert.equal(context.window.atOptions.height,60);}
  }
});
