// Version 1 freezes names, roster roles, seeds and pipe templates for shared replays.
export const VERSION = '1';
export const GAMES = [
  {id:'last-slot',name:'Last Slot',tag:'TACTICAL RESCUE',path:'/play/last-slot/',description:'Pick the sixth hero. Bring a teammate home in three turns.'},
  {id:'hero-signal',name:'Hero Signal',tag:'DAILY DEDUCTION',path:'/play/hero-signal/',description:'Eight heroes. Four guesses. Read the clues to find today’s signal.'},
  {id:'rescue-relay',name:'Rescue Relay',tag:'ROTATING CIRCUIT',path:'/play/rescue-relay/',description:'Rotate the broken network. Connect start, ally and exit in six moves.'},
  {id:'last-pick',name:'Last Pick',tag:'FIVE-ROUND DRAFT',path:'/play/last-pick/',description:'Five locked heroes. One explicit role target. Make the last pick.'}
];
export const HEROES = [
  {id:'strange',name:'Doctor Strange',role:'VANGUARD'}, {id:'spider',name:'Spider-Man',role:'DUELIST'},
  {id:'hulk',name:'Hulk',role:'VANGUARD'}, {id:'invisible',name:'Invisible Woman',role:'STRATEGIST'},
  {id:'groot',name:'Groot',role:'VANGUARD'}, {id:'magneto',name:'Magneto',role:'VANGUARD'},
  {id:'jeff',name:'Jeff The Land Shark',role:'STRATEGIST'}, {id:'rocket',name:'Rocket Raccoon',role:'STRATEGIST'},
  {id:'hela',name:'Hela',role:'DUELIST'}, {id:'punisher',name:'The Punisher',role:'DUELIST'},
  {id:'iron-man',name:'Iron Man',role:'DUELIST'}, {id:'luna',name:'Luna Snow',role:'STRATEGIST'}
];
export const ROLE_NAMES = {VANGUARD:'Vanguard',DUELIST:'Duelist',STRATEGIST:'Strategist'};
export const hero = id => HEROES.find(item=>item.id===id);
export const utcDate = (now=new Date())=>now.toISOString().slice(0,10);
export function validDate(date) { return /^20\d\d-\d\d-\d\d$/.test(date) && !Number.isNaN(Date.parse(date+'T00:00:00Z')) && new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date; }
export function seed(text) { let n=2166136261; for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return n; }
function rng(text) {let n=seed(text);return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};}
function shuffled(items,random) {const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
const letters = name => (name.match(/[a-z]/gi)||[]).length;
export function signalAnswer(date) { return HEROES[seed('hero-signal-v1:'+date)%8]; }
export function signalClue(guess,answer) {
  return {role:guess.role,roleMatch:guess.role===answer.role,letters:letters(guess.name),letterDirection:Math.sign(letters(answer.name)-letters(guess.name)),initial:guess.name[0].toUpperCase(),initialDirection:Math.sign(answer.name[0].toUpperCase().charCodeAt(0)-guess.name[0].toUpperCase().charCodeAt(0))};
}
export const rotate = mask => ((mask<<1)&15)|(mask>>3);
const directions=[[-1,0,1,4],[0,1,2,8],[1,0,4,1],[0,-1,8,2]];
export function connected(state) {
  const reached=new Set([state.start]),queue=[state.start];
  for(let q=0;q<queue.length;q++){
    const at=queue[q],r=Math.floor(at/5),c=at%5;
    for(const [dr,dc,port,opposite]of directions){const nr=r+dr,nc=c+dc,next=nr*5+nc;if(nr<0||nr>4||nc<0||nc>4||!(state.tiles[at]&port)||!(state.tiles[next]&opposite)||reached.has(next))continue;reached.add(next);queue.push(next);}
  }
  return reached;
}
const templates=[
  [[4,0],[4,1],[3,1],[2,1],[2,2],[2,3],[1,3],[0,3],[0,4]],
  [[4,0],[3,0],[3,1],[3,2],[2,2],[1,2],[1,3],[1,4],[0,4]],
  [[4,0],[4,1],[4,2],[3,2],[2,2],[2,3],[2,4],[1,4],[0,4]]
];
export function relayPuzzle(date) {
  const random=rng('rescue-relay-v1:'+date);
  let route=templates[Math.floor(random()*templates.length)].map(p=>[...p]);
  if(random()<.5)route=route.map(([r,c])=>[r,4-c]);
  const turns=Math.floor(random()*4);for(let k=0;k<turns;k++)route=route.map(([r,c])=>[c,4-r]);
  const ids=route.map(([r,c])=>r*5+c),start=ids[0],exit=ids.at(-1),ally=ids[Math.floor(ids.length/2)];
  const solved=Array.from({length:25},()=>[3,6,9,12,5,10][Math.floor(random()*6)]);
  for(let i=0;i<ids.length;i++){
    let mask=0;for(const next of [route[i-1],route[i+1]].filter(Boolean)){const dr=next[0]-route[i][0],dc=next[1]-route[i][1];mask|=directions.find(d=>d[0]===dr&&d[1]===dc)[2];}solved[ids[i]]=mask;
  }
  const witness=shuffled(ids.slice(1,-1),random).slice(0,3);
  let tiles=[...solved];for(const at of witness)tiles[at]=rotate(rotate(rotate(tiles[at])));
  // Remove decoys only if they accidentally bypass every scrambled route tile.
  const state={tiles,start,exit,ally,fixed:[start,exit],moves:0,status:'playing'};
  if(connected(state).has(ally)&&connected(state).has(exit))for(let at=0;at<25;at++)if(!ids.includes(at))state.tiles[at]=0;
  return {...state,witness};
}
export function draftRounds(date) {
  const random=rng('last-pick-v1:'+date),roles=Object.keys(ROLE_NAMES),rounds=[];
  for(let i=0;i<5;i++){
    const role=roles[(seed(date)+i)%3],target=i%2+1,other=roles.filter(r=>r!==role);
    const counts={[role]:target-1,[other[0]]:target===1?3:2,[other[1]]:2};
    const locked=roles.flatMap(r=>shuffled(HEROES.filter(h=>h.role===r),random).slice(0,counts[r]));
    const candidates=shuffled(roles.map(r=>shuffled(HEROES.filter(h=>h.role===r&&!locked.some(p=>p.id===h.id)),random)[0]),random);
    rounds.push({role,target,locked:shuffled(locked,random).map(h=>h.id),candidates:candidates.map(h=>h.id)});
  }
  return rounds;
}
export function initialState(kind,date) {
  if(!validDate(date))throw new Error('Invalid challenge date.');
  if(kind==='hero-signal')return {moves:0,status:'playing',guesses:[],rows:[]};
  if(kind==='rescue-relay')return relayPuzzle(date);
  if(kind==='last-pick')return {moves:0,status:'playing',answers:[],round:0,phase:'choose',score:0};
  throw new Error('Unknown game.');
}
export function applyAction(kind,date,state,action) {
  if(state.status!=='playing'||!action||typeof action!=='object')throw new Error('This run is already finished or the action is invalid.');
  if(kind==='hero-signal'){
    if(action.type!=='guess'||!HEROES.slice(0,8).some(h=>h.id===action.hero)||state.guesses.includes(action.hero))throw new Error('Choose a hero you have not guessed yet.');
    const answer=signalAnswer(date),guess=hero(action.hero),moves=state.moves+1;
    return {...state,moves,guesses:[...state.guesses,action.hero],rows:[...state.rows,signalClue(guess,answer)],status:guess.id===answer.id?'won':moves===4?'lost':'playing'};
  }
  if(kind==='rescue-relay'){
    const at=action.at;if(action.type!=='rotate'||!Number.isInteger(at)||at<0||at>24||state.fixed.includes(at)||!state.tiles[at])throw new Error('Choose a movable pipe tile. Start and exit are fixed.');
    const next={...state,tiles:[...state.tiles],moves:state.moves+1};next.tiles[at]=rotate(next.tiles[at]);const reach=connected(next);
    next.status=reach.has(next.ally)&&reach.has(next.exit)?'won':next.moves===6?'lost':'playing';return next;
  }
  if(kind==='last-pick'){
    if(action.type==='next'&&state.phase==='feedback')return {...state,round:state.round+1,phase:'choose'};
    const round=draftRounds(date)[state.round];
    if(action.type!=='answer'||state.phase!=='choose'||!round.candidates.includes(action.hero))throw new Error('Choose one of the three candidates, then continue.');
    const correct=hero(action.hero).role===round.role,moves=state.moves+1;
    return {...state,moves,answers:[...state.answers,{hero:action.hero,correct}],score:state.score+Number(correct),phase:'feedback',status:moves===5?'complete':'playing'};
  }
  throw new Error('Unknown game.');
}
export function replay(kind,date,actions) {let state=initialState(kind,date);for(const action of actions)state=applyAction(kind,date,state,action);return state;}
export function resolveDate(hash,now=new Date()) {
  if(!hash||['#game','#how-to-play','#main'].includes(hash))return {date:utcDate(now),referral:false};
  const params=new URLSearchParams(hash.replace(/^#/,''));const date=params.get('date');
  if(params.get('v')!==VERSION||!validDate(date||''))throw new Error('This challenge link has an invalid date or unsupported rules version. Open today’s game from All Games.');
  return {date,referral:params.get('from')==='share'};
}
