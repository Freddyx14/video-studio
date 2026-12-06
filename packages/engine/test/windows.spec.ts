import { describe, expect, it } from 'vitest';
import { windowsAt } from '../vendor/timeline.js';

// A face track with the face steady in the lower middle of the clip: [t, x, y, w, h, flag].
const track = [[0, 0.33, 0.39, 0.43, 0.45, 0], [4, 0.33, 0.39, 0.43, 0.45, 0]];
const footage = { file: 'footage.mp4', duration: 4 };
const fullFrame = { x: 0, y: 0, width: 1080, height: 1920, radius: 0, backdrop: '#1c1c1e', face: [0.5, 0.333], focus: 1 };

describe('windowsAt (what the combiner draws for the clip)', () => {
  it('leaves a plain full-frame window to the clip itself', () => {
    expect(windowsAt({ footage, layouts: [{ at: 0, ...fullFrame, ramp: 0 }] }, track, 1)).toBeNull();
  });

  it('draws a full-frame window zoomed by its layout, with no storyboard zoom running', () => {
    const windows = windowsAt({ footage, layouts: [{ at: 0, ...fullFrame, zoom: 1.45, ramp: 0 }] }, track, 1);
    expect(windows).not.toBeNull();
    const [a, , , , , f] = windows!.panes[0]!.m;
    expect(a).toBeCloseTo(1.45, 2);
    // pinned to the bottom of the clip: its last row lands on the frame's last row, so its top rows are cropped off
    expect(f).toBeCloseTo(1920 - 1920 * 1.45, 0);
  });

  it('draws a full-frame window while a storyboard zoom runs', () => {
    const storyboard = { footage, layouts: [{ at: 0, ...fullFrame, ramp: 0 }], zooms: [{ start: 0.5, end: 2, scale: 1.2, rampIn: 0, rampOut: 0 }] };
    expect(windowsAt(storyboard, track, 1)).not.toBeNull();
    expect(windowsAt(storyboard, track, 3)).toBeNull();
  });
});
