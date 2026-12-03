import * as base from './sketch.js';

// The stopwatch drawing from sketch.js: ring, crown and button drawn stroke by stroke in one glass card, then the accent hand sweeps a turn and a check lands.
export const meta = base.meta;
export const defaults = {...base.defaults, drawing: 'stopwatch', word: 'ONE MINUTE', kicker: 'READ IT, THEN USE IT', caption: 'FAST ENOUGH TO ACTUALLY USE', labels: ['ONE PAGE', 'SIXTY SECONDS']};
export const mount = (el, props = defaults) => base.mount(el, {...defaults, ...props});
