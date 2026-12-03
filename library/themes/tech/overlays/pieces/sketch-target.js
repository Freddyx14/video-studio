import * as base from './sketch.js';

// The target drawing from sketch.js with its own title and caption; drawn stroke by stroke in one glass card.
export const meta = base.meta;
export const defaults = {...base.defaults, drawing: 'target', word: 'THE TARGET', kicker: 'AIM BEFORE YOU SHOOT', caption: 'ONE CLEAR GOAL'};
export const mount = (el, props = defaults) => base.mount(el, {...defaults, ...props});
