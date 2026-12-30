// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {
  designedBadgePosition,
  isRoundBadge,
  placeBadge,
  RoundBadgeFrame,
  withBadgeAt,
} from '../layout/badge-placement';
import {FrameConfig} from '../models/frame.model';

const frame: RoundBadgeFrame = {
  ring: {fill: {type: 'solid', color: '#0b3d6e'}, width: 0.17},
  texts: [],
  photoClip: 'inner',
  photoBackground: '#ffffff',
  badge: {shape: 'bubble', color: '#0b3d6e', textColor: '#fff', lines: [], angle: 135},
};
const inside = {restrictInsideFrame: true, restrictOnText: false};
const free = {restrictInsideFrame: false, restrictOnText: false};
const distance = (p: {x: number; y: number}): number => Math.hypot(p.x - 0.5, p.y - 0.5);

describe('badge placement', () => {
  it('knows a round badge and moves only that one', () => {
    expect(isRoundBadge(frame)).toBe(true);
    const diagonal: FrameConfig = {
      ...frame,
      badge: {shape: 'diagonal', color: '#000', textColor: '#fff', title: 'x', lines: []},
    };
    expect(isRoundBadge(diagonal)).toBe(false);
    expect(withBadgeAt(diagonal, {x: 0.1, y: 0.1})).toBe(diagonal);
  });

  it('keeps a place that fits as it is', () => {
    expect(placeBadge(frame, {x: 0.5, y: 0.5}, inside)).toEqual({x: 0.5, y: 0.5});
  });

  it('keeps the badge inside the frame, on the ring edge', () => {
    const edge = distance(designedBadgePosition(frame));
    const placed = placeBadge(frame, {x: 1.2, y: 0.5}, inside);
    expect(distance(placed)).toBeCloseTo(edge, 3);
  });

  it('lets the app allow the badge outside the frame, with the center on the image', () => {
    expect(placeBadge(frame, {x: 1.2, y: 0.5}, free)).toEqual({x: 1, y: 0.5});
  });

  it('snaps a dragged badge close to the edge onto it', () => {
    const edge = distance(designedBadgePosition(frame));
    const near = {x: 0.5 + edge - 0.01, y: 0.5};
    expect(distance(placeBadge(frame, near, free, {snap: true}))).toBeCloseTo(edge, 3);
    expect(distance(placeBadge(frame, near, free))).toBeCloseTo(edge - 0.01, 3);
  });
});
