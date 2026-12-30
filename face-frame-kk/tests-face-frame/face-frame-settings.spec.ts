// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {fetchHttpClient} from './fetch-http-client';
import {stubGlobal, unstubAllGlobals} from './globals';
import {tickAsync} from './jasmine-clock';
import {checkSettings, loadSettings as load} from '../config/face-frame-settings';

const loadSettings = (url: string) => load(fetchHttpClient(), url);

describe('server settings', () => {
  it('takes every valid setting', () => {
    const {settings, problems} = checkSettings({
      features: {stickers: true, textMove: false},
      badgeMovement: {restrictOnText: true},
      stickerEmojis: [],
      export: {size: 512, format: 'image/jpeg'},
      download: {size: 2048, formats: ['image/png'], fileName: 'avatar'},
      zoom: {min: 1, max: 4},
      previewSize: 360,
      minWindowWidth: 800,
      minContrast: 4.5,
      textMaxLength: 24,
      badgeLineMaxLength: 10,
      translateStencilTexts: true,
      settingsFallback: false,
    });
    expect(problems).toEqual([]);
    expect(settings).toEqual(jasmine.objectContaining({
      features: {stickers: true, textMove: false},
      badgeMovement: {restrictOnText: true},
      stickerEmojis: [],
      export: {size: 512, format: 'image/jpeg'},
      download: {size: 2048, formats: ['image/png'], fileName: 'avatar'},
      zoom: {min: 1, max: 4},
      previewSize: 360,
      settingsFallback: false,
    }));
  });

  it('leaves out each wrong setting on its own and says why', () => {
    const {settings, problems} = checkSettings({
      features: {stickers: 'yes', badgeMove: false, flying: true},
      badgeMovement: 'strict',
      stickerEmojis: ['x', 1],
      export: {size: 10, format: 'image/png'},
      download: {formats: [], fileName: '../x'},
      zoom: {min: 3, max: 2},
      previewSize: 360.5,
      minContrast: 30,
      translateStencilTexts: 'true',
      stencils: [],
      labels: {},
    });
    // what was right still applies
    expect(settings).toEqual({
      features: {badgeMove: false},
      export: {format: 'image/png'},
    });
    expect(problems).toEqual([
      'features.stickers: must be true or false',
      'features.flying: unknown setting',
      'badgeMovement: must be an object',
      'stickerEmojis: must be a list of at most 32 different emojis of 1 to 16 characters',
      'export: size must be a whole number from 32 to 4096',
      'download: formats must be a non-empty list of image/png, image/jpeg, each once; ' +
        'fileName must be 1 to 64 of A-Z, a-z, 0-9, _, . and -',
      'zoom: needs min and max, 1 <= min < max <= 10',
      'previewSize: must be a whole number from 160 to 800',
      'minContrast: must be a number from 1 to 21',
      'translateStencilTexts: must be true or false',
      'stencils: unknown setting',
      'labels: unknown setting',
    ]);
  });

  it('takes a sticker list only as the editor would keep it', () => {
    const emojis = (list: unknown) => checkSettings({stickerEmojis: list});
    expect(emojis([]).settings).toEqual({stickerEmojis: []}); // images only
    expect(emojis(['\u{2B50}', ' \u{1F600} ']).problems).toEqual([]);
    for (const wrong of [
      ['', ' '],
      ['\u{2B50}', '\u{2B50}'],
      ['x'.repeat(17)],
      Array(33)
        .fill('a')
        .map((a, i) => a + i),
      'x',
    ]) {
      expect(emojis(wrong).settings).toEqual({});
      expect(emojis(wrong).problems.length).toBe(1);
    }
  });

  it('keeps the window width realistic, formats unique and names own', () => {
    const {settings, problems} = checkSettings({
      minWindowWidth: 4000,
      download: {formats: ['image/png', 'image/png']},
      features: {constructor: true, toString: true},
    });
    expect(settings).toEqual({});
    expect(problems).toEqual([
      'minWindowWidth: must be a whole number from 0 to 1600',
      'download: formats must be a non-empty list of image/png, image/jpeg, each once',
      'features.constructor: unknown setting',
      'features.toString: unknown setting',
    ]);
  });

  it('refuses numbers JSON.parse turns into Infinity or too large values, and copes with deep unknown values', () => {
    // the server passes the settings on as PostgreSQL writes them: 1e2000 arrives in full, nesting is not limited
    const text = `{"previewSize": 1${'0'.repeat(2000)}, "minContrast": 1e400, "minWindowWidth": 99999999999999999999,
      "zoom": {"min": 1, "max": ${'9'.repeat(400)}}, "deepUnknown": ${'['.repeat(3000)}${']'.repeat(3000)}}`;
    const {settings, problems} = checkSettings(JSON.parse(text));
    expect(settings.previewSize).toBeUndefined();
    expect(settings.minContrast).toBeUndefined();
    expect(settings.minWindowWidth).toBeUndefined();
    expect(settings.zoom).toBeUndefined();
    expect(problems.some(p => p.startsWith('previewSize'))).toBe(true);
    expect(problems.some(p => p.startsWith('deepUnknown'))).toBe(true);
  });

  it('takes nothing from a file that is not an object', () => {
    expect(checkSettings([1])).toEqual({
      settings: {},
      problems: ['the file is not a JSON object'],
    });
    expect(checkSettings(null).settings).toEqual({});
  });

  it('loads same-origin JSON only', async () => {
    const fetchMock = jasmine.createSpy().and.resolveTo({
      ok: true,
      headers: new Headers(),
      text: () => Promise.resolve('{"a":1}'),
    });
    stubGlobal('fetch', fetchMock);
    await expectAsync(loadSettings('assets/s-1/face-frame-settings.json')).toBeResolvedTo({a: 1});
    // the URL as the app gave it (an interceptor may complete it)
    expect(fetchMock.calls.argsFor(0)[0]).toBe('assets/s-1/face-frame-settings.json');
    await expectAsync(loadSettings('https://evil.example.org/s.json')).toBeRejectedWithError();
    await expectAsync(loadSettings('assets/s.txt')).toBeRejectedWithError();
    unstubAllGlobals();
  });

  it('refuses a file that is too large', async () => {
    const big = 'x'.repeat(300 * 1024);
    stubGlobal(
      'fetch',
      jasmine.createSpy().and.resolveTo({ok: true, headers: new Headers(), text: () => Promise.resolve(big)}),
    );
    await expectAsync(loadSettings('assets/s-big2/face-frame-settings.json')).toBeRejectedWithError(/larger/);
    unstubAllGlobals();
  });

  it('lists at most 20 problems and cuts unknown keys', () => {
    const data: Record<string, number> = {};
    for (let i = 0; i < 50; i++) {
      data[`unknown-${i}-${'k'.repeat(100)}`] = i;
    }
    const {problems} = checkSettings(data);
    expect(problems.length).toBe(20);
    expect(problems.every(p => p.length < 80)).toBe(true);
  });

  it('asks once per page, also when the file is missing', async () => {
    const fetchMock = jasmine.createSpy().and.resolveTo({ok: false, status: 404});
    stubGlobal('fetch', fetchMock);
    await expectAsync(loadSettings('assets/s-404/face-frame-settings.json')).toBeRejectedWithError(/HTTP 404/);
    await expectAsync(loadSettings('assets/s-404/face-frame-settings.json')).toBeRejectedWithError(/HTTP 404/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    unstubAllGlobals();
  });

  it('gives up after 5 seconds', async () => {
    jasmine.clock().install();
    stubGlobal(
      'fetch',
      jasmine.createSpy().and.callFake(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) =>
            init.signal!.addEventListener('abort', () => reject(new Error('aborted'))),
          ),
      ),
    );
    const pending = loadSettings('assets/s-slow/face-frame-settings.json');
    const check = expectAsync(pending).toBeRejectedWithError(/no answer within 5000 ms/);
    await tickAsync(5000);
    await check;
    jasmine.clock().uninstall();
    unstubAllGlobals();
  });
});
