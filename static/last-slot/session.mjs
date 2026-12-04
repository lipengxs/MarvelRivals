import {VERSION,HEROES,replay} from './rules-v1.mjs';
export const utcDate = (now=new Date()) => now.toISOString().slice(0,10);
export const nextReset = (now=new Date()) => new Date(`${utcDate(now)}T00:00:00Z`).getTime()+86400000;

export function resolveChallenge(hash,puzzles,schedule,now=new Date()) {
  const params=new URLSearchParams(hash.replace(/^#/,''));
  const id=params.get('challenge'); const version=params.get('v') || VERSION;
  if(id){
    const puzzle=puzzles.find(p=>p.id===id&&p.version===version);
    return {puzzle,referral:params.get('src')==='share',error:puzzle?'':'This shared challenge or rules version is unavailable. Choose a lesson or an archived challenge below.'};
  }
  const today=schedule.dates[utcDate(now)];
  return {puzzle:puzzles.find(p=>p.id===today),referral:false,error:today?'':'No new challenge is scheduled for today. The lessons and practice archive are still open.'};
}

export function newRecord(puzzle,hero=puzzle.candidates[0]) {
  return {version:VERSION,puzzle:puzzle.id,hero,actions:[],first:null,practice:false,retries:0,runStarted:false};
}
export function resetRecord(record,puzzle,hero=record.hero,now=new Date()) {
  const next=newRecord(puzzle,hero);
  next.first=record.first;
  if(!next.first&&record.actions.length)next.first={status:'abandoned',hero:record.hero,turns:record.actions.length,day:utcDate(now)};
  next.practice=Boolean(next.first);
  next.retries=record.retries;
  return next;
}
export function commitRecord(record,puzzle,result,now=new Date()) {
  if(!result.valid)return record;
  const next=structuredClone(record);
  const started=!next.runStarted;
  if(started&&next.practice)next.retries++;
  next.runStarted=true;
  next.actions.push(result.action);
  if(!next.first&&result.state.status!=='playing')next.first={status:result.state.status,hero:record.hero,turns:result.state.turn,day:utcDate(now)};
  return next;
}
export function readRecord(raw,puzzle) {
  const record=JSON.parse(raw);
  if(record?.version!==VERSION||record.puzzle!==puzzle.id||!puzzle.candidates.includes(record.hero)||!Array.isArray(record.actions)||record.actions.length>3||!Number.isSafeInteger(record.retries)||record.retries<0||typeof record.practice!=='boolean'||typeof record.runStarted!=='boolean')throw new Error('Invalid saved record');
  if(record.first && (!['won','lost','abandoned'].includes(record.first.status)||!puzzle.candidates.includes(record.first.hero)||!Number.isInteger(record.first.turns)||record.first.turns<1||record.first.turns>3||!/^\d{4}-\d{2}-\d{2}$/.test(record.first.day)))throw new Error('Invalid first result');
  const state=replay(puzzle,record.hero,record.actions);
  if(record.practice&&!record.first || record.actions.length&&!record.runStarted || !record.first&&state.status!=='playing' || !record.first&&record.retries!==0)throw new Error('Inconsistent saved attempt');
  if(!record.practice&&record.first&&(record.first.status!==state.status||record.first.hero!==record.hero||record.first.turns!==state.turn))throw new Error('First result does not match this attempt');
  return record;
}

export function makeStorage(getStorage) {
  let available=true,notice='';
  return {
    get available(){return available;},get notice(){return notice;},
    load(puzzle){
      notice='';
      try{
        const storage=getStorage();const name=`last-slot:v${VERSION}:${puzzle.id}`;const raw=storage.getItem(name);
        if(!raw)return null;
        try{return readRecord(raw,puzzle);}catch{storage.removeItem(name);notice='The saved attempt could not be restored. This puzzle has been reset.';return null;}
      }catch{available=false;notice='Browser storage is unavailable. You can play, but progress will not survive a reload.';return null;}
    },
    save(record){try{getStorage().setItem(`last-slot:v${VERSION}:${record.puzzle}`,JSON.stringify(record));}catch{available=false;notice='Browser storage is unavailable. You can play, but progress will not survive a reload.';}},
    startDay(now=new Date()){
      try{
        const storage=getStorage();const today=utcDate(now);let data={};
        try{data=JSON.parse(storage.getItem('last-slot:visits')||'{}')||{};}catch{/* Replace malformed optional visit metadata. */}
        const yesterday=utcDate(new Date(new Date(`${today}T00:00:00Z`).getTime()-86400000));
        const returned=data.last===yesterday;
        if(data.last===today)return false;
        storage.setItem('last-slot:visits',JSON.stringify({last:today}));return returned;
      }catch{return false;}
    }
  };
}

export function sharePayload(puzzle,record,state,origin='https://marvelrivals.net') {
  const url=`${origin}/play/last-slot/#challenge=${encodeURIComponent(puzzle.id)}&v=${VERSION}&src=share`;
  const outcome=state.status==='won'?`${state.turn}/3 turns · rescued`:state.status==='lost'?`${state.turn}/3 turns · not rescued`:'Rescue still in progress';
  const first=record.first?`${record.first.status} in ${record.first.turns}/3 turns with ${HEROES[record.first.hero].name}`:'in progress';
  return {title:`Last Slot #${String(puzzle.number).padStart(3,'0')}`,url,text:`Last Slot ${puzzle.kind==='tutorial'?'Lesson':'#'}${puzzle.number}\n${HEROES[record.hero].name} · ${outcome}\nFirst try: ${first} · Retries: ${record.retries}\nCan you save this team?`};
}
export async function deliverShare(payload,environment) {
  if(typeof environment.share==='function'){
    try{await environment.share(payload);return 'shared';}catch(error){if(error.name==='AbortError')return 'cancelled';}
  }
  if(typeof environment.clipboard?.writeText==='function'){
    try{await environment.clipboard.writeText(`${payload.text}\n${payload.url}`);return 'copied';}catch{/* Present selectable text next. */}
  }
  return 'text';
}
