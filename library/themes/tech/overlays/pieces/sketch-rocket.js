import * as base from './sketch.js';

// The rocket drawing from sketch.js with its own title and caption; drawn stroke by stroke in one glass card.
export const meta = base.meta;
export const defaults = {...base.defaults, drawing: 'rocket', word: 'LIFT OFF', kicker: 'FROM ZERO TO LAUNCH', caption: 'READY WHEN YOU ARE'};
export const mount = (el, props = defaults) => base.mount(el, {...defaults, ...props});
