import {C, stage} from '../../kit.js';

// The reel's hook background: a merlot field that hard-cuts on and off, laid behind the person ("behind": "person") so the creator
// stays in front of it. A soft pool of light behind the head and a gentle vignette keep it from reading as a flat swatch, while it stays
// dark and calm enough for cream type. No text, rules or folios: the words come from serif-behind-head / grotesk-stack. Props: color, glow (0..1).
export const meta = {duration: 2.8, live: true};
export const defaults = {color: C.ink, glow: .5, glowY: .42};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, id = st.uid('hf');
  const rg = st.defs.append('radialGradient').attr('id', id).attr('cx', .5).attr('cy', p.glowY).attr('r', .78);
  rg.append('stop').attr('offset', 0).attr('stop-color', C.umber).attr('stop-opacity', p.glow);
  rg.append('stop').attr('offset', .55).attr('stop-color', p.color).attr('stop-opacity', 0);
  rg.append('stop').attr('offset', 1).attr('stop-color', C.deep).attr('stop-opacity', .65);
  st.root.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', p.color);
  st.root.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', `url(#${id})`);
  return {seek() {}};
}
