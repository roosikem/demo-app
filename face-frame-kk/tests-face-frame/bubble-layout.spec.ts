// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {bubblePlacement, solidRingColor} from '../layout/bubble-layout';
import {frameGeometry} from '../layout/frame-geometry';
import {BubbleBadge, FrameConfig} from '../models/frame.model';

const config: FrameConfig = {
  ring: {fill: {type: 'solid', color: '#0B3D6E'}, width: 0.17},
  texts: [],
  photoClip: 'inner',
  photoBackground: '#ffffff',
};
const badge: BubbleBadge = {
  shape: 'bubble',
  color: '#0b3d6e',
  textColor: '#fff',
  lines: [],
  angle: 90,
};
const g = frameGeometry(1000, config);

describe('bubblePlacement', () => {
  it('joins a badge in the ring color to the ring, touching the outer edge', () => {
    const p = bubblePlacement(g, badge, solidRingColor(config.ring));
    expect(p.style).toBe('joined');
    expect(p.gapWidth).toBe(0);
    expect(p.x + p.r).toBeCloseTo(g.center + g.outer);
    expect(p.y).toBeCloseTo(g.center);
  });

  it('floats a badge in another color, with a gap', () => {
    const p = bubblePlacement(g, {...badge, color: '#d92d20'}, solidRingColor(config.ring));
    expect(p.style).toBe('floating');
    expect(p.gapWidth).toBeGreaterThan(0);
  });

  it('draws a moved badge where it was put, floating when it left the edge', () => {
    const p = bubblePlacement(g, {...badge, at: {x: 0.5, y: 0.5}}, '#0b3d6e');
    expect([p.x, p.y]).toEqual([500, 500]);
    expect(p.style).toBe('floating');
  });

  it('scales with the badge size', () => {
    const normal = bubblePlacement(g, badge, null).r;
    expect(bubblePlacement(g, {...badge, scale: 1.3}, null).r).toBeCloseTo(normal * 1.3);
  });
});
