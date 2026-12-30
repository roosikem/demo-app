// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {PhotoLoader} from '../editor/photo-loader';

describe('PhotoLoader', () => {
  const loader = new PhotoLoader();

  it('refuses files that are not PNG, JPEG or WebP, or are too large', async () => {
    await expectAsync(loader.load(new Blob(['x'], {type: 'image/svg+xml'}), [])).toBeRejectedWithError(/PNG/);
    const huge = {type: 'image/png', size: 21 * 1024 * 1024} as Blob;
    await expectAsync(loader.load(huge, [])).toBeRejectedWithError(/20 MB/);
  });

  it('refuses photo URLs on other sites unless the host is allowed', async () => {
    await expectAsync(loader.load('https://evil.example.org/me.png', [])).toBeRejectedWithError(/allowed/);
    await expectAsync(loader.load('http://cdn.example.com/me.png', ['cdn.example.com'])).toBeRejectedWithError(/allowed/);
  });

  it('returns null without a source', async () => {
    await expectAsync(loader.load(null, [])).toBeResolvedTo(null);
  });
});
