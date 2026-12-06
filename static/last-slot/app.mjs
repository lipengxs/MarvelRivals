import {HEROES,VERSION,createState,legalActions,applyAction,replay,dangerCells,same,key,actionId} from './rules-v1.mjs';
import {utcDate,nextReset,resolveChallenge,newRecord,resetRecord,commitRecord,makeStorage,sharePayload,deliverShare} from './session.mjs';

const $=id=>document.getElementById(id);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const track=(name,data={})=>window.marvelDecisionTrack?.(name,{rules_version:VERSION,...data});
const storage=makeStorage(()=>window.localStorage);
let puzzles=[],schedule,puzzle,record,state,mode='move',preview=null,routes=[],focusCell=null,loadedDay,openingNotice='',dayNoticeShown=false,fromShare=false;
const coordinate=p=>`(${p.join(', ')})`;
const arrows=['↑','→','↓','←'];
function notice(message) { $('notice').textContent=message; $('notice').hidden=!message; }
function events(name,extra={}) { track(name,{challenge_id:puzzle.id,challenge_kind:puzzle.kind,hero:record.hero,practice:record.practice,from_share:fromShare,...extra}); }
function persist() {storage.save(record); if(storage.notice)notice(storage.notice);}

function loadChallenge() {
  const resolved=resolveChallenge(location.hash,puzzles,schedule);
  puzzle=resolved.puzzle;fromShare=resolved.referral;openingNotice=resolved.error;loadedDay=utcDate();dayNoticeShown=false;
  notice(openingNotice);
  if(!puzzle){$('play-area').hidden=true;$('result').hidden=true;$('mission-title').textContent='Choose your next rescue';$('issue-label').textContent='PRACTICE ARCHIVE';$('mode-label').textContent='OPEN FOR PRACTICE';return;}
  record=storage.load(puzzle)||newRecord(puzzle);
  state=replay(puzzle,record.hero,record.actions);
  mode='move';preview=null;routes=[];focusCell=null;
  $('hint-details').open=false;
  $('challenge-select').value=puzzle.id;
  $('play-area').hidden=false;
  $('mission-title').textContent=puzzle.title;
  $('issue-label').textContent=puzzle.kind==='tutorial'?`FLIGHT SCHOOL / LESSON ${puzzle.number} OF 5`:`DAILY RESCUE / #${String(puzzle.number).padStart(3,'0')}`;
  $('mission-brief').textContent=puzzle.brief;
  $('hint-text').textContent=puzzle.hint;
  $('share-status').textContent='';$('share-fallback').hidden=true;
  notice(storage.notice || openingNotice);
  events('challenge_view');
  if(resolved.referral)events('challenge_referral_open');
  render();
}

function chooseHero(hero) {
  if(hero===record.hero)return;
  const abandoning=!record.first&&record.actions.length>0;
  if(abandoning)events('challenge_complete',{outcome:'abandoned',turns:state.turn,retries:record.retries});
  record=resetRecord(record,puzzle,hero);
  state=createState(puzzle,hero);mode='move';preview=null;routes=[];persist();
  if(abandoning)notice('Your first attempt was recorded as abandoned. You can now try another hero in practice.');
  render();
}

