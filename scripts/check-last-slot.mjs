import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {VERSION,HEROES,solve,replay} from '../static/last-slot/rules-v1.mjs';
const source=new URL('../static/last-slot/puzzles-v1.json',import.meta.url);
const puzzles=JSON.parse(await fs.readFile(source,'utf8'));
const schedule=JSON.parse(await fs.readFile(new URL('../static/last-slot/schedule.json',import.meta.url),'utf8'));
assert.equal(puzzles.filter(p=>p.kind==='tutorial').length,5);
assert(puzzles.filter(p=>p.kind==='daily').length>=14);
assert.equal(new Set(puzzles.map(p=>p.id)).size,puzzles.length);
let multiple=0;
for(const puzzle of puzzles){
 assert.equal(puzzle.version,VERSION);
 assert.equal(puzzle.candidates.length,3);
 assert.equal(new Set(puzzle.candidates).size,3);
 assert(puzzle.candidates.every(h=>HEROES[h]));
 const cell=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isInteger(n)&&n>=1&&n<=7);
 assert([puzzle.start,puzzle.ally,puzzle.exit,...puzzle.walls,...puzzle.turrets.map(t=>t.at)].every(cell),`${puzzle.id}: invalid board coordinate`);
 const blocked=[...puzzle.walls,...puzzle.turrets.map(t=>t.at)].map(String);
 assert.equal(new Set(blocked).size,blocked.length,`${puzzle.id}: overlapping blockers`);
 assert([puzzle.start,puzzle.ally,puzzle.exit].every(p=>!blocked.includes(String(p))),`${puzzle.id}: occupied character/exit`);
 assert.notDeepEqual(puzzle.start,puzzle.ally);
 assert(puzzle.turrets.every(t=>Number.isInteger(t.direction)&&t.direction>=0&&t.direction<=3));
 const solutions=solve(puzzle,2);
 assert(solutions.length,`${puzzle.id} has no solution`);
 if(puzzle.kind==='daily'&&solutions.length>=2)multiple++;
 if(process.argv.includes('--write-witnesses')&&!puzzle.witnesses?.length)puzzle.witnesses=solutions;
 assert(puzzle.witnesses?.length,`${puzzle.id}: missing recorded witness`);
 for(const witness of puzzle.witnesses)assert.equal(replay(puzzle,witness.hero,witness.actions).status,'won',puzzle.id);
 console.log(`${puzzle.id}: ${solutions.length>=2?'multiple solutions':'one solution'}; ${solutions[0].hero}, ${solutions[0].actions.length} turns`);
}
assert(multiple>=7,`Only ${multiple} daily puzzles have multiple solutions`);
const dates=Object.keys(schedule.dates).sort();
assert(dates.length>=14);assert.equal(new Set(Object.values(schedule.dates)).size,dates.length);
for(const [index,date]of dates.entries()){assert.equal(new Date(`${date}T00:00:00Z`).toISOString().slice(0,10),date);if(index)assert.equal(Date.parse(date)-Date.parse(dates[index-1]),86400000);assert(puzzles.some(p=>p.id===schedule.dates[date]&&p.kind==='daily'));}
if(process.argv.includes('--write-witnesses'))await fs.writeFile(source,JSON.stringify(puzzles,null,2)+'\n');
console.log(`PASS: ${puzzles.length} authored puzzles; ${multiple} multi-solution daily puzzles; ${Object.keys(schedule.dates).length} scheduled UTC days.`);
