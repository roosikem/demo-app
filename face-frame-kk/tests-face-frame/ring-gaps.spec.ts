// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {angleInRange, constrainAngle, gapAround, storedAngle} from '../layout/ring-gaps';

describe('ring gaps', () => {
  it('is the whole ring without blocked parts, and nothing when one part covers it', () => {
    expect(gapAround([], 90)).toEqual({min: 0, max: 360});
    expect(gapAround([{min: 0, max: 360}], 90)).toBeNull();
  });

  it('is the gap around the angle, across the top in one piece', () => {
    expect(gapAround([{min: 150, max: 210}], 10)).toEqual({min: -150, max: 150});
    expect(
      gapAround(
        [
          {min: -20, max: 20},
          {min: 160, max: 200},
        ],
        90,
      ),
    ).toEqual({min: 20, max: 160});
  });

  it('starts from the nearest free end for a blocked angle, and skips ends with no room', () => {
    expect(gapAround([{min: 80, max: 120}], 85)).toEqual({min: 120 - 360, max: 80});
    // 100 is the shared border of two touching parts: no room there, the next free end is 140
    const touching = [
      {min: 60, max: 100},
      {min: 100, max: 140},
    ];
    expect(gapAround(touching, 99)).toEqual({min: 140 - 360, max: 60});
  });

  it('keeps angles inside and moves others to the nearer end', () => {
    const range = {min: 60, max: 150};
    expect(constrainAngle(range, 100)).toBe(100);
    expect(constrainAngle(range, 170)).toBe(150);
    expect(constrainAngle(range, 290)).toBe(60);
    expect(constrainAngle({min: -40, max: 60}, -10)).toBe(350);
    expect(angleInRange({min: -40, max: 60}, 350)).toBe(-10);
    expect(angleInRange({min: -139.3, max: 139.3}, 10)).toBe(10);
  });

  it('stores one decimal, rounded towards the inside of the range', () => {
    const range = {min: 60.04, max: 150.06};
    expect(storedAngle(range, 60.04)).toBe(60.1);
    expect(storedAngle(range, 150.06)).toBe(150);
    expect(storedAngle(range, 100.04)).toBe(100);
    expect(storedAngle({min: -40, max: 60}, -10.3)).toBe(349.7);
    expect(storedAngle(null, 359.97)).toBe(0);
  });
});
