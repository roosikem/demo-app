// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
/* eslint-disable @typescript-eslint/dot-notation --
   the tests read protected members as obj['name'], which keeps their types;
   dot notation does not compile for protected members */
import {DEFAULT_FACE_FRAME_OPTIONS, mergeFaceFrameOptions} from '../config/face-frame-options';
import {isAllowedStencilImage, normalizeImageHost, sanitizeStencils} from '../config/stencil-validation';

const policy = {imageHosts: ['cdn.example.com']};
const valid = {
  id: 'my-frame',
  label: 'My frame',
  category: 'Classic',
  config: {
    ring: {fill: {type: 'solid', color: '#0b3d6e'}, width: 0.16},
    texts: [],
    photoClip: 'inner',
    photoBackground: '#eef1f4',
  },
};

describe('sanitizeStencils', () => {
  it('keeps a valid stencil and freezes it', () => {
    const [s] = sanitizeStencils([valid], policy);
    expect(s.id).toBe('my-frame');
    expect(Object.isFrozen(s) && Object.isFrozen(s.config) && Object.isFrozen(s.config.ring)).toBe(
      true,
    );
  });

  it('drops broken, unsafe and duplicate entries', () => {
    const list = sanitizeStencils(
      [
        valid,
        {...valid},
        null,
        'x',
        {id: 'no-config', label: 'x'},
        {...valid, id: 'constructor'},
        {...valid, id: '__proto__'},
        {...valid, id: 'bad id!'},
        {...valid, label: 42},
      ],
      policy,
    );
    expect(list.map(s => s.id)).toEqual(['my-frame']);
  });

  it('repairs colours, numbers and texts', () => {
    const [s] = sanitizeStencils(
      [
        {
          ...valid,
          config: {
            ring: {fill: {type: 'solid', color: 'url(x)'}, width: 9},
            texts: [
              {text: 'x'.repeat(100), color: 'red', center: 725, direction: 'up'},
              {nope: true},
            ],
            badge: {
              shape: 'bubble',
              color: '#123',
              textColor: 5,
              lines: ['a', 'b', 'c'],
              angle: -45,
              icon: 'skull',
              style: 'weird',
            },
            photoClip: 'whatever',
          },
        },
      ],
      policy,
    );
    expect(s.config.ring).toEqual({
      fill: {type: 'solid', color: '#0b3d6e'},
      width: 0.4,
      arc: undefined,
      innerLine: undefined,
    });
    expect(s.config.texts.length).toBe(1);
    expect(s.config.texts[0]).toEqual(jasmine.objectContaining({
      text: 'x'.repeat(40),
      color: '#ffffff',
      center: 5,
      direction: 'cw',
    }));
    expect(s.config.badge).toEqual(jasmine.objectContaining({
      shape: 'bubble',
      color: '#112233',
      textColor: '#ffffff',
      lines: ['a', 'b'],
      angle: 315,
    }));
    expect(
      s.config.badge && 'icon' in s.config.badge ? s.config['badge'].icon : 'x',
    ).toBeUndefined();
    expect(s.config.photoClip).toBe('inner');
  });

  it('keeps partial rings that cross 0 degrees', () => {
    const [s] = sanitizeStencils(
      [
        {
          ...valid,
          config: {
            ...valid.config,
            ring: {
              fill: {type: 'solid', color: '#000000'},
              width: 0.2,
              arc: {start: 200, end: 470},
            },
          },
        },
      ],
      policy,
    );
    expect(s.config.ring?.arc).toEqual({start: 200, end: 470});
  });
});

describe('stencil image URL', () => {
  it('is stored as the absolute URL the browser loads, resolved against the document base', () => {
    const [stencil] = sanitizeStencils(
      [
        {
          id: 'x',
          label: 'X',
          config: {
            ring: null,
            texts: [],
            photoClip: 'outer',
            photoBackground: '#ffffff',
            image: 'assets/a.png',
          },
        },
      ],
      {imageHosts: []},
    );
    expect(stencil.config.image).toBe(new URL('assets/a.png', document.baseURI).href);
  });
});

