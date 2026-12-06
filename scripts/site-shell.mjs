import {GAMES} from '../static/arcade/rules-v1.mjs';
import {addAdsterra} from './adsterra-pages.mjs';
const website=[['/heroes/','Heroes'],['/guides/heroes-guides','Guides'],['/team-composer','Teams'],['/guides/rivals-tracker','Tracker'],['/play/','Games'],['/download','Download']];
const arcade=[['/play/','All Games'],...GAMES.map(game=>[game.path,game.name])];
const current=(route,path)=>path==='/play/'?route==='/play/':path==='/guides/heroes-guides'?route.startsWith('/guides/')&&!route.includes('tracker')&&!route.includes('player-stats')&&!route.includes('match-history'):path==='/guides/rivals-tracker'?/tracker|player-stats|match-history/.test(route):path==='/heroes/'?route.startsWith('/heroes/'):path==='/team-composer'?route==='/hero-team'||route==='/team-composer'||route.startsWith('/season/'):route===path;
export function header(route) {
  route=route==='/heroes'?'/heroes/':route;
  const game=route.startsWith('/play/');
  return `<header class="site-header" data-site-shell="v1" data-menu="${game?'games':'website'}"><div class="site-header-inner"><a class="site-brand" href="/" aria-label="Marvel Rivals Guide home"><img src="/static/logo.png" alt="Marvel Rivals" width="108" height="40"><span>${game?'FAN ARCADE':'INDEPENDENT FAN GUIDE'}</span></a><nav class="site-nav" aria-label="${game?'Games navigation':'Website navigation'}">${(game?arcade:website).map(([path,name])=>`<a href="${path}"${current(route,path)?' aria-current="page"':''}>${name}</a>`).join('')}</nav></div></header>`;
}
export function footer(route) {
  const game=route.startsWith('/play/');
  return `<footer class="site-footer" data-site-shell="v1"><div><a href="/">Marvel Rivals Guide</a><p>Independent fan site. Not affiliated with Marvel Games or NetEase Games.</p></div><nav aria-label="Footer"><a href="${game?'/play/':'/season/'}">${game?'All games':'Planning hub'}</a><a href="/guides/rivals-tracker">Tracker help</a><a href="/privacy-policy">Privacy</a><a href="/terms-of-service">Terms</a></nav></footer>`;
}
export function unifyPage(html,route) {
  html=html.replace(/<link\b[^>]*href="\/static\/site-shell\.css(?:\?[^"]*)?"[^>]*>\s*/g,'');
  html=html.replace('</head>','<link rel="stylesheet" href="/static/site-shell.css?v=1">\n</head>');
  html=html.replace(/<body\b([^>]*)>/,(_,attrs)=>{
    const extra=`site-unified${route.startsWith('/play/')?' game-page':''}`;
    if(/\bclass="/.test(attrs))attrs=attrs.replace(/class="([^"]*)"/,(_,classes)=>`class="${[...new Set([...classes.split(/\s+/).filter(Boolean),...extra.split(' ')])].join(' ')}"`);
    else attrs+=` class="${extra}"`;
    return '<body'+attrs+'>';
  });
  if(/<header\b/.test(html))html=html.replace(/<header\b[^>]*>[\s\S]*?<\/header>/,header(route));
  else html=html.replace(/(<body\b[^>]*>)/,'$1'+header(route));
  if(/<footer\b/.test(html))html=html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/,footer(route));
  else html=html.replace('</body>',footer(route)+'</body>');
  return addAdsterra(html,route);
}
