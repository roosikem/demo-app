// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {stencilFileName} from '../config/face-frame-options';

describe('stencilFileName', () => {
  // same rule as scripts/face-frame-stencils.mjs: letters, digits, - and _, starting with a letter or digit
  const safeName = /^[A-Za-z0-9][\w-]*$/;

  it('keeps a plain name', () => {
    expect(stencilFileName('profile-photo')).toBe('profile-photo-stencil.png');
  });

  it('replaces dots and a leading - or _', () => {
    expect(stencilFileName('my.frame')).toBe('my-frame-stencil.png');
    expect(stencilFileName('_.x')).toBe('x-stencil.png');
    expect(stencilFileName('...')).toBe('frame-stencil.png');
  });

  it('keeps the stencil id within 64 characters', () => {
    const name = stencilFileName('a'.repeat(64)).replace(/\.png$/, '');
    expect(safeName.test(name)).toBe(true);
    expect(`img-${name}`.length).toBeLessThanOrEqual(64);
  });
});
