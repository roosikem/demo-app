// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {clamp, normalizeDegrees, round, signedDegrees} from '../models/numbers';

describe('numbers', () => {
  it('clamps and falls back for values that are not finite', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(Number.NaN, 1, 3)).toBe(1);
    expect(clamp(Number.POSITIVE_INFINITY, 1, 3, 2)).toBe(2);
  });

  it('rounds to a number of decimals', () => {
    expect(round(1.25, 1)).toBe(1.3);
    expect(round(0.1 + 0.2, 2)).toBe(0.3);
  });

  it('normalises angles to 0 .. 360 without float noise', () => {
    expect(normalizeDegrees(60.1)).toBe(60.1);
    expect(normalizeDegrees(-10)).toBe(350);
    expect(normalizeDegrees(720)).toBe(0);
    expect(normalizeDegrees(-1e-15)).toBe(0);
    expect(Object.is(normalizeDegrees(-0), 0)).toBe(true);
  });

  it('gives signed angles in -180 .. 180', () => {
    expect(signedDegrees(190)).toBe(-170);
    expect(signedDegrees(180)).toBe(180);
    expect(signedDegrees(-180)).toBe(180);
    expect(signedDegrees(-90)).toBe(-90);
  });
});
