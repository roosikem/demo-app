// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
/* eslint-disable @typescript-eslint/dot-notation --
   the tests read protected members as obj['name'], which keeps their types;
   dot notation does not compile for protected members */
import {TEST_STENCILS} from './test-stencils';
import {DEFAULT_FACE_FRAME_OPTIONS, mergeFaceFrameOptions} from '../config/face-frame-options';
import {initialFaceFrameState, sanitizeFaceFrameState} from '../config/face-frame-state';

describe('sanitizeFaceFrameState', () => {
  const o = mergeFaceFrameOptions(DEFAULT_FACE_FRAME_OPTIONS, {stencils: TEST_STENCILS});

  it('returns the defaults for missing or broken input', () => {
    expect(sanitizeFaceFrameState(null, o)).toEqual(initialFaceFrameState(o));
    expect(sanitizeFaceFrameState('x' as never, o)).toEqual(initialFaceFrameState(o));
  });

  it('keeps a valid state unchanged', () => {
    const state = {...initialFaceFrameState(o), tab: 'stencils' as const, stencilId: 'winter'};
    expect(sanitizeFaceFrameState(state, o)).toEqual(state);
  });

  it('repairs unknown values, colours, numbers and long texts', () => {
    const bad = {
      tab: 'admin',
      stencilId: 'does-not-exist',
      downloadFormat: 'image/svg+xml',
      photo: {zoom: 99, rotation: 540, offsetX: -7, offsetY: Number.NaN},
      custom: {
        ...o.defaultCustom,
        ringStyle: 'evil',
        ringColor: 'url(https://example.invalid/x)',
        topColor: 'red; background: blue',
        ringWidth: 500,
        badge: '__proto__',
        badgeIcon: 'skull',
        fontFamily: 'Comic Sans',
        topText: 'x'.repeat(200),
      },
    } as never;
    const s = sanitizeFaceFrameState(bad, o);
    expect(s.tab).toBe('custom');
    expect(s.stencilId).toBe('');
    expect(s.downloadFormat).toBe('image/png');
    expect(s.photo).toEqual({zoom: o.zoom.max, rotation: -180, offsetX: -0.5, offsetY: -0.5});
    expect(s.custom.ringStyle).toBe(o.defaultCustom.ringStyle);
    expect(s.custom.ringColor).toBe(o.defaultCustom.ringColor);
    expect(s.custom.topColor).toBe(o.defaultCustom.topColor);
    expect(s.custom.ringWidth).toBe(30);
    expect(s.custom.badge).toBe('none');
    expect(s.custom.badgeIcon).toBe(o.defaultCustom.badgeIcon);
    expect(s.custom.fontFamily).toBe(o.defaultCustom.fontFamily);
    expect(s.custom.topText.length).toBe(o.textMaxLength);
  });
});

describe('badge movement options', () => {
  it('keeps the badge inside the frame and lets it cover texts by default', () => {
    expect(DEFAULT_FACE_FRAME_OPTIONS.badgeMovement).toEqual({
      restrictInsideFrame: true,
      restrictOnText: false,
    });
  });

  it('takes the choice of the app and treats anything but a boolean as the default', () => {
    const o = DEFAULT_FACE_FRAME_OPTIONS;
    expect(
      mergeFaceFrameOptions(o, {
        badgeMovement: {restrictInsideFrame: false, restrictOnText: true},
      }).badgeMovement,
    ).toEqual({restrictInsideFrame: false, restrictOnText: true});
    expect(
      mergeFaceFrameOptions(o, {
        badgeMovement: {restrictInsideFrame: 'no' as never, restrictOnText: 'yes' as never},
      }).badgeMovement,
    ).toEqual({restrictInsideFrame: true, restrictOnText: false});
    expect(
      mergeFaceFrameOptions(o, {badgeMovement: {restrictOnText: true}}).badgeMovement,
    ).toEqual({
      restrictInsideFrame: true,
      restrictOnText: true,
    });
  });
});

