// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {fetchHttpClient} from './fetch-http-client';
import {stubGlobal, unstubAllGlobals} from './globals';
import {DEFAULT_FACE_FRAME_OPTIONS, mergeFaceFrameOptions} from '../config/face-frame-options';
import {loadStencilManifest as load, parseStencilManifest, resolveManifestUrl} from '../config/stencil-manifest';

const loadStencilManifest = (url: string) => load(fetchHttpClient(), url);

const MANIFEST_URL = 'assets/face-frame/stencils/stencils.json';
const abs = (path: string) => new URL(path, document.baseURI).href;
const entry = {
  id: 'img-star-ring',
  file: 'star-ring.png',
  label: 'Star ring',
  category: 'Artwork',
};

const stencilsOf = (data: unknown, url: string) => parseStencilManifest(data, url).stencils;

describe('parseStencilManifest', () => {
  it('makes an image stencil without texts from an entry', () => {
    const [s] = stencilsOf({version: 1, stencils: [entry]}, MANIFEST_URL);
    expect(s.id).toBe('img-star-ring');
    expect(s.label).toBe('Star ring');
    expect(s.category).toBe('Artwork');
    expect(s.config.image).toBe(abs('assets/face-frame/stencils/star-ring.png'));
    expect(s.config.texts).toEqual([]);
    expect(s.config.ring).toBeNull();
    expect(s.config.photoClip).toBe('outer');
  });

  it('accepts one subfolder', () => {
    const [s] = stencilsOf({stencils: [{...entry, file: 'celebration/star-ring.png'}]}, MANIFEST_URL);
    expect(s.config.image).toBe(abs('assets/face-frame/stencils/celebration/star-ring.png'));
  });

  it('ignores a query or hash with slashes in the manifest URL', () => {
    const [s] = stencilsOf({stencils: [entry]}, `${MANIFEST_URL}?v=a/b#x/y`);
    expect(s.config.image).toBe(abs('assets/face-frame/stencils/star-ring.png'));
  });

  it('resolves against the base URI, not the current route', () => {
    expect(resolveManifestUrl(MANIFEST_URL).href).toBe(abs(MANIFEST_URL));
  });

  it('drops unsafe and broken entries, SVG and WebP included', () => {
    const files = [
      '../secret.png',
      '/etc/x.png',
      '//evil.example.org/x.png',
      'https://evil.example.org/x.png',
      'a/b/c.png',
      'x.svg',
      'x.webp',
      'x.gif',
      'x.png?y',
      '.hidden.png',
    ];
    const list = stencilsOf(
      {
        stencils: [
          ...files.map(file => ({...entry, file})),
          {...entry, id: 1},
          {...entry, label: undefined},
          'star-ring.png',
          null,
        ],
      },
      MANIFEST_URL,
    );
    expect(list).toEqual([]);
  });

  it('returns nothing for invalid data', () => {
    expect(parseStencilManifest(null, MANIFEST_URL)).toEqual({stencils: [], stickers: []});
    expect(stencilsOf([entry], MANIFEST_URL)).toEqual([]);
    expect(stencilsOf({stencils: 'x'}, MANIFEST_URL)).toEqual([]);
  });

  it('keeps at most 200 entries', () => {
    const stencils = Array.from({length: 250}, (_, i) => ({...entry, id: `img-${i}`}));
    expect(stencilsOf({stencils}, MANIFEST_URL).length).toBe(200);
  });

  it('is still validated by the options (ids, duplicates)', () => {
    const parsed = stencilsOf(
      {stencils: [entry, {...entry}, {...entry, id: 'bad id!'}]},
      MANIFEST_URL,
    );
    expect(parsed.length).toBe(3);
    const opts = mergeFaceFrameOptions(DEFAULT_FACE_FRAME_OPTIONS, {stencils: parsed});
    expect(opts.stencils.map(s => s.id)).toEqual(['img-star-ring']);
  });
});

