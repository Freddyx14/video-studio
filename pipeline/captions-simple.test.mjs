// Tests for captions-simple.mjs — run with: node --test pipeline/captions-simple.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {assColour, buildAss, captionWindows, inWindows, mergeWindows, readThemeStyle, resolveLook} from './captions-simple.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const words = [
  {text: 'This', start: 0, end: 0.3}, {text: 'is', start: 0.3, end: 0.5},
  {text: 'the', start: 0.5, end: 0.7}, {text: 'craziest', start: 0.7, end: 1.1},
];
const look = (over = {}) => resolveLook({root, theme: 'modern', storyboard: {captions: 'heavy'}, width: 1080, height: 1920, ...over});

test('assColour flips #RRGGBB into &HAABBGGRR', () => {
  assert.equal(assColour('#FFE600'), '&H0000E6FF');
  assert.equal(assColour('#FFFFFF'), '&H00FFFFFF');
  assert.equal(assColour('rgba(0,0,0,.45)'), '&H8C000000');   // 55% opaque -> alpha byte 140
});

test('a theme style is read as data: font, grouping, colour, position', () => {
  const style = readThemeStyle(root, 'modern', 'heavy');
  assert.equal(style.font, 'Montserrat');
  assert.deepEqual(style.group, {maxWords: 3, maxChars: 12});
  assert.equal(style.color, '#f5f5f2');
  assert.equal(style.uppercase, true);
  assert.equal(style.bottomPct, 16.3);
});

test('highlight mode: one event per word, the spoken word in the highlight colour', () => {
  const ass = buildAss(words, look());
  const events = ass.split('\n').filter(line => line.startsWith('Dialogue:'));
  assert.equal(events.length, 4);
  assert.ok(events[0].includes('{\\c&H0000E6FF}THIS{\\r}'));
  assert.ok(events[3].includes('{\\c&H0000E6FF}CRAZIEST{\\r}'));
});

test('no highlight: one event per phrase, plain', () => {
  const ass = buildAss(words, look({storyboard: {captions: 'heavy', simpleCaptions: {highlight: false}}}));
  const events = ass.split('\n').filter(line => line.startsWith('Dialogue:'));
  assert.equal(events.length, 2);   // heavy groups 3 words, then 1
  assert.ok(!ass.includes('\\c&H'));
});

test('position top uses alignment 8, bottom uses alignment 2', () => {
  const top = buildAss(words, look({storyboard: {captions: 'heavy', simpleCaptions: {position: 'top'}}}));
  const bottom = buildAss(words, look());
  assert.ok(top.split('\n').find(line => line.startsWith('Style:')).split(',').at(-4) === '8' || top.includes(',8,60,60,230,1'));
  assert.ok(bottom.includes(',2,60,60,'));
});

test('mergeWindows merges overlapping and touching windows, drops empty ones', () => {
  assert.deepEqual(mergeWindows([[4, 6], [0, 2], [2, 3], [9, 9], [5, 8]]), [[0, 3], [4, 8]]);
  assert.deepEqual(mergeWindows([]), []);
});

test('captionWindows covers a phrase until the next phrase starts, and inWindows reads them', () => {
  const wins = captionWindows(words, {maxWords: 3, maxChars: 12});
  assert.equal(wins[0][0], 0);                       // first phrase starts with the first word
  assert.ok(inWindows(wins, 0.4));                   // mid-phrase: a caption is on screen
  assert.ok(!inWindows(wins, 60));                   // long after the last word: nothing drawn
});

test('authored data cannot break the file: a comma in a font name, a word instead of a size', () => {
  const look = resolveLook({root, theme: 'modern', storyboard: {captions: 'heavy', simpleCaptions: {size: 'big'}}, width: 1080, height: 1920});
  assert.ok(Number.isFinite(look.sizeCqw));                       // fell back to the style's own size
  const ass = buildAss(words, {...look, font: 'Bad,Font\nInjected: 1'});
  const styleLine = ass.split('\n').find(line => line.startsWith('Style:'));
  assert.equal(styleLine.split(',').length, 23);                  // still exactly the format's field count
  assert.ok(!ass.split('\n').some(line => line.startsWith('Injected')));
});

test('a partial render shifts times by the offset and drops later phrases', () => {
  const ass = buildAss(words, look(), {offset: 0.5, until: 0.1});
  const events = ass.split('\n').filter(line => line.startsWith('Dialogue:'));
  assert.ok(events.length > 0);
  assert.ok(events.every(line => !line.includes('CRAZIEST')));   // starts at 0.7, past the 0.5 + 0.1 window
  assert.ok(events[0].startsWith('Dialogue: 0,0:00:00.00,'));   // first word (0.3) shifted to 0, clamped
});
