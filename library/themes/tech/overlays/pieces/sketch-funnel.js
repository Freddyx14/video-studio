import * as base from './sketch.js';

// The funnel drawing from sketch.js with its own title and caption; drawn stroke by stroke in one glass card.
export const meta = base.meta;
export const defaults = {...base.defaults, drawing: 'funnel', word: 'THE FUNNEL', kicker: 'WHERE PEOPLE DROP OFF', caption: 'MANY IN, FEW OUT'};
export const mount = (el, props = defaults) => base.mount(el, {...defaults, ...props});