function render() {
  const hero=HEROES[record.hero],finished=state.status!=='playing';
  const legal=legalActions(state).filter(a=>a.type===mode);
  const shownDanger=dangerCells(preview?.state || state);
  const activeCell=document.activeElement?.dataset.cell;
  $('mode-label').textContent=record.practice?'PRACTICE · UNDO AVAILABLE':finished?'FIRST TRY RECORDED':'FIRST TRY · PREVIEW FREELY';
  $('turn-counter').textContent=`${state.turn} / 3 TURNS`;
  $('skill-name').textContent=hero.skill;
  $('skill-state').textContent=state.skillUsed?'Ability spent':'Once per puzzle';
  document.querySelectorAll('[data-mode]').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
    button.disabled=finished||(button.dataset.mode==='skill'&&state.skillUsed);
  });
  $('hero-choices').innerHTML=puzzle.candidates.map(id=>{
    const h=HEROES[id];
    return `<button class="hero-choice" type="button" data-hero="${id}" aria-pressed="${id===record.hero}" style="--hero-color:${h.color}"><span class="hero-heading"><span class="hero-monogram" aria-hidden="true">${h.mark}</span><span><strong>${h.name}</strong><em>${h.skill}</em></span></span><p>${h.description}</p></button>`;
  }).join('');
  $('hero-choices').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>chooseHero(b.dataset.hero)));
  $('locked-team').innerHTML=`<span>Iron Man</span><span>Black Panther</span><span>Thor</span><span>Scarlet Witch</span><span class="rescue-tag">${escape(puzzle.allyName)} · SOS</span>`;
  $('rescue-status').textContent=state.carrying?`${puzzle.allyName} is with you. Reach the exit.`:`${puzzle.allyName} needs a rescue at ${coordinate(state.ally)}.`;
  $('attempt-note').textContent=record.first?`First try: ${record.first.status} with ${HEROES[record.first.hero].name}. Practice retries: ${record.retries}.`:'Your first valid action starts the recorded attempt. Restarting after that records an abandoned first try.';
  $('undo-button').disabled=!record.practice||record.actions.length===0;
  let html='';
  for(let r=1;r<=7;r++){
    html+='<div class="board-row" role="row">';
    for(let c=1;c<=7;c++){
      const at=[r,c],k=key(at),wall=state.walls.some(p=>same(p,at)),turret=state.turrets.find(t=>same(t.at,at));
      const isPlayer=same(state.at,at),isAlly=!state.carrying&&same(state.ally,at),isExit=same(state.exit,at);
      const can=legal.some(a=>same(a.to,at));
      const selected=preview&&same(preview.action.to,at);
      const onPath=preview?.action.path.some(p=>same(p,at));
      const classes=['cell',shownDanger.has(k)?'danger':'',can?'legal':'',isExit?'is-exit':'',selected?'selected':'',onPath?'path':''].filter(Boolean).join(' ');
      const labels=[`Row ${r}, column ${c}`,isPlayer?`you, ${hero.name}`:'',isAlly?`rescue ${puzzle.allyName}`:'',wall?'breakable wall':'',turret?`turret facing ${['north','east','south','west'][turret.direction]}`:'',isExit?'exit':'',shownDanger.has(k)?'in firing lane':'',can?`legal ${mode}`:''].filter(Boolean).join('; ');
      const tab=focusCell?k===focusCell:isPlayer;
      html+=`<button type="button" role="gridcell" class="${classes}" data-cell="${k}" data-row="${r}" data-col="${c}" aria-rowindex="${r}" aria-colindex="${c}" aria-label="${escape(labels)}" aria-selected="${Boolean(selected)}" tabindex="${tab?0:-1}" style="--hero-color:${hero.color}">${isExit?'<span class="tile-exit">EXIT ↗</span>':''}${wall?'<span class="piece wall-piece" aria-hidden="true"></span>':''}${turret?`<span class="piece turret-piece" aria-hidden="true">${arrows[turret.direction]}</span>`:''}${isAlly?'<span class="piece ally-piece" aria-hidden="true">+</span>':''}${isPlayer?`<span class="piece player-piece ${state.carrying?'carrying':''}" aria-hidden="true">${hero.mark}</span>`:''}${selected?'<span class="preview-marker" aria-hidden="true"></span>':''}</button>`;
    }
    html+='</div>';
  }
  $('board').innerHTML=html;
  $('board').querySelectorAll('[data-cell]').forEach(b=>{
    b.addEventListener('click',()=>selectCell(b.dataset.cell));
    b.addEventListener('focus',()=>{focusCell=b.dataset.cell;$('board').querySelectorAll('[data-cell]').forEach(cell=>cell.tabIndex=cell===b?0:-1);});
  });
  if(activeCell)$('board').querySelector(`[data-cell="${activeCell}"]`)?.focus({preventScroll:true});
  renderPreview();renderResult();
}

function renderPreview() {
  const finished=state.status!=='playing';
  const panel=$('preview-panel');panel.classList.toggle('is-fatal',preview?.state.status==='lost');panel.classList.toggle('is-winning',preview?.state.status==='won');
  const h=HEROES[record.hero];
  let text=finished?state.reason:`${mode==='skill'?h.description:mode==='smash'?'Break a wall next to you. You stay where you are.':'Move 1–2 spaces in one straight line.'} Select a highlighted square to preview.`;
  if(preview){
    const verb=mode==='smash'?'Break wall':mode==='skill'?h.skill:'Move';
    const outcome=preview.state.status==='won'?'RESCUE COMPLETE — both of you will survive at the exit.':preview.state.status==='lost'?`DANGER — ${preview.state.reason}`:preview.protected?'Shield blocks this fire phase. It expires before your next action.':preview.state.carrying?'Safe this turn. Your teammate will be with you.':'Safe this turn. Your teammate still needs a rescue.';
    text=`${verb} → ${coordinate(preview.action.to)}. ${outcome}`;
  }
  $('preview-text').textContent=text;
  $('confirm-action').disabled=!preview||finished;
  $('confirm-action').firstChild.textContent=`Confirm ${mode==='skill'?'ability':mode==='smash'?'break':'move'} `;
  $('route-label').hidden=routes.length<2;
  $('route-select').innerHTML=routes.map((a,i)=>`<option value="${i}" ${preview&&actionId(preview.action)===actionId(a)?'selected':''}>Route ${i+1}: ${a.path.map(coordinate).join(' → ')}</option>`).join('');
}

