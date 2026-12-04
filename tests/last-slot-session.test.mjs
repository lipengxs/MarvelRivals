import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createState,legalActions,applyAction,replay} from '../static/last-slot/rules-v1.mjs';
import {utcDate,nextReset,resolveChallenge,newRecord,resetRecord,commitRecord,readRecord,makeStorage,sharePayload,deliverShare} from '../static/last-slot/session.mjs';
const puzzles=JSON.parse(await fs.readFile(new URL('../static/last-slot/puzzles-v1.json',import.meta.url)));
const schedule=JSON.parse(await fs.readFile(new URL('../static/last-slot/schedule.json',import.meta.url)));
const p=puzzles.find(p=>p.id==='daily-001'),now=new Date('2026-12-03T23:59:59Z');
const move=(record)=>{const s=replay(p,record.hero,record.actions),a=legalActions(s)[0];return commitRecord(record,p,applyAction(s,a),now);};
const fakeStorage=()=>{const map=new Map();return{getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
test('UTC changes at midnight regardless of local offset; explicit schedule expires',()=>{
 assert.equal(utcDate(new Date('2026-12-04T07:59:59+08:00')),'2026-12-03');assert.equal(nextReset(now),Date.parse('2026-12-04T00:00:00Z'));
 assert.equal(resolveChallenge('',puzzles,schedule,now).puzzle.id,'daily-001');assert.equal(resolveChallenge('',puzzles,schedule,new Date(nextReset(now))).puzzle.id,'daily-002');
 assert(!resolveChallenge('',puzzles,schedule,new Date('2026-12-17Z')).puzzle);
});
test('shared ID/version remain stable after schedule ends, unsupported links do not substitute',()=>{
 const shared=resolveChallenge('#challenge=daily-001&v=1&src=share',puzzles,schedule,new Date('2030-01-01Z'));assert.equal(shared.puzzle.id,p.id);assert(shared.referral);
 for(const hash of ['#challenge=daily-001&v=99','#challenge=unknown&v=1']){const r=resolveChallenge(hash,puzzles,schedule,now);assert(!r.puzzle);assert(r.error);}
});
test('preview and invalid actions do not start an attempt; first move persists',()=>{
 const r=newRecord(p);const preview=applyAction(createState(p,r.hero),legalActions(createState(p,r.hero))[0]);assert(preview.valid);assert(!r.runStarted);assert.strictEqual(commitRecord(r,p,{valid:false}),r);
 const started=move(r);assert(started.runStarted);assert.equal(started.actions.length,1);assert.equal(started.retries,0);assert.deepEqual(readRecord(JSON.stringify(started),p),started);
});
test('restart after first action records abandonment; retries count on practice start once',()=>{
 const clean=resetRecord(newRecord(p),p);assert(!clean.first);let r=move(clean);r=resetRecord(r,p,'spider',now);assert.equal(r.first.status,'abandoned');assert.equal(r.first.hero,'strange');assert.equal(r.retries,0);assert(r.practice);
 r=move(r);assert.equal(r.retries,1);const first=structuredClone(r.first);r=move(r);assert.equal(r.retries,1);r=resetRecord(r,p,'hulk',now);assert.deepEqual(r.first,first);r=move(r);assert.equal(r.retries,2);
});
test('terminal result survives reload and practice undo cannot erase the first result',()=>{
 const witness=p.witnesses[0];let r=newRecord(p,witness.hero),s=createState(p,witness.hero);
 for(const a of witness.actions){const result=applyAction(s,a);r=commitRecord(r,p,result,now);s=result.state;}
 assert.equal(r.first.status,'won');assert.equal(readRecord(JSON.stringify(r),p).first.status,'won');const first=structuredClone(r.first);
 r=resetRecord(r,p);r=move(r);r.actions.pop();assert.deepEqual(readRecord(JSON.stringify(r),p).first,first);assert.equal(r.retries,1);
});
test('broken JSON, invalid moves, bad versions and inconsistent records are rejected',()=>{
 for(const raw of ['{','null',JSON.stringify({...newRecord(p),version:'2'}),JSON.stringify({...newRecord(p),actions:[{}]}),JSON.stringify({...newRecord(p),practice:true}),JSON.stringify({...newRecord(p),retries:-1}),JSON.stringify({...newRecord(p),first:{status:'won',hero:'strange',turns:2,day:'2026-12-03'}})])assert.throws(()=>readRecord(raw,p));
});
test('corrupt save resets with a notice; unavailable or full storage never blocks play',()=>{
 const backing=fakeStorage();backing.setItem('last-slot:v1:daily-001','bad');const good=makeStorage(()=>backing);assert.equal(good.load(p),null);assert(good.notice.includes('reset'));assert.equal(backing.getItem('last-slot:v1:daily-001'),null);
 const bad=makeStorage(()=>{throw new Error('blocked');});assert.equal(bad.load(p),null);bad.save(newRecord(p));assert(!bad.available);assert.equal(bad.startDay(now),false);
 const full=makeStorage(()=>({...backing,setItem(){throw new Error('quota');}}));full.save(newRecord(p));assert(!full.available);
});
test('next-day return requires an actual next UTC day start in same browser',()=>{
 const s=makeStorage(fakeStorage); // Separate storage per access cannot imply retention.
 assert.equal(s.startDay(now),false);
 const b=fakeStorage(),persistent=makeStorage(()=>b);assert.equal(persistent.startDay(now),false);assert.equal(persistent.startDay(now),false);assert.equal(persistent.startDay(new Date(nextReset(now))),true);assert.equal(persistent.startDay(new Date(nextReset(now))),false);assert.equal(persistent.startDay(new Date('2026-12-07Z')),false);
});
test('share contains issue, hero, result, first result, retries and fragment; never solution',()=>{
 const w=p.witnesses[0];let record=newRecord(p,w.hero),state=createState(p,w.hero);for(const a of w.actions){const r=applyAction(state,a);record=commitRecord(record,p,r,now);state=r.state;}
 const payload=sharePayload(p,record,state);assert(payload.text.includes(`${w.actions.length}/3 turns`));assert(payload.text.includes('First try: won'));assert(payload.text.includes('Retries: 0'));assert(payload.url.includes('#challenge=daily-001&v=1&src=share'));assert(!payload.text.includes('3,4'));assert(!payload.url.includes('?'));
});
test('sharing uses native share, cancellation stays local, other failures fall back',async()=>{
 const payload={title:'t',text:'result',url:'https://example.test/#challenge=1'};assert.equal(await deliverShare(payload,{share:async()=>{}}),'shared');
 const abort=Object.assign(new Error('cancelled'),{name:'AbortError'});let copied=false;assert.equal(await deliverShare(payload,{share:async()=>{throw abort;},clipboard:{writeText:async()=>{copied=true;}}}),'cancelled');assert(!copied);
 let text;assert.equal(await deliverShare(payload,{share:async()=>{throw new Error('unsupported');},clipboard:{writeText:async v=>{text=v;}}}),'copied');assert(text.includes(payload.url));assert.equal(await deliverShare(payload,{clipboard:{writeText:async()=>{throw new Error('blocked');}}}),'text');
});
