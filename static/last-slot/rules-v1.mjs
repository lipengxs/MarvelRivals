// Immutable public puzzle rules. Published v1 puzzles always use this module.
export const VERSION = '1';
export const HEROES = Object.freeze({
  strange: { name: 'Doctor Strange', mark: 'DS', color: '#ac8dff', skill: 'Portal', description: 'Teleport up to 3 Manhattan spaces. Walls do not block it.', slug: 'doctor-strange' },
  spider: { name: 'Spider-Man', mark: 'SM', color: '#ff6a78', skill: 'Web vault', description: 'Travel up to 3 spaces in a straight line, crossing at most one wall.', slug: 'spider-man' },
  hulk: { name: 'Hulk', mark: 'HU', color: '#b2e36d', skill: 'Smash & step', description: 'Break an adjacent wall and step into its space.', slug: 'hulk' },
  invisible: { name: 'Invisible Woman', mark: 'IW', color: '#83d8fa', skill: 'Shield step', description: 'Move normally, protected from every turret for this one fire phase.', slug: 'invisible-woman' },
  groot: { name: 'Groot', mark: 'GR', color: '#dfc49a', skill: 'Grow cover', description: 'Grow a wall on empty ground within 2 Manhattan spaces.', slug: 'groot' },
  magneto: { name: 'Magneto', mark: 'MG', color: '#ed96e0', skill: 'Rescue pull', description: 'Pull the ally to you along a clear straight line of up to 3 spaces.', slug: 'magneto' },
  jeff: { name: 'Jeff the Land Shark', mark: 'JF', color: '#a9dcee', skill: 'Rescue dive', description: 'Move along up to 3 connected floor spaces. You may turn or double back.', slug: 'jeff-the-land-shark' },
  rocket: { name: 'Rocket Raccoon', mark: 'RR', color: '#ffc57c', skill: 'Recall', description: 'Return to your starting space, bringing a carried ally.', slug: 'rocket-raccoon' },
});
export const key = p => p.join(',');
export const same = (a, b) => a[0] === b[0] && a[1] === b[1];
export const distance = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const inside = p => Array.isArray(p) && p.length === 2 && p.every(n => Number.isInteger(n) && n >= 1 && n <= 7);
const directions = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const add = (p, d) => [p[0] + d[0], p[1] + d[1]];
const occupied = (s, p) => s.walls.some(w => same(w, p)) || s.turrets.some(t => same(t.at, p));
const floor = (s, p) => inside(p) && !occupied(s, p);

export function createState(puzzle, hero) {
  if (String(puzzle.version) !== VERSION || !puzzle.candidates.includes(hero) || !HEROES[hero]) throw new Error('Unsupported puzzle or hero.');
  return { hero, at: [...puzzle.start], spawn: [...puzzle.start], ally: [...puzzle.ally], exit: [...puzzle.exit],
    walls: puzzle.walls.map(p => [...p]), turrets: puzzle.turrets.map(t => ({ at: [...t.at], direction: t.direction })),
    carrying: false, skillUsed: false, turn: 0, status: 'playing', reason: '', path: [] };
}

export function dangerCells(s) {
  const cells = new Set();
  for (const t of s.turrets) {
    const d = directions[t.direction];
    for (let p = add(t.at, d); inside(p); p = add(p, d)) {
      if (s.walls.some(w => same(w, p)) || s.turrets.some(other => same(other.at, p))) break;
      cells.add(key(p));
    }
  }
  return cells;
}

function straightActions(s, type, length, vault = false) {
  const actions = [];
  for (const d of directions) {
    let walls = 0; const path = [];
    for (let i = 1, p = add(s.at, d); i <= length && inside(p); i++, p = add(p, d)) {
      if (s.turrets.some(t => same(t.at, p))) break;
      path.push([...p]);
      if (s.walls.some(w => same(w, p))) { if (!vault || ++walls > 1) break; continue; }
      actions.push({ type, to: [...p], path: path.map(v => [...v]) });
    }
  }
  return actions;
}

