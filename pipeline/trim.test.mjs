// node --test pipeline/trim.test.mjs
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import test from 'node:test';
import {movePlan, mover, moveStoryboard} from './trim.mjs';

const storyboard = () => ({
  footage: {file: 'footage.mp4', duration: 12.6},
  overlays: [
    {piece: 'text/keyword-slam', start: 1.1, end: 2.15}, {piece: 'overlays/ui-terminal', start: 2.15, end: 5.067},
    {piece: 'overlays/ui-terminal', start: 6.433, end: 10.267}, {piece: 'overlays/ui-chat', start: 10.267, end: 12.6},
  ],
});
const plan = () => ({beats: [
  {at: 1.127, kind: 'text', said: 'Whisper', piece: 'text/keyword-slam'},
  {at: 2.15, kind: 'demo', said: 'que es para transcribir', piece: 'overlays/ui-terminal', moments: [{at: 3.43, what: 'escribe'}]},
  {at: 5.07, kind: 'talk', said: 'y esto te lo da con'},
  {at: 6.45, kind: 'ui', said: 'pequeñas marcas', piece: 'overlays/ui-terminal', idea: 'x', visual: 'y', moments: [{at: 6.92, what: 'marcas'}, {at: 8.16, what: 'tiempos'}]},
  {at: 10.35, kind: 'demo', said: 'entonces la IA ya sabe', piece: 'overlays/ui-chat', moments: [{at: 11.2, what: 'responde'}]},
]});
const cut = (ranges, p = plan()) => {
  const move = mover(ranges), before = storyboard(), after = moveStoryboard(storyboard(), move);
  return movePlan(p, move, ranges, before, after).beats;
};

test('a whole scene cut takes its beat out of the plan, and the beats after it move', () => {
  const beats = cut([[6.433, 10.267]]);
  assert.deepEqual(beats.map(b => [b.at, b.said]), [[1.127, 'Whisper'], [2.15, 'que es para transcribir'], [5.07, 'y esto te lo da con'], [6.516, 'entonces la IA ya sabe']]);
  assert.deepEqual(beats.at(-1).moments, [{at: 7.366, what: 'responde'}]);
});
test('a cut inside a scene keeps its beat, without the moments that were cut', () => {
  const beat = cut([[6.8, 7.8]])[3];
  assert.equal(beat.at, 6.45);
  assert.deepEqual(beat.moments, [{at: 7.16, what: 'tiempos'}]);
});
test('cutting the head of a scene puts its beat where the scene now starts', () => {
  assert.equal(cut([[6.433, 8]])[3].at, 6.433);
});
test('a beat whose picture was cut but whose words were not is just talking', () => {
  const p = plan(); p.beats[0].at = .4;      // said from 0.4 s; its picture is only on screen from 1.1 to 2.15
  assert.deepEqual(cut([[1.05, 2.15]], p)[0], {at: .4, kind: 'talk', said: 'Whisper'});
});
test('a beat with no time, or a plan with no beats, is left as it is', () => {
  assert.deepEqual(cut([[6.433, 10.267]], {beats: [{kind: 'talk', said: 'x'}]}), [{kind: 'talk', said: 'x'}]);
  assert.deepEqual(movePlan({note: 1}, t => t, [], {}, {}), {note: 1});
});

const spans = [['a', 0, 5], ['b', 5, 9], ['c', 9, 12]];
const sections = () => spans.map(([id, start, end]) => ({id, start, end}));
const CUTS = {
  'a middle one but for a frame': [[[5, 8.967]], [['a', 0, 5], ['c', 5, 8.033]]],
  'the last but for a frame': [[[9, 11.967]], [['a', 0, 5], ['b', 5, 9.033]]],
  'the first but for a frame': [[[.033, 5]], [['b', 0, 4.033], ['c', 4.033, 7.033]]],
  'one exactly whole': [[[5, 9]], [['a', 0, 5], ['c', 5, 8]]],
};
for (const [name, [ranges, wanted]] of Object.entries(CUTS)) test(`cutting ${name} leaves no gap between sections, in both ports`, () => {
  const flat = list => list.map(x => [x.id, x.start, x.end]);
  assert.deepEqual(flat(moveStoryboard({sections: sections()}, mover(ranges)).sections), wanted);
  const py = spawnSync('python3', ['-c', 'import json,sys; sys.path.insert(0, sys.argv[1]); from trims import *; print(json.dumps(move_storyboard({"sections": json.loads(sys.argv[2])}, mover(json.loads(sys.argv[3])))["sections"]))',
    import.meta.dirname, JSON.stringify(sections()), JSON.stringify(ranges)], {encoding: 'utf8'});
  assert.equal(py.status, 0, py.stderr);
  assert.deepEqual(flat(JSON.parse(py.stdout)), wanted);
});
