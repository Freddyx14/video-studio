import * as base from './sketch.js';

// The chat drawing from sketch.js with its own title and caption; drawn stroke by stroke in one glass card.
export const meta = base.meta;
export const defaults = {...base.defaults, drawing: 'chat', word: 'SAY IT', kicker: 'THE MESSAGE', caption: 'SHORT, CLEAR, YOURS'};
export const mount = (el, props = defaults) => base.mount(el, {...defaults, ...props});
