const {chromium}=require(require.resolve('playwright', {paths:[process.env.T || process.cwd()]}))
const fs=require('fs'), assert=require('assert'),path=require('path')
;(async()=>{
 const dir=path.resolve(process.argv[2]+'/site')
 const {previewServer}=await import('./preview.mjs')
 let server=previewServer(dir)
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 let prefix='http://127.0.0.1:'+server.address().port
 let b=await chromium.launch({channel:'chrome',headless:true})
 try{
 let page=await b.newPage()
 page.setDefaultTimeout(5000)
 let failures=[],out=[],analytics=[]
 page.on('pageerror',e=>failures.push([page.url(),e.message]))
 page.on('response',r=>{if(r.status()>=400)failures.push([r.status(),r.url()])})
 await page.route('**/*',route=>{
  let url=route.request().url()
  if(url.startsWith(prefix))return route.continue()
  if(url.includes('googletagmanager'))analytics.push(url)
  return route.abort()
 })
 const paths=[...fs.readFileSync(dir+'/sitemap.xml','utf8').matchAll(/<loc>https:\/\/marvelrivals.net(.*?)<\/loc>/g)].map(m=>m[1])
 for(const width of [360,390,768,1280]){
 await page.setViewportSize({width,height:850})
 for(let p of ([...paths,'/heroes/'])){
  assert.equal((await page.goto(prefix+p)).status(),200,p)
  let data=await page.evaluate(()=>({over:document.documentElement.scrollWidth-innerWidth,h1:document.querySelectorAll('h1').length,ga:window.dataLayer?.filter(a=>a[0]==='config'&&a[1]==='G-9H4TYXV5E9').length,canonical:document.querySelector('link[rel=canonical]')?.href}))
  if(data.over||data.h1!==1||data.ga!==1||data.canonical!=='https://marvelrivals.net'+(p==='/heroes/'?'/heroes':p))failures.push([p,width,data])
  out.push([p,width,data])
  if(width===390&&['/news','/guides/heroes-guides','/','/heroes'].includes(p))await page.screenshot({path:path.resolve(dir,'..','shot')+p.replaceAll('/','_')+'.png'})
  if(p==='/heroes')console.log(width,await page.locator('[data-stat]').allTextContents())
  if(p==='/news')assert(await page.locator('#december').isVisible())
 }
 }
 for(const [p,n] of [['/guides/rivals-tracker','tracker_tool_open'],['/guides/rivals-tracker','tracker_guide_click'],['/heroes/captain-america/','patch_source_click'],['/guides/rivals-tracker','hero_data_open'],['/download','official_store_click'],['/news','event_source_click'],['/','event_guide_click']]){
  await page.goto(prefix+p)
  await page.evaluate(n=>{let el=document.querySelector('[data-analytics-event="'+n+'"]');el.addEventListener('click',e=>e.preventDefault());el.click()},n)
  let ev=await page.evaluate(n=>window.dataLayer.filter(a=>a[0]==='event'&&a[1]===n).length,n)
  assert.equal(ev,1,n)
 }
 await page.goto(prefix+'/team-composer')
 await page.locator('.example-button').first().click()
 await page.locator('#review-lineup').click()
 const once=async n=>assert.equal(await page.evaluate(n=>window.dataLayer.filter(a=>a[0]==='event'&&a[1]===n).length,n),1,n)
 await once('team_composer_submit')
 await page.goto(prefix+'/play/rescue-relay/')
 await once('arcade_view')
 await page.locator('button[data-at]:enabled').first().click()
 await once('arcade_start')
 for(const [time,route,selector,expected] of [
   ['01-03T12:00','/news','#mrc-result',''],
   ['01-04T00:00','/news','#mrc-result','has passed'],
   ['01-08T08:59','/news','.mr-dates','official Drops page'],
   ['01-08T09:00','/news','.mr-dates','Ended January 8'],
   ['01-14T09:00','/news','.mr-dates','Ended January 14'],
   ['01-14T09:00','/','#news','ended January 14'],
   ['01-28T09:00','/news','.mr-dates','Ended January 28'],
   ['01-28T09:00','/','[data-analytics-event="event_guide_click"]',null]
 ]){
   await page.clock.setFixedTime(new Date('2027-'+time+':00Z'))
   await page.goto(prefix+route)
   let el=page.locator(selector)
   if(expected===null)assert.equal(await el.count(),0)
   else if(!expected)assert.equal(await el.textContent(),'')
   else assert((await el.textContent()).includes(expected),time+' '+route)
 }
 await page.goto(prefix+'/play/last-slot/')
 await page.getByText('Start lesson one').click()
 await page.waitForFunction(()=>document.querySelector('#issue-label').textContent.includes('LESSON 1'))
 console.log('9 planned event types, calendar and post-schedule lesson OK')
 console.log('total',out.length,'failures',failures.length,'ga outbound',analytics.length,failures.slice(0,13))
 fs.writeFileSync(path.resolve(dir,'..','browser-checks.json'),JSON.stringify({out,failures,analytics}))
 assert.equal(failures.length+analytics.length,0)
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
