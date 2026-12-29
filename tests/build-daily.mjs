import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { Challenge, problem, DAYS } from '../src/daily.js';
import { seeded, invest, fight } from './arena.mjs';

// Calibration is an offline authoring step. Replaying a winning set of
// purchases is a regression test, never a hint or an auto-solver in the game.
export function candidate(quest, run) {
  const g = new Challenge(quest);
  const rand = seeded(Math.imul(quest.i + 19, 98307) + Math.imul(run + 78, 977801));
  const profile = ['casual', 'expert', 'planner', 'casual', 'casual'][run % 5];
  invest(g, profile, rand);
  return g.formation;
}
export function solve(quest, plan) {
  const g = new Challenge(quest, plan);
  fight(g);
  return g.phase === 'won';
}
function calibrate(i) {
  const q = problem(i);
  const plans = Array.from({ length: 42 }, (_, j) => candidate(q, j));
  let low = 15,
    high = Math.ceil(q.budget * 1.6),
    result,
    score;
  const goal = [12, 10, 7, 9, 13, 6, 9, 11][i % 8];
  while (high - low > 3) {
    const guess = Math.floor((high + low) / 2);
    q.stats.hp = guess;
    const wins = plans.map((plan) => solve(q, plan));
    const sum = wins.filter(Boolean).length;
    if (sum >= goal) {
      low = guess;
      result = wins.indexOf(true);
      score = sum;
    } else high = guess;
  }
  if (result == null) throw Error('No verified formation for ' + i);
  return [low, result, score];
}
if (fileURLToPath(import.meta.url) === resolve(process.argv[1] || '')) {
  const count = Number(process.env.COUNT || DAYS);
  const table = [];
  for (let i = 0; i < count; i++) {
    table.push(calibrate(i));
    if (i % 30 === 0) console.log(i, table[i]);
  }
  const save = (file, data) => writeFile(new URL(file, import.meta.url), JSON.stringify(data) + '\n');
  console.log(
    'Range of winning plans out of 42',
    Math.min(...table.map((x) => x[2])),
    Math.max(...table.map((x) => x[2])),
  );
  if (process.argv.includes('--write') && count === DAYS) {
    await save(
      '../src/daily-data.json',
      table.map((x) => x[0]),
    );
    await save(
      './daily-witness.json',
      table.map((x) => x[1]),
    );
  }
}
