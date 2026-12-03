import * as base from './sketch.js';

// The magnifier drawing from sketch.js with its own title and caption; drawn stroke by stroke in one glass card.
export const meta = base.meta;
export const defaults = {...base.defaults, drawing: 'magnifier', word: 'LOOK CLOSER', kicker: 'CHECK EVERY CLAIM', caption: 'NOTHING SLIPS PAST'};
export const mount = (el, props = defaults) => base.mount(el, {...defaults, ...props});