function selectCell(k) {
  if(state.status!=='playing')return;
  focusCell=k;
  const at=k.split(',').map(Number);
  routes=legalActions(state).filter(a=>a.type===mode&&same(a.to,at));
  preview=routes.length?applyAction(state,routes[0]):null;
  render();
  if(!routes.length)$('preview-text').textContent='That square is not a legal destination for this action. Choose a highlighted square. No turn was spent.';
}
function setMode(next) {if(state.status!=='playing'||(next==='skill'&&state.skillUsed))return;mode=next;preview=null;routes=[];render();}
function commit() {
  if(!preview||state.status!=='playing')return;
  const result=applyAction(state,preview.action);if(!result.valid)return;
  const starting=!record.runStarted;
  if(starting){
    if(record.practice)events('challenge_retry',{retry_number:record.retries+1});
    events('challenge_start');
    if(storage.startDay())events('challenge_next_day_return');
  }
  record=commitRecord(record,puzzle,result);state=result.state;persist();
  preview=null;routes=[];
  if(mode==='skill')mode='move';
  if(state.status!=='playing')events('challenge_complete',{outcome:state.status,turns:state.turn,retries:record.retries});
  render();
  if(state.status!=='playing')$('result').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'});
}
function restart() {
  const abandoned=!record.first&&record.actions.length>0;
  if(abandoned)events('challenge_complete',{outcome:'abandoned',turns:state.turn,retries:record.retries});
  record=resetRecord(record,puzzle);state=createState(puzzle,record.hero);preview=null;routes=[];mode='move';persist();
  if(abandoned)notice('Your first try was recorded as abandoned. Practice is now open, including undo.');
  render();
}
function renderResult() {
  const result=$('result');result.hidden=state.status==='playing';if(result.hidden)return;
  result.classList.toggle('failed',state.status==='lost');
  $('result-kicker').textContent=state.status==='won'?'EXTRACTION CONFIRMED':'MISSION REPLAY';
  $('result-title').textContent=state.status==='won'?'Good pick. Great save.':'Every move tells you something.';
  $('result-description').textContent=state.reason;
  $('first-result').textContent=`${HEROES[record.hero].name} · ${state.turn}/3 turns · First try: ${record.first.status} · Practice retries: ${record.retries}`;
  const heroLinks=[{name:HEROES[record.hero].name,slug:HEROES[record.hero].slug},{name:puzzle.allyName,slug:puzzle.allyHero}];
  $('related-guides').innerHTML='<span>Take the idea into your next match</span>'+heroLinks.map(h=>`<a href="/heroes/${h.slug}/" data-analytics-event="challenge_guide_click">${escape(h.name)} guide ↗</a>`).join('');
  $('next-lesson').hidden=puzzle.kind!=='tutorial'||puzzle.number>=5;
}