describe('mergeFaceFrameOptions limits', () => {
  it('clamps export/download sizes and rejects unsafe file names', () => {
    const o = mergeFaceFrameOptions(DEFAULT_FACE_FRAME_OPTIONS, {
      export: {size: 20000},
      download: {size: 1, fileName: '../../etc/passwd'},
    });
    expect(o.export.size).toBe(4096);
    expect(o.download.size).toBe(32);
    expect(o.download.fileName).toBe('profile-photo');
  });

  it('ignores undefined values instead of overwriting the defaults', () => {
    const o = mergeFaceFrameOptions(DEFAULT_FACE_FRAME_OPTIONS, {
      defaultCustom: undefined,
      export: {size: undefined},
      features: {badge: undefined},
    });
    expect(o.defaultCustom).toEqual(DEFAULT_FACE_FRAME_OPTIONS.defaultCustom);
    expect(o.export.size).toBe(300);
    expect(o.features.badge).toBe(true);
  });

  it('keeps a safe file name and merges colour names', () => {
    const o = mergeFaceFrameOptions(DEFAULT_FACE_FRAME_OPTIONS, {
      download: {fileName: 'my-photo_2'},
      colorNames: {'#123456': 'Brand blue'},
    });
    expect(o.download.fileName).toBe('my-photo_2');
    expect(o.colorNames['#123456']).toBe('Brand blue');
    expect(Object.keys(o.colorNames).length).toBeGreaterThan(1);
  });
});

describe('badge size and stickers in the state', () => {
  const o = DEFAULT_FACE_FRAME_OPTIONS;

  it('gives a saved state without the new fields the defaults', () => {
    const old = {...initialFaceFrameState(o), custom: {...o.defaultCustom}} as Record<
    string,
    unknown
    >;
    delete (old['custom'] as Record<string, unknown>)['badgeSize'];
    delete old['stickers'];
    const state = sanitizeFaceFrameState(old, o);
    expect(state.custom.badgeSize).toBe(100);
    // no stickers: no key, so a state without the feature looks as before
    expect('stickers' in state).toBe(false);
    expect('stickers' in initialFaceFrameState(o)).toBe(false);
  });

  it('keeps the badge size in range', () => {
    const custom = (badgeSize: unknown) =>
      sanitizeFaceFrameState({custom: {...o.defaultCustom, badgeSize} as never}, o).custom
        .badgeSize;
    expect(custom(120)).toBe(120);
    expect(custom(500)).toBe(130);
    expect(custom(10)).toBe(80);
  });

  it('drops stickers with emojis that are not offered', () => {
    const custom = mergeFaceFrameOptions(o, {stickerEmojis: ['A']});
    const stickers = [
      {id: 'a', emoji: 'A', x: 0.5, y: 0.5, size: 0.2, rotation: 0},
      {id: 'b', emoji: 'B', x: 0.5, y: 0.5, size: 0.2, rotation: 0},
    ];
    expect(sanitizeFaceFrameState({stickers}, custom).stickers?.map(s => s.id)).toEqual(['a']);
  });
});

describe('badge size defaults and steps', () => {
  const o = DEFAULT_FACE_FRAME_OPTIONS;
  const size = (badgeSize: unknown, options = o) =>
    sanitizeFaceFrameState({custom: {...options.defaultCustom, badgeSize} as never}, options)
      .custom.badgeSize;

  it('rounds to the slider steps of 5', () => {
    expect(size(83)).toBe(85);
    expect(size(82)).toBe(80);
    expect(size(127.4)).toBe(125);
  });

  it('completes an app defaultCustom without badgeSize and checks an app default', () => {
    const withoutSize: {badgeSize?: number} & Record<string, unknown> = {...o.defaultCustom};
    delete withoutSize.badgeSize;
    const app = mergeFaceFrameOptions(o, {defaultCustom: withoutSize as never});
    expect(app.defaultCustom.badgeSize).toBe(100);
    const big = mergeFaceFrameOptions(o, {defaultCustom: {...o.defaultCustom, badgeSize: 500}});
    expect(big.defaultCustom.badgeSize).toBe(130);
    expect(initialFaceFrameState(big).custom.badgeSize).toBe(130);
  });

  it('gives a saved state without badgeSize the app default', () => {
    const app = mergeFaceFrameOptions(o, {defaultCustom: {...o.defaultCustom, badgeSize: 90}});
    expect(size(undefined, app)).toBe(90);
  });
});

