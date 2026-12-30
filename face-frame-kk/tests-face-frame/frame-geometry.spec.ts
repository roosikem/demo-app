// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
/* eslint-disable @typescript-eslint/dot-notation --
   the tests read protected members as obj['name'], which keeps their types;
   dot notation does not compile for protected members */
import {frameGeometry, konvaRotation} from '../layout/frame-geometry';
import {FrameConfig} from '../models/frame.model';

const ring = (width: number, photoClip: FrameConfig['photoClip'] = 'inner'): FrameConfig => ({
  ring: {fill: {type: 'solid', color: '#000000'}, width},
  texts: [],
  photoClip,
  photoBackground: '#ffffff',
});

describe('frameGeometry', () => {
  it('keeps the edge inside the square and the ring width as a fraction of the radius', () => {
    const g = frameGeometry(1000, ring(0.2));
    expect(g.center).toBe(500);
    expect(g.outer).toBeCloseTo(492.5);
    expect(g.inner).toBeCloseTo(394);
    expect(g.photo).toBe(g.inner);
  });

  it('clips the photo to the outer edge for image stencils and frames without a ring', () => {
    expect(frameGeometry(100, ring(0.2, 'outer')).photo).toBeCloseTo(49.25);
    expect(frameGeometry(100, {...ring(0.2), ring: null}).inner).toBeCloseTo(49.25);
  });

  it("turns frame angles (0 = top) into Konva rotations (0 = 3 o'clock)", () => {
    expect(konvaRotation(0)).toBe(-90);
    expect(konvaRotation(90)).toBe(0);
  });
});