function populatePicker() {
  const today=utcDate();
  const published=new Set(Object.entries(schedule.dates).filter(([date])=>date<=today).map(([,id])=>id));
  $('challenge-select').innerHTML='<option value="">Choose a challenge</option><optgroup label="Flight school">'+puzzles.filter(p=>p.kind==='tutorial').map(p=>`<option value="${p.id}">Lesson ${p.number} · ${escape(p.title)}</option>`).join('')+'</optgroup><optgroup label="Daily archive">'+puzzles.filter(p=>p.kind==='daily'&&published.has(p.id)).map(p=>`<option value="${p.id}">#${String(p.number).padStart(3,'0')} · ${escape(p.title)}</option>`).join('')+'</optgroup>';
}
function goTo(id) {location.hash=`challenge=${encodeURIComponent(id)}&v=${VERSION}`;}
function clock() {
  const now=new Date(),remaining=Math.max(0,Math.floor((nextReset(now)-now)/1000));
  $('clock-label').textContent=schedule.dates[utcDate(new Date(nextReset(now)))]?'Next daily · 00:00 UTC':'Next UTC day · 00:00 UTC';
  $('countdown').textContent=[Math.floor(remaining/3600),Math.floor(remaining%3600/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':');
  $('local-reset').textContent=`Your time: ${new Date(nextReset(now)).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',timeZoneName:'short'})}`;
  if(loadedDay&&utcDate(now)!==loadedDay&&!dayNoticeShown){dayNoticeShown=true;populatePicker();notice('A new UTC day has started. Your current puzzle is unchanged. Choose Today’s challenge when you are ready.');}
}

try {
  const responses=await Promise.all(['puzzles-v1.json','schedule.json'].map(file=>fetch(new URL(file,import.meta.url))));
  if(responses.some(r=>!r.ok))throw new Error('Puzzle data unavailable');
  [puzzles,schedule]=await Promise.all(responses.map(r=>r.json()));
  populatePicker();
  $('hero-handbook').innerHTML=Object.values(HEROES).map(h=>`<article><h3>${h.name} · ${h.skill}</h3><p>${h.description}</p></article>`).join('');
  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
  $('route-select').addEventListener('change',()=>{preview=applyAction(state,routes[Number($('route-select').value)]);render();});
  $('confirm-action').addEventListener('click',commit);
  $('restart-button').addEventListener('click',restart);$('practice-button').addEventListener('click',restart);
  $('undo-button').addEventListener('click',()=>{if(!record.practice||!record.actions.length)return;record.actions.pop();state=replay(puzzle,record.hero,record.actions);preview=null;routes=[];mode='move';persist();render();});
  $('challenge-select').addEventListener('change',()=>{if($('challenge-select').value)goTo($('challenge-select').value);});
  $('today-button').addEventListener('click',()=>{if(location.hash)location.hash='';else loadChallenge();});
  $('next-lesson').addEventListener('click',()=>goTo(`learn-${String(puzzle.number+1).padStart(2,'0')}`));
  $('share-button').addEventListener('click',async()=>{
    events('challenge_share_click');const payload=sharePayload(puzzle,record,state,location.origin);
    const outcome=await deliverShare(payload,{share:navigator.share?.bind(navigator),clipboard:navigator.clipboard});
    $('share-status').textContent={shared:'Challenge shared.',copied:'Challenge copied. Paste it into a message to a friend.',cancelled:'Sharing cancelled. Your result is still here.',text:'Select and copy the challenge below.'}[outcome];
    if(outcome==='text'){$('share-fallback').hidden=false;$('share-text').value=`${payload.text}\n${payload.url}`;$('share-text').focus();$('share-text').select();}
  });
  $('board').addEventListener('keydown',event=>{
    const focused=event.target.closest('[data-cell]');if(!focused)return;
    if(event.key.toLowerCase()==='c'){event.preventDefault();commit();return;}
    if(['1','2','3'].includes(event.key)){event.preventDefault();setMode(['move','smash','skill'][Number(event.key)-1]);return;}
    const changes={ArrowUp:[-1,0],ArrowRight:[0,1],ArrowDown:[1,0],ArrowLeft:[0,-1]};
    if(!changes[event.key])return;
    event.preventDefault();const at=focused.dataset.cell.split(',').map(Number),d=changes[event.key];const next=[Math.max(1,Math.min(7,at[0]+d[0])),Math.max(1,Math.min(7,at[1]+d[1]))];
    focusCell=key(next);$('board').querySelectorAll('[data-cell]').forEach(b=>b.tabIndex=b.dataset.cell===focusCell?0:-1);$('board').querySelector(`[data-cell="${focusCell}"]`).focus();
  });
  window.addEventListener('hashchange',()=>{if(!['#game','#how-to-play'].includes(location.hash))loadChallenge();});
  loadChallenge();clock();setInterval(clock,1000);
  // Board loading changes the rules section's position after native hash scroll.
  if(location.hash==='#how-to-play')requestAnimationFrame(()=>$('how-to-play').scrollIntoView({block:'start',behavior:'instant'}));
} catch(error) {
  $('mission-title').textContent='Mission control is offline';
  notice('The puzzle could not load. Reload to try again. The rules and Tracker guide below are still available.');
  console.error('Last Slot failed to load:',error);
}