describe('sticker emoji option', () => {
  const o = DEFAULT_FACE_FRAME_OPTIONS;
  it('keeps unique, short entries up to 32 and falls back to the defaults for a non-list', () => {
    const many = Array.from({length: 40}, (_, i) => `e${i}`);
    expect(mergeFaceFrameOptions(o, {stickerEmojis: many}).stickerEmojis.length).toBe(32);
    expect(
      mergeFaceFrameOptions(o, {stickerEmojis: ['a', ' a ', '', 'x'.repeat(17), 'b']})
        .stickerEmojis,
    ).toEqual(['a', 'b']);
    expect(mergeFaceFrameOptions(o, {stickerEmojis: 'a' as never}).stickerEmojis).toEqual(
      o.stickerEmojis,
    );
  });
});

describe('text positions in the state', () => {
  const o = DEFAULT_FACE_FRAME_OPTIONS;
  const custom = (top: unknown, bottom?: unknown) =>
    sanitizeFaceFrameState(
      {custom: {...o.defaultCustom, topTextAngle: top, bottomTextAngle: bottom} as never},
      o,
    ).custom;

  it('keeps moved text angles with one decimal, 0 .. 360', () => {
    expect(custom(-30.04, 400)).toEqual(jasmine.objectContaining({topTextAngle: 330, bottomTextAngle: 40}));
    expect(custom(359.97).topTextAngle).toBe(0);
  });

  it('leaves the keys out for anything but a number', () => {
    const c = custom('90', Number.NaN);
    expect('topTextAngle' in c).toBe(false);
    expect('bottomTextAngle' in c).toBe(false);
  });
});

describe('badge position in the state', () => {
  const o = mergeFaceFrameOptions(DEFAULT_FACE_FRAME_OPTIONS, {stencils: TEST_STENCILS});
  const bubbleStencil = o.stencils.find(s => s.config.badge?.shape === 'bubble')!;
  const plainStencil = o.stencils.find(s => !s.config.badge)!;

  it('keeps a custom badge position on the frame with four decimals, and leaves it out when invalid', () => {
    const custom = (badgePosition: unknown) =>
      sanitizeFaceFrameState({custom: {...o.defaultCustom, badgePosition} as never}, o).custom;
    expect(custom({x: 0.123456, y: 0.9}).badgePosition).toEqual({x: 0.1235, y: 0.9});
    expect(custom({x: -2, y: 7}).badgePosition).toEqual({x: 0, y: 1});
    expect(Object.prototype.hasOwnProperty.call(custom({x: '0.5', y: 0.5}), 'badgePosition')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(custom({x: Number.NaN, y: 0.5}), 'badgePosition')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(custom({x: 0.5}), 'badgePosition')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(custom(135), 'badgePosition')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(custom(undefined), 'badgePosition')).toBe(false);
  });

  it('keeps a stencil badge position only for an existing stencil with a round badge', () => {
    const position = (stencilBadge: unknown) =>
      sanitizeFaceFrameState({stencilBadge} as never, o).stencilBadge;
    expect(position({stencilId: bubbleStencil.id, x: 0.3, y: 0.7, extra: 1})).toEqual({
      stencilId: bubbleStencil.id,
      x: 0.3,
      y: 0.7,
    });
    expect(position({stencilId: plainStencil.id, x: 0.3, y: 0.7})).toBeUndefined();
    expect(position({stencilId: 'missing', x: 0.3, y: 0.7})).toBeUndefined();
    expect(position({stencilId: bubbleStencil.id, x: 'x', y: 0.7})).toBeUndefined();
    expect(position({stencilId: bubbleStencil.id, angle: 100})).toBeUndefined();
    expect(position(null)).toBeUndefined();
  });
});
