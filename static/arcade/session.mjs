import {VERSION,initialState,replay,applyAction,resolveDate,GAMES} from './rules-v1.mjs';
export const saveKey=(kind,date)=>`mr-arcade-v${VERSION}:${kind}:${date}`;
export const summary=state=>({status:state.status,moves:state.moves,...(state.score===undefined?{}:{score:state.score})});
export const newRecord=(kind,date)=>({version:VERSION,kind,date,actions:[],first:null,practice:false,retries:0,started:false});
export function commit(record,action) {
  const before=replay(record.kind,record.date,record.actions),state=applyAction(record.kind,record.date,before,action);
  const starting=!record.started&&state.moves>0;
  const next={...record,actions:[...record.actions,action],started:record.started||state.moves>0,retries:record.retries+Number(starting&&record.practice)};
  if(state.status!=='playing'&&!next.first)next.first=summary(state);
  return {record:next,state,starting};
}
export function restart(record) {
  const state=replay(record.kind,record.date,record.actions);
  const first=record.first||(state.moves?{...summary(state),status:'abandoned'}:null);
  return {...record,actions:[],first,practice:Boolean(first),started:false};
}
export function readRecord(raw,kind,date) {
  if(!raw)return newRecord(kind,date);
  const record=JSON.parse(raw);
  if(!record||record.version!==VERSION||record.kind!==kind||record.date!==date||!Array.isArray(record.actions)||record.actions.length>9||typeof record.practice!=='boolean'||typeof record.started!=='boolean'||!Number.isInteger(record.retries)||record.retries<0||record.retries>100000)throw new Error('Invalid save.');
  const state=replay(kind,date,record.actions);
  if(record.started!==(state.moves>0)||(!record.practice&&record.retries!==0))throw new Error('Inconsistent attempt.');
  if(record.first){
    const first=record.first,limit=kind==='rescue-relay'?6:kind==='hero-signal'?4:5;
    if(!['won','lost','complete','abandoned'].includes(first.status)||!Number.isInteger(first.moves)||first.moves<1||first.moves>limit)throw new Error('Invalid first result.');
    if(kind==='last-pick'&&(!Number.isInteger(first.score)||first.score<0||first.score>first.moves))throw new Error('Invalid draft score.');
    if(!record.practice&&JSON.stringify(first)!==JSON.stringify(summary(state)))throw new Error('First result disagrees with replay.');
  }else if(record.practice||state.status!=='playing')throw new Error('Missing first result.');
  return record;
}
export function storage(accessor) {
  let target,notice='';try{target=accessor();}catch{notice='Storage is unavailable. You can play, but progress will not be kept.';}
  return {
    get notice(){return notice;},
    load(kind,date){
      if(!target)return newRecord(kind,date);
      try{return readRecord(target.getItem(saveKey(kind,date)),kind,date);}
      catch{notice='The saved run could not be read. A fresh run has been opened.';return newRecord(kind,date);}
    },
    save(record){
      if(!target)return;
      try{target.setItem(saveKey(record.kind,record.date),JSON.stringify(record));}
      catch{notice='Storage is unavailable or full. This run works, but progress will not be kept.';}
    }
  };
}
export function sharePayload(record,state,origin) {
  const game=GAMES.find(item=>item.id===record.kind),describe=result=>result?result.status==='abandoned'?'abandoned':record.kind==='last-pick'?`${result.score}/5`:result.status==='won'?`solved in ${result.moves}`:`${result.status} after ${result.moves}`:'not finished';
  return {title:game.name,text:`${game.name} · ${record.date} · v${VERSION}\nFirst: ${describe(record.first)} · Current: ${describe(summary(state))}\nPractice starts: ${record.retries}`,url:`${origin}${game.path}#date=${record.date}&v=${VERSION}&from=share`};
}
export {resolveDate,initialState,replay};
