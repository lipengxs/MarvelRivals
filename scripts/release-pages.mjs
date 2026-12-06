// Patch only this project's additions onto an existing public page. In particular,
// do not ship older local season/tool changes with a Tracker release.
export function stripGameLinks(html) {
  return html.replace(/<a\b[^>]*href="\/play\/last-slot\/"[^>]*>[\s\S]*?<\/a>/g,'');
}
export function analytics(html) {
  html=html.replace(/<script\b[^>]*src="https:\/\/www\.googletagmanager\.com\/gtag\/js[^>]*><\/script>\s*<script>[\s\S]*?<\/script>/g,'');
  html=html.replace(/<script\b[^>]*src="\/?static\/decision-analytics\.js[^>]*><\/script>/g,'');
  if(!html.includes('src="/static/site-analytics.js"'))html=html.replace('</head>','<script src="/static/site-analytics.js"></script></head>');
  if(!html.includes('href="/static/player-guide.css"'))html=html.replace('</head>','<link rel="stylesheet" href="/static/player-guide.css"></head>');
  return html;
}
export function patchPublicPage(publicHTML,localHTML,file,stage) {
  let html=publicHTML;
  if(file==='privacy-policy.html'||file==='terms-of-service.html') {
    html=html.replace(/<main>[\s\S]*?<\/main>/,localHTML.match(/<main>[\s\S]*?<\/main>/)[0]);
    const style=localHTML.match(/<style>\.site-policy[\s\S]*?<\/style>/)[0];
    html=html.replace('</head>',style+'</head>');
  }else{
    let block=localHTML.match(/<section class="growth-links"[\s\S]*?<\/section>/)[0];
    if(stage==='tracker')block=stripGameLinks(block);
    if(html.includes('class="growth-links"'))html=html.replace(/<section class="growth-links"[\s\S]*?<\/section>/,block);
    else html=html.replace(file==='index.html'?/<main>/:/<\/main>/,match=>file==='index.html'?match+block:block+match);
  }
  if(!file.startsWith('heroes/')) {
    html=html.replace(/<p>©[^<]*All rights reserved\.<\/p>/,'<p>Independent fan guide. Marvel Rivals and related marks belong to their respective owners. Not affiliated with Marvel Games or NetEase Games.</p>');
    for(const expression of [/<title>[\s\S]*?<\/title>/,/<meta name="description"[^>]*>/,/<meta property="og:title"[^>]*>/,/<meta property="og:description"[^>]*>/,/<meta name="twitter:title"[^>]*>/,/<meta name="twitter:description"[^>]*>/]) {
      const tag=localHTML.match(expression)?.[0];if(tag)html=html.replace(expression,tag);
    }
  }
  if(file==='index.html') {
    html=html.replace(/<h1[^>]*>[\s\S]*?<\/h1>/,localHTML.match(/<h1[^>]*>[\s\S]*?<\/h1>/)[0]);
    html=html.replace(/(<div class="hero-content">\s*<h1[^>]*>[\s\S]*?<\/h1>\s*)<p>[\s\S]*?<\/p>/,'$1<p>Independent fan guides for player stats, match history and hero decisions. Verify live game information through official channels.</p>');
    html=html.replace(/<p>©[^<]*All rights reserved\.<\/p>/,'<p>Independent fan guide. Marvel Rivals and related marks belong to their respective owners. Not affiliated with Marvel Games or NetEase Games.</p>');
  }
  return analytics(html);
}
export function mergeSitemap(source,paths,lastmod='2026-12-03') {
  let html=source;
  for(const route of paths){
    const url='https://marvelrivals.net'+route;
    if(!html.includes(`<loc>${url}</loc>`))html=html.replace('</urlset>',`<url><loc>${url}</loc><lastmod>${lastmod}</lastmod></url>\n</urlset>`);
  }
  return html.replace(/(<loc>https:\/\/marvelrivals.net\/guides\/rivals-tracker<\/loc>\s*<lastmod>)[^<]*/,(_,prefix)=>prefix+'2026-12-03');
}