describe('loadStencilManifest', () => {
  let n = 0;
  // the cache is per URL, so every test uses its own
  const nextUrl = () => `assets/face-frame/stencils-${n++}/stencils.json`;
  const ok = (body: unknown) =>
    ({
      ok: true,
      status: 200,
      headers: new Headers(),
      text: () => Promise.resolve(JSON.stringify(body)),
    }) as unknown as Response;

  afterEach(() => unstubAllGlobals());

  it('loads same-origin JSON and caches it', async () => {
    const fetchMock = jasmine.createSpy().and.resolveTo(ok({stencils: [entry]}));
    stubGlobal('fetch', fetchMock);
    const url = nextUrl();
    const first = await loadStencilManifest(url);
    const second = await loadStencilManifest(url);
    expect(first.stencils.map(s => s.id)).toEqual(['img-star-ring']);
    expect(second).toBe(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    // the URL as the app gave it (an interceptor may complete it)
    expect(fetchMock.calls.argsFor(0)[0]).toBe(url);
  });

  it('rejects other origins and non-JSON paths without fetching', async () => {
    const fetchMock = jasmine.createSpy();
    stubGlobal('fetch', fetchMock);
    await expectAsync(loadStencilManifest('https://evil.example.org/stencils.json')).toBeRejectedWithError();
    await expectAsync(loadStencilManifest('//evil.example.org/stencils.json')).toBeRejectedWithError();
    await expectAsync(loadStencilManifest('assets/stencils.txt')).toBeRejectedWithError();
    await expectAsync(loadStencilManifest('data:application/json,{}')).toBeRejectedWithError();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects on an HTTP error and tries again on the next call', async () => {
    let calls = 0;
    const fetchMock = jasmine.createSpy().and.callFake(() =>
      Promise.resolve(calls++ === 0 ? ({ok: false, status: 404} as Response) : ok({stencils: [entry]})),
    );
    stubGlobal('fetch', fetchMock);
    const url = nextUrl();
    await expectAsync(loadStencilManifest(url)).toBeRejectedWithError(/HTTP 404/);
    expect((await loadStencilManifest(url)).stencils.length).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('stickers in the manifest', () => {
  const sticker = {id: 'heart', file: 'stickers/heart.png', label: ' Heart '};

  it('makes image stickers from the stickers list, next to the stencils', () => {
    const manifest = parseStencilManifest({stencils: [entry], stickers: [sticker]}, MANIFEST_URL);
    expect(manifest.stencils.length).toBe(1);
    expect(manifest.stickers).toEqual([
      {id: 'heart', label: 'Heart', url: abs('assets/face-frame/stencils/stickers/heart.png')},
    ]);
  });

  it('takes the kind from the list, not from the folder', () => {
    const manifest = parseStencilManifest(
      {
        stencils: [entry, {...entry, id: 'img-other', file: 'stickers/other.png'}],
        stickers: [sticker, {...sticker, id: 'flat', file: 'flat.png'}],
      },
      MANIFEST_URL,
    );
    expect(manifest.stencils.map(s => s.id)).toEqual(['img-star-ring', 'img-other']);
    expect(manifest.stickers.map(s => s.id)).toEqual(['heart', 'flat']);
  });

  it('reads the database format: stencils and stickers in one image folder', () => {
    const api = '/api/face-frame/stencils/stencils.json';
    const manifest = parseStencilManifest(
      {
        version: 1,
        stencils: [{id: '12', file: 'image/12.png', label: 'Laurel', category: 'Awards'}],
        stickers: [{id: '13', file: 'image/13.png', label: 'Heart'}],
      },
      api,
    );
    expect(manifest.stencils.map(s => [s.id, s.config.image])).toEqual([['12', abs('api/face-frame/stencils/image/12.png')]]);
    expect(manifest.stickers).toEqual([{id: '13', label: 'Heart', url: abs('api/face-frame/stencils/image/13.png')}]);
  });

  it('drops unsafe, unlabelled and repeated stickers', () => {
    const stickers = parseStencilManifest(
      {
        stickers: [
          sticker,
          {...sticker, file: 'stickers/other.png'}, // same id
          {...sticker, id: '../x', file: 'stickers/x.png'},
          {...sticker, id: 'x'.repeat(65), file: 'stickers/y.png'},
          {...sticker, id: 'svg', file: 'stickers/a.svg'},
          {...sticker, id: 'deep', file: 'stickers/a/b.png'},
          {...sticker, id: 'blank', file: 'stickers/blank.png', label: '  '},
          {...sticker, id: 'number', file: 'stickers/n.png', label: 5},
          'heart',
        ],
      },
      MANIFEST_URL,
    ).stickers;
    expect(stickers.map(s => s.id)).toEqual(['heart']);
    expect(parseStencilManifest({stickers: 'x'}, MANIFEST_URL).stickers).toEqual([]);
  });

  it('takes at most 100 stickers', () => {
    const stickers = Array.from({length: 120}, (_, i) => ({
      ...sticker,
      id: `s${i}`,
      file: `stickers/s${i}.png`,
    }));
    expect(parseStencilManifest({stickers}, MANIFEST_URL).stickers.length).toBe(100);
  });
});

describe('stencilManifest option', () => {
  it('defaults to null and only accepts a string', () => {
    expect(DEFAULT_FACE_FRAME_OPTIONS.stencilManifest).toBeNull();
    const merge = (value: unknown) =>
      mergeFaceFrameOptions(DEFAULT_FACE_FRAME_OPTIONS, {
        stencilManifest: value as string,
      }).stencilManifest;
    expect(merge('assets/s/stencils.json')).toBe('assets/s/stencils.json');
    expect(merge(42)).toBeNull();
    expect(merge({toString: () => 'x.json'})).toBeNull();
    // undefined keeps the value of the earlier level
    expect(
      mergeFaceFrameOptions(
        DEFAULT_FACE_FRAME_OPTIONS,
        {stencilManifest: 'a.json'},
        {stencilManifest: undefined},
      ).stencilManifest,
    ).toBe('a.json');
  });
});