// Only action candidates are generated here. applyAction validates against this list.
export function legalActions(s) {
  if (s.status !== 'playing') return [];
  const actions = straightActions(s, 'move', 2);
  for (const d of directions) {
    const p = add(s.at, d);
    if (s.walls.some(w => same(w, p))) actions.push({ type: 'smash', to: p, path: [] });
  }
  if (s.skillUsed) return actions;
  switch (s.hero) {
    case 'strange':
      for (let r = 1; r <= 7; r++) for (let c = 1; c <= 7; c++) {
        const p = [r,c];
        if (floor(s,p) && distance(s.at,p) > 0 && distance(s.at,p) <= 3) actions.push({ type: 'skill', to: p, path: [p] });
      }
      break;
    case 'spider': actions.push(...straightActions(s, 'skill', 3, true)); break;
    case 'hulk':
      for (const d of directions) {
        const p = add(s.at,d);
        if (s.walls.some(w => same(w,p))) actions.push({ type: 'skill', to: p, path: [p] });
      }
      break;
    case 'invisible': actions.push(...straightActions(s,'skill',2)); break;
    case 'groot':
      for (let r=1;r<=7;r++) for (let c=1;c<=7;c++) {
        const p=[r,c];
        if (floor(s,p) && distance(s.at,p)>0 && distance(s.at,p)<=2 && !same(p,s.exit) && (s.carrying || !same(p,s.ally))) actions.push({ type:'skill',to:p,path:[] });
      }
      break;
    case 'magneto': {
      const clear = straightActions(s,'skill',3).some(a => same(a.to,s.ally));
      if (!s.carrying && clear) actions.push({ type:'skill',to:[...s.ally],path:[] });
      break;
    }
    case 'jeff': {
      // Retain different routes to the same destination: one can pick up the ally.
      function visit(at,path) {
        if (path.length === 3) return;
        for (const d of directions) {
          const p=add(at,d);
          if (!floor(s,p)) continue;
          const next=[...path,p];
          actions.push({type:'skill',to:p,path:next}); visit(p,next);
        }
      }
      visit(s.at,[]); break;
    }
    case 'rocket':
      if (!same(s.at,s.spawn) && floor(s,s.spawn)) actions.push({type:'skill',to:[...s.spawn],path:[[...s.spawn]]});
      break;
  }
  return actions;
}

export function actionId(a) {
  if (!a || !['move','smash','skill'].includes(a.type) || !Array.isArray(a.to) || !inside(a.to) || !Array.isArray(a.path) || !a.path.every(p=>Array.isArray(p)&&inside(p))) return '';
  return `${a.type}:${key(a.to)}:${a.path.map(key).join(';')}`;
}

export function applyAction(state, requested) {
  const candidate = legalActions(state).find(a => actionId(a) === actionId(requested));
  if (!candidate) return { valid: false, state, message: 'Choose a highlighted legal action. No turn was spent.' };
  const s = structuredClone(state); const a=candidate;
  s.turn++;
  let protectedPhase=false;
  if (a.type==='skill') s.skillUsed=true;
  if (a.type==='smash' || (a.type==='skill' && s.hero==='hulk')) s.walls=s.walls.filter(w=>!same(w,a.to));
  if (a.type==='skill' && s.hero==='groot') s.walls.push([...a.to]);
  else if (a.type==='skill' && s.hero==='magneto') s.carrying=true;
  else if (a.type!=='smash') {
    s.at=[...a.to];
    if (!s.carrying && a.path.some(p=>same(p,s.ally))) s.carrying=true;
  }
  if (a.type==='skill' && s.hero==='invisible') protectedPhase=true;
  s.path=a.path.map(p=>[...p]);
  const hit=dangerCells(s).has(key(s.at));
  if (hit && !protectedPhase) { s.status='lost'; s.reason='A turret had a clear shot after your action.'; }
  else if (s.carrying && same(s.at,s.exit)) { s.status='won'; s.reason='Both of you made it out.'; }
  else if (s.turn>=3) { s.status='lost'; s.reason=s.carrying?'You rescued your teammate, but ran out of turns before the exit.':'Three turns are up. Your teammate still needs a rescue.'; }
  return {valid:true,state:s,action:a,hit,protected:protectedPhase,message:s.reason || (s.carrying?'Teammate aboard. Reach the exit.':'Safe for now. Find your teammate.')};
}

export function replay(puzzle,hero,actions) {
  let state=createState(puzzle,hero);
  for (const a of actions) { const r=applyAction(state,a); if (!r.valid) throw new Error('Saved action is no longer valid.'); state=r.state; }
  return state;
}

export function solve(puzzle, limit=2) {
  const solutions=[];
  for (const hero of puzzle.candidates) {
    function visit(state,actions) {
      if (solutions.length>=limit) return;
      if (state.status==='won') { solutions.push({hero,actions}); return; }
      if (state.status!=='playing') return;
      for (const action of legalActions(state)) {
        visit(applyAction(state,action).state,[...actions,action]);
        if (solutions.length>=limit) break;
      }
    }
    visit(createState(puzzle,hero),[]);
    if (solutions.length>=limit) break;
  }
  return solutions;
}
