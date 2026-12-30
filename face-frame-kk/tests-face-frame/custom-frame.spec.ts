// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {sanitizeStencils} from '../config/stencil-validation';
import {buildCustomFrame, DEFAULT_CUSTOM_STATE} from '../layout/custom-frame';

describe('badge size', () => {
  const badge = (state: Partial<typeof DEFAULT_CUSTOM_STATE>) =>
    buildCustomFrame({...DEFAULT_CUSTOM_STATE, ...state}).badge;

  it('leaves the badge config unchanged at the default size', () => {
    expect(Object.prototype.hasOwnProperty.call(badge({badge: 'bubble'}), 'scale')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(badge({badge: 'diagonal'}), 'scale')).toBe(false);
  });

  it('passes a changed size to both badge shapes', () => {
    expect(badge({badge: 'bubble', badgeSize: 120})).toEqual(jasmine.objectContaining({scale: 1.2}));
    expect(badge({badge: 'diagonal', badgeSize: 80})).toEqual(jasmine.objectContaining({scale: 0.8}));
  });

  it('keeps the size of a configured stencil badge in range', () => {
    const stencil = (scale: unknown) =>
      sanitizeStencils(
        [
          {
            id: 'b',
            label: 'B',
            config: {
              ring: null,
              texts: [],
              photoClip: 'inner',
              badge: {
                shape: 'bubble',
                color: '#000000',
                textColor: '#ffffff',
                lines: [],
                angle: 0,
                scale,
              },
            },
          },
        ],
        {imageHosts: []},
      )[0].config.badge;
    expect(stencil(1.1)).toEqual(jasmine.objectContaining({scale: 1.1}));
    expect(stencil(9)).toEqual(jasmine.objectContaining({scale: 1.3}));
    expect(Object.prototype.hasOwnProperty.call(stencil('big'), 'scale')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(stencil(undefined), 'scale')).toBe(false);
  });
});

describe('custom frame badge position', () => {
  it('adds a moved position to the round badge only', () => {
    const moved = {...DEFAULT_CUSTOM_STATE, badgePosition: {x: 0.3, y: 0.4}};
    const bubble = buildCustomFrame({...moved, badge: 'bubble'}).badge;
    expect(bubble).toEqual(jasmine.objectContaining({shape: 'bubble', angle: 135, at: {x: 0.3, y: 0.4}}));
    expect(Object.prototype.hasOwnProperty.call(buildCustomFrame({...DEFAULT_CUSTOM_STATE, badge: 'bubble'}).badge, 'at')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(buildCustomFrame({...moved, badge: 'diagonal'}).badge, 'at')).toBe(false);
  });
});

describe('custom frame text positions', () => {
  it('keeps the laid out texts when none is moved', () => {
    const texts = buildCustomFrame({...DEFAULT_CUSTOM_STATE, badge: 'bubble'}).texts;
    expect(texts.map(t => [t.center, t.direction])).toEqual([
      [0, 'cw'],
      [215, 'ccw'],
    ]);
  });

  it('puts a moved text where the user put it, reading upright there', () => {
    const texts = buildCustomFrame({
      ...DEFAULT_CUSTOM_STATE,
      badge: 'bubble',
      topTextAngle: 200,
      bottomTextAngle: 30,
    }).texts;
    expect(texts.map(t => [t.center, t.direction])).toEqual([
      [200, 'ccw'],
      [30, 'cw'],
    ]);
    // the length limit of the layout stays
    expect(texts[1].maxSpan).toBe(100);
  });
});
