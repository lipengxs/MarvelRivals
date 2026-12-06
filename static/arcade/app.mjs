import {VERSION,GAMES,HEROES,ROLE_NAMES,hero,signalAnswer,connected,draftRounds,utcDate} from './rules-v1.mjs';
import {storage,resolveDate,commit,restart,replay,sharePayload} from './session.mjs';
import {deliverShare} from '../last-slot/session.mjs';
const $=id=>document.getElementById(id),kind=document.body.dataset.arcade;
const game=GAMES.find(item=>item.id===kind),store=storage(()=>window.localStorage);
const node=(tag,text,className)=>{const element=document.createElement(tag);if(text!==undefined)element.textContent=text;if(className)element.className=className;return element;};
const track=(name,params={})=>window.marvelDecisionTrack?.(name,{game:kind,rules_version:VERSION,challenge_date:date,...params});
let date,record,state,referral=false,focusAt=null;
function notice(message){$('game-notice').textContent=message;$('game-notice').hidden=!message;}
function load(){
  try{({date,referral}=resolveDate(location.hash));record=store.load(kind,date);state=replay(kind,date,record.actions);}
  catch(error){notice(error.message);$('game-content').replaceChildren();$('restart-game').disabled=true;$('share-game').disabled=true;$('copy-game').disabled=true;return;}
  $('daily-date').textContent=date+' · UTC';$('restart-game').disabled=false;focusAt=null;render();notice(store.notice);track('arcade_view');
}
function action(value){
  try{
    const result=commit(record,value);record=result.record;state=result.state;
    if(result.starting){track('arcade_start',{practice:record.practice});if(record.practice)track('arcade_retry',{retry_number:record.retries});if(referral)track('arcade_referral_start');}
    store.save(record);render();notice(store.notice|| (utcDate()!==date?'Your run is still on '+date+'. Today’s new puzzle is available from the Today button.':''));
    if(state.status!=='playing'){track('arcade_complete',{outcome:state.status,moves:state.moves,score:state.score,practice:record.practice});$('arcade-result').focus();}
  }catch(error){notice(error.message);}
}
function render(){
  const content=$('game-content');content.replaceChildren();
  $('attempt-label').textContent=record.practice?'PRACTICE':record.first?'FIRST RESULT SAVED':'FIRST ATTEMPT';
  $('attempt-info').textContent=record.first?`First: ${record.first.status}${kind==='last-pick'?` · ${record.first.score}/5`:''}. Practice starts: ${record.retries}.`:'Your first action starts the attempt. Restarting after that saves an abandoned first result.';
  $('share-game').disabled=state.status==='playing';$('copy-game').disabled=state.status==='playing';$('share-fallback').hidden=true;$('share-status').textContent='';
  if(kind==='hero-signal')renderSignal(content);
  if(kind==='rescue-relay')renderRelay(content);
  if(kind==='last-pick')renderDraft(content);
  const result=$('arcade-result');result.hidden=state.status==='playing';
  if(!result.hidden){
    result.replaceChildren(node('h2',kind==='last-pick'?`${state.score} / 5 · Draft complete`:state.status==='won'?'Signal connected.':'A new plan for practice.'));
    result.append(node('p',kind==='hero-signal'?`Today’s hero: ${signalAnswer(date).name}. You used ${state.moves} of 4 guesses.`:kind==='rescue-relay'?`You used ${state.moves} of 6 rotations. The signal must reach both the ally and exit.`:'The result uses the roles in this puzzle’s dated roster. Review the explanations, then try another run.'));
  }
}
function renderSignal(content){
  content.append(node('h2',`${state.moves} / 4 guesses`));
  const wrap=node('div',undefined,'clue-scroll');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Guess feedback; scroll for more columns');
  const table=node('table');const caption=node('caption','✓ matches. ↑ means more letters / a later initial. ↓ means fewer letters / an earlier initial. Spaces and hyphens do not count as letters.');const head=node('thead'),row=node('tr');
  for(const title of ['Your guess','Role','Letters','First letter'])row.append(node('th',title));head.append(row);const body=node('tbody');
  state.rows.forEach((clue,i)=>{const row=node('tr');row.append(node('th',hero(state.guesses[i]).name));for(const [text,match]of [[`${ROLE_NAMES[clue.role]} ${clue.roleMatch?'✓':'≠'}`,clue.roleMatch],[`${clue.letters} ${['↓','✓','↑'][clue.letterDirection+1]}`,!clue.letterDirection],[`${clue.initial} ${['↓','✓','↑'][clue.initialDirection+1]}`,!clue.initialDirection]])row.append(node('td',text,match?'clue-match':'clue-other'));body.append(row);});
  table.append(caption,head,body);wrap.append(table);content.append(wrap);
  const form=node('form',undefined,'guess-form'),label=node('label','Choose a hero');label.htmlFor='guess-hero';const select=node('select');select.id='guess-hero';
  const empty=node('option','Select a hero…');empty.value='';select.append(empty);
  for(const item of HEROES.slice(0,8).filter(h=>!state.guesses.includes(h.id))){const option=node('option',item.name);option.value=item.id;select.append(option);}
  select.disabled=state.status!=='playing';const button=node('button','Read this signal →','arcade-button');button.type='submit';button.disabled=select.disabled;
  form.append(label,select,button);form.addEventListener('submit',event=>{event.preventDefault();action({type:'guess',hero:select.value});if(state.status==='playing')$('guess-hero')?.focus();});content.append(form);
}
function renderRelay(content){
  const reach=connected(state);content.append(node('h2',`${state.moves} / 6 rotations`));
  const status=node('p',`Ally: ${reach.has(state.ally)?'connected':'waiting'} · Exit: ${reach.has(state.exit)?'connected':'waiting'}`);status.setAttribute('role','status');content.append(status);
  const grid=node('div',undefined,'relay-grid');grid.setAttribute('role','grid');grid.setAttribute('aria-label','Five by five relay. Arrow keys move focus; Enter or Space rotates clockwise.');
  const first=focusAt??state.tiles.findIndex((mask,i)=>mask&&!state.fixed.includes(i));
  for(let r=0;r<5;r++){
    const row=node('div',undefined,'relay-row');row.setAttribute('role','row');
    for(let c=0;c<5;c++){
      const at=r*5+c,mask=state.tiles[at],label=at===state.start?'S':at===state.ally?'R':at===state.exit?'E':'';
      const button=node('button',undefined,`relay-cell${reach.has(at)?' connected':''}${label?' marked':''}`);button.type='button';button.dataset.at=at;button.setAttribute('role','gridcell');button.tabIndex=at===first?0:-1;
      const ports=[1,2,4,8].map((port,i)=>mask&port?['up','right','down','left'][i]:null).filter(Boolean);
      button.setAttribute('aria-label',`Row ${r+1}, column ${c+1}${label?`, ${label==='S'?'start':label==='R'?'ally':'exit'}`:''}; ports ${ports.join(', ')||'none'}${state.fixed.includes(at)?'; fixed':'; rotate clockwise'}`);
      button.disabled=state.status!=='playing'||state.fixed.includes(at)||!mask;
      for(const direction of ports)button.append(node('i',undefined,'pipe '+direction));
      const center=node('span',label,'pipe-center');center.setAttribute('aria-hidden','true');button.append(center);
      button.addEventListener('click',()=>{focusAt=at;action({type:'rotate',at});if(state.status==='playing')$('game-content').querySelector(`[data-at="${at}"]`)?.focus({preventScroll:true});});
      button.addEventListener('keydown',event=>{
        const delta={ArrowUp:-5,ArrowDown:5,ArrowLeft:-1,ArrowRight:1}[event.key];if(!delta)return;event.preventDefault();let next=at;
        for(let k=0;k<5;k++){const prev=next;next+=delta;if(next<0||next>=25||(Math.abs(delta)===1&&Math.floor(next/5)!==Math.floor(prev/5)))break;const target=grid.querySelector(`[data-at="${next}"]`);if(target&&!target.disabled){grid.querySelectorAll('button').forEach(b=>b.tabIndex=-1);target.tabIndex=0;focusAt=next;target.focus();break;}}
      });row.append(button);
    }grid.append(row);
  }content.append(grid,node('p','S = start · R = rescued ally · E = exit. Green tiles are connected to S. All three must share one connected network.','arcade-small'));
}
function renderDraft(content){
  const round=draftRounds(date)[state.round],answer=state.answers[state.round];
  content.append(node('h2',`Round ${state.round+1} / 5 · Score ${state.score}`));
  content.append(node('p',`Finish the six-player lineup with at least ${round.target} ${ROLE_NAMES[round.role]}${round.target===1?'':'s'}.`,'draft-target'));
  const locked=node('div',undefined,'locked-cards');for(const id of round.locked){const item=hero(id),card=node('div');card.append(node('b',item.name),node('span',ROLE_NAMES[item.role]));locked.append(card);}content.append(locked,node('h3','Who takes the last slot?'));
  const candidates=node('div',undefined,'draft-candidates');
  for(const id of round.candidates){const item=hero(id),button=node('button',item.name,'draft-pick');button.type='button';button.disabled=state.phase!=='choose'||state.status!=='playing';if(answer){button.append(node('small',ROLE_NAMES[item.role]));if(item.role===round.role)button.classList.add('correct-pick');}button.addEventListener('click',()=>{action({type:'answer',hero:id});$('next-round')?.focus();});candidates.append(button);}content.append(candidates);
  if(answer){
    const correct=hero(round.candidates.find(id=>hero(id).role===round.role)),count=round.locked.filter(id=>hero(id).role===round.role).length;
    const feedback=node('p',`${answer.correct?'Correct.':'Try the role count.'} The locked team has ${count} ${ROLE_NAMES[round.role]}${count===1?'':'s'}. ${correct.name} adds one and reaches the target of ${round.target}.`,'draft-feedback');feedback.setAttribute('role','status');content.append(feedback);
    if(state.status==='playing'){const next=node('button','Next round →','arcade-button');next.type='button';next.id='next-round';next.addEventListener('click',()=>{action({type:'next'});$('game-content').querySelector('.draft-pick')?.focus();});content.append(next);}
  }
}
$('restart-game').addEventListener('click',()=>{
  const abandoned=!record.first&&state.moves>0;record=restart(record);store.save(record);state=replay(kind,date,[]);focusAt=null;render();notice(store.notice||(abandoned?'Your first attempt was saved as abandoned. This is now practice.':'A fresh run is ready.'));
});
async function shareRun(copyOnly=false){
  const payload=sharePayload(record,state,location.origin);track('arcade_share_click',{method:copyOnly?'copy':'system'});
  const result=await deliverShare(payload,{share:copyOnly?undefined:navigator.share?.bind(navigator),clipboard:navigator.clipboard});
  $('share-status').textContent={shared:'Shared.',copied:'Challenge copied.',cancelled:'Share cancelled.',text:'Copy the text and challenge link below.'}[result];
  if(result==='text'){$('share-text').value=payload.text+'\n'+payload.url;$('share-fallback').hidden=false;$('share-text').focus();$('share-text').select();}
}
$('share-game').addEventListener('click',()=>shareRun());
$('copy-game').addEventListener('click',()=>shareRun(true));
$('today-game').addEventListener('click',()=>{if(location.hash)location.hash='';else load();});
window.addEventListener('hashchange',()=>{if(!['#game','#how-to-play','#main'].includes(location.hash))load();});
load();
