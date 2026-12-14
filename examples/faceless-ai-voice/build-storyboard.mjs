// Escribe storyboard.json de faceless-ai-voice. Edita este archivo, no el JSON: `node projects/faceless-ai-voice/build-storyboard.mjs`.
// Ejemplo sin presentador ni rostro: un video de ~30 s, 6 escenas con el tema "minimal" (fondo oscuro y claro) y voz local Kokoro (ef_dora).
// El guion está en script.md. Cada gesto cae sobre una palabra dicha: w(escena, palabra) lee voice/voice.json (segundos desde el inicio de la escena).
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const voiceFile = join(dir, 'voice/voice.json');
const voice = existsSync(voiceFile) ? JSON.parse(readFileSync(voiceFile, 'utf8')) : null;
const LEAD = 0;      // "lead": 0, el corte cae sobre la primera palabra (pipeline/timeline.js)
const bare = s => s.replace(/[^\p{L}\p{N}'+-]/gu, '').toLowerCase();
const lines = {};
function w(shot, word, {nth = 1, dt = 0} = {}) {
  const spoken = voice?.shots?.[shot];
  const tokens = spoken && spoken.text === lines[shot] ? spoken.words : null;
  const list = tokens ?? lines[shot].split(/\s+/).map((text, i) => ({text, start: i * .3}));
  let seen = 0;
  for (const tok of list) if (bare(tok.text) === bare(word) && ++seen === nth) return +(LEAD + tok.start + dt).toFixed(3);
  throw Error(`${shot}: no word "${word}" (#${nth}) in "${lines[shot]}"`);
}

const hold = {director: .8};
const shots = [];
const KICK = {3: .9, 2: .55, 1: .3}, HIT = {3: ['thump', -15], 2: ['pop_hi', -20]};
const sfx = (name, at, gain = -16) => ({name, at: +at.toFixed(3), gain});
function thin(list, gap) { const out = []; for (const x of list) if (!out.some(y => Math.abs(y.at - x.at) < gap)) out.push(x); return out.sort((a, b) => a.at - b.at); }

const DARK = 'charcoal', LIGHT = 'claude';
/** Una escena del tema minimal en el modo `mode`. */
const S = (piece, props = {}, mode = DARK) => ({background: {piece: `scenes/${piece}`, props: {...props, mode}}});
const T = (name, seconds = .25) => ({name, seconds});

function shot(id, narration, {emphasis = {}, transition, tone, fx = () => []}, make) {
  lines[id] = narration;
  const candidates = make().map((c, i) => ({...c, status: i === 0 ? 'usable' : 'rejected'}));
  // la escena dura hasta que termina su última palabra (más un margen), para que el subtítulo no cambie a media palabra
  const spoken = voice?.shots?.[id], lastEnd = spoken?.words?.at(-1)?.end ?? 0;
  const duration = spoken?.text === narration ? +(Math.max(spoken.duration, lastEnd + LEAD + .04) + (hold[id] ?? 0)).toFixed(3) : undefined;
  const stressed = Object.entries(emphasis).flatMap(([word, level]) => { try { return [{at: w(id, word), level}]; } catch { return []; } });
  const kicks = thin(stressed.sort((a, b) => b.level - a.level).map(x => ({at: x.at, amp: KICK[x.level]})), .35);
  const sounds = thin([...fx(), ...stressed.filter(x => HIT[x.level]).map(x => sfx(HIT[x.level][0], x.at, HIT[x.level][1])),
    ...(shots.length ? [sfx('whoosh_fast', -.12, -16)] : [])], .25);
  shots.push({id, narration, ...(duration ? {duration} : {}), emphasis, tone: tone ?? DARK, ...(shots.length && transition ? {transition} : {}),
    camera: {push: .05, kicks}, sounds, candidates});
}
const CUT = undefined, PUNCH = T('punch_zoom', .2);

shot('hook', 'Editar un video con inteligencia artificial es más fácil de lo que parece.', {emphasis: {editar: 1, inteligencia: 2, fácil: 3},
  fx: () => [sfx('whoosh_fast', 0, -14), sfx('sparkle', w('hook', 'inteligencia'), -18)]}, () => [
  S('glow-icon', {icon: 'icon:star', tile: ['#5b84b1', '#3d6a9e'], glow: 'rgba(91,132,177,.7)', label: 'Tu video', sub: 'editado con IA', popAt: 0}),
]);
shot('timeline', 'No necesitas aprender líneas de tiempo, capas ni atajos.', {emphasis: {líneas: 1, capas: 2, atajos: 3}, transition: PUNCH,
  fx: () => [sfx('impact', w('timeline', 'atajos'), -15), sfx('thump', w('timeline', 'atajos', {dt: .1}), -16)]}, () => [
  S('timeline-kill', {title: 'Línea de tiempo', tracks: ['Video', 'Subtítulos', 'Música', 'Sonido'], killAt: w('timeline', 'atajos', {dt: -.1}), popAt: 0}),
]);
shot('idea', 'Primero, cuéntale tu idea: un tema, un guion o una grabación tuya.', {emphasis: {primero: 1, idea: 3, tema: 1, guion: 1, grabación: 1}, tone: 'light', transition: PUNCH,
  fx: () => ['tema', 'guion', 'grabación'].map(x => sfx('pop', w('idea', x), -15))}, () => [
  S('tile-pool', {title: 'Dale una idea', sub: 'cualquiera de estas', cols: 3, popAt: 0, tiles: [
    {icon: 'icon:star', label: 'Un tema', at: w('idea', 'tema')}, {icon: 'icon:doc', label: 'Un guion', at: w('idea', 'guion')}, {icon: 'icon:user', label: 'Una grabación', at: w('idea', 'grabación')}]}, LIGHT),
]);
shot('plan', 'Después, la IA arma el plan, escena por escena, con subtítulos y música.', {emphasis: {plan: 3, escena: 2, subtítulos: 1, música: 1}, transition: PUNCH,
  fx: () => [sfx('key_run', w('plan', 'arma'), -20), ...['escena', 'subtítulos', 'música'].map(x => sfx('swish', w('plan', x), -18))]}, () => [
  S('scene-deck', {cards: [{label: 'Gancho', at: w('plan', 'plan')}, {label: 'Idea', at: w('plan', 'escena')}, {label: 'Paso a paso', at: w('plan', 'subtítulos')}, {label: 'Cierre', at: w('plan', 'música')}], popAt: 0}, LIGHT),
]);
shot('review', 'Tú lo revisas, tocas la escena que no te guste, y se corrige en segundos.', {emphasis: {revisas: 1, tocas: 2, segundos: 3}, tone: 'light', transition: PUNCH,
  fx: () => [sfx('click', w('review', 'tocas'), -14), sfx('ding', w('review', 'segundos'), -14)]}, () => [
  S('timeline-fix', {title: 'Tu video', scenes: ['Gancho', 'Idea', 'Paso 1', 'Paso 2', 'Cierre'], index: 1, change: 'Cambiar', markAt: w('review', 'tocas'), fixAt: w('review', 'corrige'), fixFor: .6, doneAt: w('review', 'segundos'), seconds: '3 s', popAt: 0}, LIGHT),
]);
shot('director', 'Tú diriges, la IA edita. Pruébalo con tu próximo video.', {emphasis: {diriges: 3, edita: 2, próximo: 1}, transition: PUNCH,
  fx: () => [sfx('punch', w('director', 'diriges'), -14), sfx('ding', w('director', 'edita'), -16)]}, () => [
  S('clapper', {role: 'DIRECTOR', name: 'TÚ', scene: 'ESCENA 1', snapAt: w('director', 'diriges'), popAt: 0}),
]);

const storyboard = {
  title: 'Cómo editar un video con IA sin saber editar',
  theme: 'minimal',
  format: {width: 1080, height: 1920, fps: 30},
  // subtítulos: una línea arriba, palabras clave en negrita sobre resaltado azul (énfasis 1/2/3)
  captions: 'top-line',
  captionPlacement: 'fixed',
  lead: 0,
  // voz local gratuita Kokoro, la voz por defecto en español (ef_dora)
  voice: {provider: 'kokoro', language: 'es', voice: 'ef_dora', speed: 1},
  // sin música incluida: agrega la tuya en library/_shared/music y nómbrala aquí (music: {name, start})
  sections: [
    {id: 'gancho', title: 'Gancho', shots: ['hook', 'timeline'], job: 'hook'},
    {id: 'pasos', title: 'Los pasos', shots: ['idea', 'plan', 'review'], job: 'demo'},
    {id: 'cierre', title: 'Cierre', shots: ['director'], job: 'ask'},
  ],
  shots,
};
writeFileSync(join(dir, 'storyboard.json'), JSON.stringify(storyboard, null, 1) + '\n');
console.log(`storyboard.json: ${shots.length} escenas${voice ? ' (con los tiempos de voice/voice.json)' : ' (tiempos estimados)'}`);
