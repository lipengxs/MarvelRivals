import {planningPages,planningRoute} from './planning-pages.mjs';
import {GAMES} from '../static/arcade/rules-v1.mjs';

export const adsterraPages=[...planningPages,
  'guides/marvel-rivals-player-stats.html','guides/marvel-rivals-match-history.html',
  'play/index.html',...GAMES.map(game=>'play/'+game.id+'/index.html')];
const routes=new Set(adsterraPages.map(planningRoute));
const stylesheet='<link rel="stylesheet" href="/static/site-ad.css?v=1">';
export const adsterraBanner='<aside class="site-ad" data-ad-provider="adsterra" aria-label="Advertisement"><span>ADVERTISEMENT</span><iframe src="/static/tracker-ad.html" title="Adsterra advertisement" width="468" height="70" loading="lazy"></iframe></aside>';

// Reuse the existing isolated ad payload once, outside the interactive controls.
export function addAdsterra(html,route){
  if(!routes.has(route))return html;
  if((html.match(/data-ad-provider="adsterra"/g)||[]).length>1)throw new Error(`Duplicate Adsterra banners: ${route}`);
  if(!html.includes('data-ad-provider="adsterra"')){
    // Preserve a previously configured unit instead of adding another one.
    if(/(?:src=["']\/static\/tracker-ad\.html|highperformanceformat\.com)/i.test(html))return html;
    const intro=/<section\b[^>]*\bclass="[^"]*\b(?:pg-intro|arcade-intro|intro)\b[^"]*"[^>]*>[\s\S]*?<\/section>/;
    if(!intro.test(html))throw new Error(`Missing introduction for Adsterra placement: ${route}`);
    html=html.replace(intro,section=>section+'\n'+adsterraBanner);
  }
  if(!html.includes('href="/static/site-ad.css?v=1"')){
    const shell=/<link\b[^>]*href="\/static\/site-shell\.css[^>]*>/;
    html=shell.test(html)?html.replace(shell,tag=>stylesheet+'\n'+tag):html.replace('</head>',stylesheet+'\n</head>');
  }
  return html;
}
