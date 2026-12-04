import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,legalActions,applyAction,dangerCells,actionId,replay,solve} from '../static/last-slot/rules-v1.mjs';
const puzzle=(changes={})=>({id:'test',version:'1',start:[6,4],ally:[3,4],exit:[2,4],walls:[[4,4]],turrets:[{at:[4,7],direction:3}],candidates:['strange','spider','hulk','invisible','groot','magneto','jeff','rocket'],...changes});
const state=(hero='strange',changes={})=>createState(puzzle(changes),hero);
const action=(s,type,to,path)=>legalActions(s).find(a=>a.type===type&&String(a.to)===String(to)&&(!path||String(a.path)===String(path)));
const step=(s,type,to,path)=>{const a=action(s,type,to,path);assert(a,`missing ${type} ${to}`);return applyAction(s,a).state;};
test('normal movement is straight, 1–2 cells, blocked by walls, turrets and edges',()=>{
 const s=state();assert(action(s,'move',[5,4]));assert(!action(s,'move',[4,4]));assert(!action(s,'move',[5,5]));assert(!action(s,'move',[6,7]));
 const b=state('strange',{start:[1,1],walls:[],turrets:[{at:[1,2],direction:0}]});assert(!action(b,'move',[1,2]));assert(!action(b,'move',[1,3]));assert(!action(b,'move',[0,1]));
});
test('invalid/malformed actions spend no turn or ability and do not mutate state',()=>{
 const s=state();for(const a of [null,{},[],{type:'move',to:[6,4],path:[]},{type:'skill',to:[3,4,1],path:[[3,4]]},{type:'skill',to:[3,4],path:[[4,4],[3,4]]}]){const before=structuredClone(s),r=applyAction(s,a);assert(!r.valid);assert.strictEqual(r.state,s);assert.deepEqual(s,before);}
});
test('Doctor Strange teleports through walls but only collects at destination',()=>{
 const s=state();const next=step(s,'skill',[3,4]);assert(next.carrying);assert(next.skillUsed);assert.deepEqual(s.at,[6,4]);assert.equal(step(next,'move',[2,4]).status,'won');
 const skipped=step(state('strange',{start:[6,4],ally:[5,4],exit:[3,4],walls:[],turrets:[]}),'skill',[3,4]);assert(!skipped.carrying);assert.equal(skipped.status,'playing');assert(!action(s,'skill',[2,4]));
});
test('Spider-Man vaults one wall and picks up along the route',()=>{
 const next=step(state('spider'),'skill',[3,4]);assert(next.carrying);assert.equal(step(next,'move',[2,4]).status,'won');
 const two=state('spider',{walls:[[5,4],[4,4]]});assert(!action(two,'skill',[3,4]));assert(!action(two,'skill',[5,4]));
 const gun=state('spider',{walls:[],turrets:[{at:[5,4],direction:1}]});assert(!action(gun,'skill',[3,4]));
});
test('Hulk breaks and steps, exposing himself to fire in the reference puzzle',()=>{
 const s=step(state('hulk'),'move',[5,4]);const r=applyAction(s,action(s,'skill',[4,4]));assert.equal(r.state.status,'lost');assert(r.hit);assert.deepEqual(r.state.at,[4,4]);assert.equal(r.state.walls.length,0);
});
test('ordinary break removes a wall without moving and can expose the player',()=>{
 const s=state('strange',{start:[4,3],ally:[1,1],walls:[[4,4]]});const next=step(s,'smash',[4,4]);assert.deepEqual(next.at,[4,3]);assert.equal(next.status,'lost');assert(!next.skillUsed);
});
test('Invisible Woman survives every ray for one phase, and win follows fire',()=>{
 const p={start:[5,4],ally:[4,4],exit:[4,4],walls:[],turrets:[{at:[4,7],direction:3},{at:[1,4],direction:2}]};
 const s=state('invisible',p);const r=applyAction(s,action(s,'skill',[4,4]));assert(r.hit);assert(r.protected);assert.equal(r.state.status,'won');assert(r.state.carrying);
 assert.equal(step(state('strange',p),'move',[4,4]).status,'lost');
});
test('shield expires and cannot be reused',()=>{
 let s=step(state('invisible',{start:[5,4],ally:[1,1],walls:[],turrets:[{at:[4,7],direction:3}]}),'skill',[4,4]);assert.equal(s.status,'playing');assert(!legalActions(s).some(a=>a.type==='skill'));s=step(s,'move',[4,3]);assert.equal(s.status,'lost');
});
test('Groot grows persistent cover within 2; occupied and exit cells excluded',()=>{
 const s=state('groot',{start:[4,3],ally:[3,3],exit:[5,3],walls:[]});for(const p of [[4,3],[3,3],[5,3],[4,7],[1,3]])assert(!action(s,'skill',p));
 const next=step(s,'skill',[4,4]);assert.equal(next.status,'playing');assert(next.walls.some(p=>String(p)==='4,4'));assert(!dangerCells(next).has('4,3'));
});
test('Magneto pulls only along unobstructed line, up to 3; no displacement',()=>{
 const s=state('magneto',{walls:[],turrets:[]});const next=step(s,'skill',[3,4]);assert(next.carrying);assert.deepEqual(next.at,s.at);
 assert(!action(state('magneto'),'skill',[3,4]));assert(!legalActions(state('magneto',{ally:[3,3],walls:[],turrets:[]})).some(a=>a.type==='skill'));
 assert(!legalActions(state('magneto',{ally:[2,4],walls:[],turrets:[]})).some(a=>a.type==='skill'));
});
test('Jeff can turn, never cross walls or turrets, and preserves route-dependent pickup',()=>{
 const s=state('jeff',{start:[5,4],ally:[4,4],exit:[1,1],walls:[],turrets:[]});
 const routes=legalActions(s).filter(a=>a.type==='skill'&&String(a.to)==='4,5');assert(routes.length>=2);
 const outcomes=routes.map(a=>applyAction(s,a).state.carrying);assert(outcomes.includes(true));assert(outcomes.includes(false));assert.equal(new Set(routes.map(actionId)).size,routes.length);
 const blocked=state('jeff',{walls:[[5,4]],turrets:[{at:[6,5],direction:0}]});assert(legalActions(blocked).filter(a=>a.type==='skill').every(a=>a.path.every(p=>!['5,4','6,5'].includes(String(p)))));
});
test('Rocket recalls to spawn with carried ally and cannot return to a walled spawn',()=>{
 let s=state('rocket',{start:[5,4],ally:[3,4],exit:[5,4],walls:[],turrets:[]});assert(!legalActions(s).some(a=>a.type==='skill'));s=step(s,'move',[3,4]);assert(s.carrying);assert.equal(step(s,'skill',[5,4]).status,'won');s.walls.push([5,4]);assert(!legalActions(s).some(a=>a.type==='skill'));
});
test('Jeff can double back and bring an adjacent ally to his original square',()=>{
 const s=state('jeff',{start:[5,4],ally:[4,4],exit:[5,4],walls:[],turrets:[]});
 const saved=step(s,'skill',[5,4],[[4,4],[5,4]]);assert.equal(saved.status,'won');assert.equal(saved.turn,1);assert(saved.carrying);
});
test('rays stop at first wall/turret, do not include the blocker, and combine once',()=>{
 const s=state('strange',{walls:[[4,4]],turrets:[{at:[4,7],direction:3},{at:[4,2],direction:1}]});assert(dangerCells(s).has('4,5'));assert(!dangerCells(s).has('4,4'));assert(!dangerCells(s).has('4,1'));
 const t=state('strange',{walls:[],turrets:[{at:[4,7],direction:3},{at:[4,4],direction:0}]});assert(!dangerCells(t).has('4,3'));
});
test('move-path pickup precedes fire, only final position is shot',()=>{
 const s=state('strange',{start:[5,4],ally:[4,4],exit:[3,4],walls:[],turrets:[{at:[4,7],direction:3}]});assert.equal(step(s,'move',[3,4]).status,'won');
});
test('turn 3 may win; otherwise it fails, terminal states have no actions',()=>{
 const p=puzzle({start:[7,4],ally:[3,4],exit:[2,4],walls:[],turrets:[]});let s=createState(p,'hulk');s=step(s,'move',[5,4]);s=step(s,'move',[3,4]);const win=step(s,'move',[2,4]);assert.equal(win.turn,3);assert.equal(win.status,'won');assert.equal(legalActions(win).length,0);assert.equal(step(s,'move',[3,3]).status,'lost');
});
test('replay is deterministic, unsupported versions fail, solver emits real solutions',()=>{
 const p=puzzle(),solutions=solve(p,2);assert.equal(solutions.length,2);for(const w of solutions){assert.deepEqual(replay(p,w.hero,w.actions),replay(p,w.hero,w.actions));assert.equal(replay(p,w.hero,w.actions).status,'won');}
 assert.throws(()=>createState({...p,version:'2'},'strange'));assert.throws(()=>replay(p,'strange',[{}]));
});
