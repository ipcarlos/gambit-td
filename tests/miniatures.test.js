import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { KEYS } from '../src/game.js';
import { ALLY_SCALE, crests, miniature } from '../src/miniatures.js';
import { Pieces } from '../src/instances.js';

for (const compact of [false, true]) {
  test(
    'Las doce miniaturas tienen geometría propia y caben en su casilla' +
      (compact ? ' con gráficos compactos' : ''),
    () => {
      const models = new Set();
      assert.ok(ALLY_SCALE < 1);
      for (const type of KEYS) {
        const signatures = new Set();
        for (const level of [1, 2, 3]) {
          const fig = miniature(type, false, compact, level);
          const twin = miniature(type, false, compact, level);
          assert.notEqual(fig, twin);
          const base = fig.children[0].geometry;
          assert.equal(base, twin.children[0].geometry);
          models.add(base);
          let radius = 0,
            triangles = 0;
          for (const node of fig.children) {
            const { position, normal } = node.geometry.attributes;
            assert.equal(position.count, normal.count);
            triangles += position.count / 3;
            for (let i = 0; i < position.count; i++) {
              radius = Math.max(radius, Math.hypot(position.getX(i), position.getZ(i)));
            }
          }
          signatures.add(triangles);
          const box = new T.Box3().setFromObject(fig, true);
          assert.ok(Math.abs(box.min.y) < 0.001);
          assert.ok(box.max.y <= crests[type], type + ' ' + level + ' crest');
          assert.ok(radius * ALLY_SCALE < 0.45, type + ' ' + level + ' radius ' + radius);
        }
        assert.equal(signatures.size, 3);
      }
      assert.equal(models.size, 12);
    },
  );
  test(
    'La misma pieza en distintos niveles se dibuja en grupos separados' +
      (compact ? ' en WebGL por software' : ''),
    () => {
      const scene = new T.Scene(),
        figures = new Pieces(scene, compact);
      const forms = [1, 2, 3].map((n) => miniature('rook', false, compact, n));
      figures.begin();
      for (const fig of forms) figures.submit('rook', fig, false);
      figures.submit('rook', forms[1], false);
      figures.finish();
      assert.equal(figures.batches.size, 3);
      assert.deepEqual(
        [...figures.batches.values()].map((parts) => parts[0].count),
        [1, 2, 1],
      );
      figures.begin();
      for (const fig of forms) figures.submit('rook', fig, true);
      figures.finish();
      assert.equal(figures.batches.size, compact ? 6 : 3);
      const visible = Array.from(figures.batches.values()).filter((parts) => parts[0].visible);
      assert.equal(visible.length, 3);
      assert.ok(visible.every((parts) => parts.every((part) => part.count === 1)));
    },
  );
}
