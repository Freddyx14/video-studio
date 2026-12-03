import * as base from './sketch.js';

// The stairs drawing from sketch.js with its own title and caption; drawn stroke by stroke in one glass card.
export const meta = base.meta;
export const defaults = {...base.defaults, drawing: 'stairs', word: 'STEP BY STEP', kicker: 'HOW IT COMPOUNDS', caption: 'EACH STEP BUILDS ON THE LAST'};
export const mount = (el, props = defaults) => base.mount(el, {...defaults, ...props});
