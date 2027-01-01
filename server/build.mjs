import { Game, MAPS, TYPES, FOES, PAIRS, GIFTS, rewardAt, assault, wave } from '../src/game.js';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
const paths = MAPS.map((_, m) => new Game(m).path);
const rounds = paths.map((_, m) =>
  Array.from({ length: 90 }, (_, i) => {
    const n = i + 1,
      { hp, bossFactor, march, gap, royalGap } = assault(n, m);
    return { hp, bossFactor, march, gap, royalGap, queue: wave(n, m), gift: !!rewardAt(n) };
  }),
);
const rules = deflateSync(
  JSON.stringify({ paths, rounds, TYPES, FOES, PAIRS, gifts: Object.keys(GIFTS) }),
).toString('base64');
const src = await Promise.all(
  ['combat', 'match', 'api'].map((k) => readFile('server/' + k + '.php', 'utf8')),
);
const dest = process.argv[2] || '.qa/net-local';
await mkdir(dest, { recursive: true });
await writeFile(
  dest + '/arena.php',
  `<?php
declare(strict_types=1);
ini_set('display_errors','0');
define('BOOK',json_decode(gzuncompress(base64_decode('${rules}')),true));
` + src.map((t) => t.replace(/^<\?php/, '')).join('\n'),
);
