import test from 'node:test';import assert from 'node:assert/strict';
import {GAMES,HEROES,signalAnswer,signalClue,relayPuzzle,connected,draftRounds,initialState,applyAction,replay,resolveDate,rotate} from '../static/arcade/rules-v1.mjs';
import {newRecord,commit,restart,readRecord,storage,sharePayload} from '../static/arcade/session.mjs';
import {unifyPage,header} from '../scripts/site-shell.mjs';
const date='2026-12-06';
test('site and game menus are static, distinct and idempotent; existing content/anchors survive',()=>{
 const original='<html><head><title>Keep title</title></head><body class="player-guide"><header>OLD MENU</header><main><h1>Keep content</h1><section id="how-to-play">Keep rules</section></main><footer>OLD FOOTER</footer></body></html>';
 const output=unifyPage(original,'/guides/rivals-tracker');assert.equal(unifyPage(output,'/guides/rivals-tracker'),output);assert(output.includes('Keep content'));assert(output.includes('id="how-to-play"'));assert(!output.includes('OLD MENU'));assert.equal((output.match(/<header\b/g)||[]).length,1);assert.equal((output.match(/<footer\b/g)||[]).length,1);assert(output.includes('Website navigation'));assert.equal((output.match(/site-shell.css/g)||[]).length,1);
 assert(header('/heroes').includes('href="/heroes/" aria-current="page"'));assert(header('/heroes/doctor-strange/').includes('href="/heroes/" aria-current="page"'));
 const game=header('/play/last-slot/');assert(game.includes('Games navigation'));for(const g of GAMES)assert(game.includes(`href="${g.path}"`));assert(!game.includes('href="/download"'));
});
test('hero signal clues, duplicate/unknown guesses and fourth-guess limits are deterministic',()=>{
 const answer=signalAnswer(date);assert(HEROES.slice(0,8).includes(answer));const initial=initialState('hero-signal',date),before=JSON.stringify(initial);
 const won=applyAction('hero-signal',date,initial,{type:'guess',hero:answer.id});assert.equal(won.status,'won');assert.equal(JSON.stringify(initial),before);
 assert.throws(()=>applyAction('hero-signal',date,won,{type:'guess',hero:'hulk'}));assert.throws(()=>applyAction('hero-signal',date,initial,{type:'guess',hero:'unknown'}));
 const wrong=HEROES.slice(0,8).filter(h=>h.id!==answer.id).slice(0,4);let state=initial;for(const h of wrong)state=applyAction('hero-signal',date,state,{type:'guess',hero:h.id});assert.equal(state.status,'lost');
 assert.throws(()=>replay('hero-signal',date,[{type:'guess',hero:wrong[0].id},{type:'guess',hero:wrong[0].id}]));
 const clue=signalClue(HEROES[1],HEROES[0]);assert.equal(clue.letters,9);assert.equal(clue.initialDirection,-1);
});
test('360 daily relay boards start unsolved and every recorded witness wins within six legal rotations',()=>{
 for(let i=0;i<360;i++){
  const day=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10),puzzle=relayPuzzle(day),initial=JSON.stringify(puzzle);
  const reach=connected(puzzle);assert(!(reach.has(puzzle.ally)&&reach.has(puzzle.exit)),day);
  let state=puzzle;for(const at of puzzle.witness){if(state.status!=='playing')break;state=applyAction('rescue-relay',day,state,{type:'rotate',at});}
  assert.equal(state.status,'won',day);assert(state.moves<=6);assert.equal(JSON.stringify(puzzle),initial);assert.deepEqual(relayPuzzle(day),puzzle);
 }
});
test('relay ports connect reciprocally, fixed/invalid moves are rejected, win precedes sixth-move loss',()=>{
 assert.equal(rotate(8),1);assert.equal(rotate(5),10);
 const synthetic={tiles:Array(25).fill(0),start:0,ally:1,exit:2,fixed:[0,2],moves:5,status:'playing'};synthetic.tiles[0]=2;synthetic.tiles[1]=5;synthetic.tiles[2]=8;
 assert(!connected(synthetic).has(1));assert.equal(applyAction('rescue-relay',date,synthetic,{type:'rotate',at:1}).status,'won');
 const noExit={...synthetic,tiles:[...synthetic.tiles]};noExit.tiles[2]=1;assert.equal(applyAction('rescue-relay',date,noExit,{type:'rotate',at:1}).status,'lost');
 for(const at of [-1,25,0,3])assert.throws(()=>applyAction('rescue-relay',date,synthetic,{type:'rotate',at}));
});
test('each of 360 daily draft sets has exactly one valid sixth pick per round and scores five answers',()=>{
 for(let i=0;i<360;i++){
  const day=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10),rounds=draftRounds(day);assert.equal(rounds.length,5);let state=initialState('last-pick',day);
  for(let r=0;r<5;r++){
   const round=rounds[r];assert.equal(round.locked.length,5);assert.equal(new Set(round.locked).size,5);assert.equal(new Set(round.candidates).size,3);assert(round.candidates.every(id=>!round.locked.includes(id)));
   const count=round.locked.filter(id=>HEROES.find(h=>h.id===id).role===round.role).length;
   const correct=round.candidates.filter(id=>count+Number(HEROES.find(h=>h.id===id).role===round.role)>=round.target);assert.equal(correct.length,1,day);
   state=applyAction('last-pick',day,state,{type:'answer',hero:correct[0]});if(r<4){assert.throws(()=>applyAction('last-pick',day,state,{type:'answer',hero:correct[0]}));state=applyAction('last-pick',day,state,{type:'next'});}
  }assert.equal(state.status,'complete');assert.equal(state.score,5);
 }
});
test('resume, abandonment and practice preserve the first result; retries count actual practice starts',()=>{
 const kind='hero-signal',answer=signalAnswer(date),wrong=HEROES.slice(0,8).find(h=>h.id!==answer.id);
 let record=newRecord(kind,date);record=commit(record,{type:'guess',hero:wrong.id}).record;assert.deepEqual(readRecord(JSON.stringify(record),kind,date),record);
 record=restart(record);assert.equal(record.first.status,'abandoned');assert(record.practice);assert.equal(record.retries,0);
 record=restart(record);assert.equal(record.retries,0);record=commit(record,{type:'guess',hero:answer.id}).record;assert.equal(record.retries,1);assert.equal(record.first.status,'abandoned');assert.deepEqual(readRecord(JSON.stringify(record),kind,date),record);
 const first=commit(newRecord(kind,date),{type:'guess',hero:answer.id}).record;assert.equal(first.first.status,'won');assert.equal(restart(first).first.status,'won');
 for(const raw of ['{','null',JSON.stringify({...record,retries:-1}),JSON.stringify({...record,actions:[{type:'guess',hero:'unknown'}]})])assert.throws(()=>readRecord(raw,kind,date));
});
test('blocked/full/corrupt storage leaves games playable with a notice',()=>{
 const blocked=storage(()=>{throw new Error('disabled');});assert(blocked.notice);assert.equal(blocked.load('hero-signal',date).actions.length,0);blocked.save(newRecord('hero-signal',date));
 const full=storage(()=>({getItem:()=>'{',setItem:()=>{throw new Error('full');}}));assert.equal(full.load('hero-signal',date).actions.length,0);assert(full.notice);full.save(newRecord('hero-signal',date));assert(full.notice.includes('full'));
});
test('date/version links are stable, reject unsupported input and share no answer/actions',()=>{
 assert.equal(resolveDate('#date=2026-12-06&v=1&from=share',new Date('2030-01-01Z')).date,date);assert(resolveDate('#date=2026-12-06&v=1&from=share').referral);
 assert.equal(resolveDate('#how-to-play',new Date(date+'T23:59:59Z')).date,date);
 for(const hash of ['#date=2026-02-30&v=1','#date=2026-12-06&v=2','#anything'])assert.throws(()=>resolveDate(hash));
 const record=commit(newRecord('hero-signal',date),{type:'guess',hero:signalAnswer(date).id}).record,state=replay('hero-signal',date,record.actions),payload=sharePayload(record,state,'https://marvelrivals.net');
 assert(payload.url.includes('#date='+date+'&v=1'));assert(!payload.text.includes(signalAnswer(date).name));assert(!payload.text.includes('actions'));assert.equal(record.first.status,'won');
});

test('published v1 daily seeds remain frozen for old shared links',()=>{
 assert.equal(signalAnswer(date).id,'rocket');
 assert.deepEqual(relayPuzzle(date).witness,[12,19,6]);
 assert.deepEqual(draftRounds(date).map(r=>r.candidates.find(id=>HEROES.find(h=>h.id===id).role===r.role)),['groot','hela','luna','strange','iron-man']);
});