describe('isAllowedStencilImage', () => {
  it('allows the own origin and https on allowed hosts', () => {
    expect(isAllowedStencilImage('assets/frames/a.png', policy)).toBe(true);
    expect(isAllowedStencilImage(`${location.origin}/a.png`, policy)).toBe(true);
    expect(isAllowedStencilImage('https://cdn.example.com/a.PNG', policy)).toBe(true);
  });

  it('rejects other hosts, schemes, formats, SVG and WebP', () => {
    for (const url of [
      'https://evil.example.org/a.png',
      'http://cdn.example.com/a.png',
      '//cdn.example.com/a.png',
      'javascript:alert(1)//a.png',
      'data:image/png;base64,AAAA',
      'file:///etc/a.png',
      'assets/a.html',
      'https://cdn.example.com/a.svg',
      'assets/a.svg',
      `${location.origin}/a.svg`,
      'assets/a.webp',
      'https://cdn.example.com/a.webp',
      'assets/a.jpg',
    ]) {
      expect(isAllowedStencilImage(url, policy)).withContext(url).toBe(false);
    }
  });
});

describe('mergeFaceFrameOptions', () => {
  it('validates stencils from the page and freezes the result', () => {
    const o = mergeFaceFrameOptions(DEFAULT_FACE_FRAME_OPTIONS, {
      stencils: [valid as never, {id: 'x'} as never],
    });
    expect(o.stencils.map(s => s.id)).toEqual(['my-frame']);
    expect(Object.isFrozen(o.stencils)).toBe(true);
    expect(() => (o.stencils as unknown[]).push(valid)).toThrow();
  });

  it('drops stencil images from hosts that are not allowed', () => {
    const o = mergeFaceFrameOptions(DEFAULT_FACE_FRAME_OPTIONS, {
      stencils: [
        {...valid, config: {...valid.config, image: 'https://evil.example.org/x.png'}} as never,
      ],
    });
    expect(o.stencils[0].config.image).toBeUndefined();
  });
});

describe('image hosts', () => {
  it('normalizes host entries', () => {
    expect(normalizeImageHost('CDN.Example.com')).toBe('cdn.example.com');
    expect(normalizeImageHost('cdn.example.com:443')).toBe('cdn.example.com');
    expect(normalizeImageHost('cdn.example.com:8443')).toBe('cdn.example.com:8443');
    for (const bad of ['', 'a/b', 'user@cdn.example.com', 'cdn.example.com?x', 'a b', 'a\\b', 42]) {
      expect(normalizeImageHost(bad)).withContext(String(bad)).toBeNull();
    }
  });

  it('checks the port', () => {
    expect(isAllowedStencilImage('https://cdn.example.com:8443/a.png', policy)).toBe(false);
    expect(isAllowedStencilImage('https://cdn.example.com:443/a.png', policy)).toBe(true);
    expect(
      isAllowedStencilImage('https://cdn.example.com:8443/a.png', {
        imageHosts: ['cdn.example.com:8443'],
      }),
    ).toBe(true);
  });
});

describe('freezing', () => {
  it('freezes the exported defaults', () => {
    expect(Object.isFrozen(DEFAULT_FACE_FRAME_OPTIONS)).toBe(true);
    expect(Object.isFrozen(DEFAULT_FACE_FRAME_OPTIONS.imageHosts)).toBe(true);
    expect(Object.isFrozen(DEFAULT_FACE_FRAME_OPTIONS.palettes[0].colors)).toBe(true);
    expect(() =>
      (DEFAULT_FACE_FRAME_OPTIONS.imageHosts as string[]).push('evil.example.org'),
    ).toThrow();
  });

  it('does not freeze arrays passed in by the app', () => {
    const fonts = ['Arial, sans-serif'];
    const palettes = [{id: 'p', label: 'P', colors: ['#000000']}];
    const o = mergeFaceFrameOptions(DEFAULT_FACE_FRAME_OPTIONS, {
      fonts,
      palettes,
      imageHosts: ['CDN.example.com'],
    });
    expect(Object.isFrozen(o.fonts)).toBe(true);
    expect(
      Object.isFrozen(fonts) || Object.isFrozen(palettes) || Object.isFrozen(palettes[0].colors),
    ).toBe(false);
    expect(o.imageHosts).toEqual(['cdn.example.com']);
  });

  it('rejects stencils that inherit their values', () => {
    expect(sanitizeStencils([Object.create(valid)], policy)).toEqual([]);
  });
});
