// node --test pipeline/review-store.test.mjs
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {readReview} from './review-store.mjs';

const planted = marks => {
  const root = mkdtempSync(join(tmpdir(), 'review-store-')), dir = join(root, 'projects', 'demo');
  mkdirSync(dir, {recursive: true});
  writeFileSync(join(dir, 'storyboard.json'), '{}');
  writeFileSync(join(dir, 'review.json'), JSON.stringify({project: 'demo', lastId: 1, marks}));
  return root;
};
const good = {id: 'm1', start: 1, end: 2, note: 'make the chart bigger', kind: 'change', status: 'open', stage: 'video'};

test('a mark written by anything else is read by the same rules as a write', () => {
  const root = planted([
    {...good, shots: ['review-shots/1.00s.png', '../../../etc/passwd', '/etc/hosts', 'review-shots/../x.png', 'review-shots/a.svg']},
    {...good, id: 'm2', kind: 'run-this'},
    {...good, id: 'm3', status: 'approved'},
    {...good, id: '../m4'},
    {...good, id: 'm5', note: 'x'.repeat(2001)},
    {...good, id: 'm6', start: 5, end: 1},
    {...good, id: 'm7', reply: {toString: 'x'}},
    {...good, id: 'm8', extra: 'kept out'},
    null, 'm9',
  ]);
  const {marks, lastId} = readReview(root, 'demo');
  assert.deepEqual(marks.map(m => m.id), ['m1', 'm8']);
  assert.deepEqual(marks[0].shots, ['review-shots/1.00s.png']);
  assert.equal('extra' in marks[1], false);
  assert.equal(lastId, 8);
});

test('a mark the page wrote reads back unchanged', () => {
  const mark = {...good, ref: 'demo · intro (1–2 s)', section: 'intro', reply: '', video: 'cut.mp4', created: '2026-12-11T00:00:00.000Z', updated: '2026-12-11T00:00:00.000Z', shots: ['review-shots/1.00s.jpg']};
  assert.deepEqual(readReview(planted([mark]), 'demo').marks, [mark]);
});
