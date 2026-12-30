// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {contrastRatio} from '../layout/contrast';

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for the same color', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contrastRatio('#0b3d6e', '#0b3d6e')).toBe(1);
  });

  it('gives no warning (21) for a color it cannot read', () => {
    expect(contrastRatio('red', '#ffffff')).toBe(21);
  });
});
