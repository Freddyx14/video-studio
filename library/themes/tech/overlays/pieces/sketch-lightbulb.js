import * as base from './sketch.js';

// The lightbulb drawing from sketch.js with its own title and caption; drawn stroke by stroke in one glass card.
export const meta = base.meta;
export const defaults = {...base.defaults, drawing: 'lightbulb', word: 'THE IDEA', kicker: 'IT STARTS HERE', caption: 'ONE IDEA, DRAWN OUT'};
export const mount = (el, props = defaults) => base.mount(el, {...defaults, ...props});
