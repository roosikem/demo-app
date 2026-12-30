// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {hexToHsv, hsvToHex, normalizeHex} from '../color-picker/color-utils';

describe('color-utils', () => {
  it('normalizes hex input', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex('0b3d6e')).toBe('#0b3d6e');
    expect(normalizeHex(' #FFFFFF ')).toBe('#ffffff');
    expect(normalizeHex('#12')).toBeNull();
    expect(normalizeHex('red')).toBeNull();
  });

  it('converts primary colours', () => {
    expect(hexToHsv('#ff0000')).toEqual({h: 0, s: 1, v: 1});
    expect(hexToHsv('#00ff00').h).toBeCloseTo(120);
    expect(hexToHsv('#0000ff').h).toBeCloseTo(240);
    expect(hsvToHex({h: 60, s: 1, v: 1})).toBe('#ffff00');
  });

  it('handles black, white and grey', () => {
    expect(hexToHsv('#000000')).toEqual({h: 0, s: 0, v: 0});
    expect(hexToHsv('#ffffff')).toEqual({h: 0, s: 0, v: 1});
    expect(hsvToHex({h: 200, s: 0, v: 0.5})).toBe('#808080');
  });

  it('round-trips every swatch-like colour', () => {
    for (const hex of [
      '#0b3d6e',
      '#0f9b8e',
      '#4b1d8f',
      '#b3202a',
      '#f28705',
      '#1b1b1b',
      '#ffd447',
    ]) {
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
    }
  });

  it('wraps the hue', () => {
    expect(hsvToHex({h: 360, s: 1, v: 1})).toBe('#ff0000');
    expect(hsvToHex({h: -120, s: 1, v: 1})).toBe('#0000ff');
  });
});
