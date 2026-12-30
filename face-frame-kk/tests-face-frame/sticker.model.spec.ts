// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {
  clampSticker,
  createSticker,
  DEFAULT_STICKER_EMOJIS,
  handleSides,
  MAX_STICKERS,
  newStickerId,
  sameEmoji,
  sameStickers,
  sanitizeStickers,
  Sticker,
  STICKER_SIZE,
  withDraft,
} from '../stickers/sticker.model';

const heart = DEFAULT_STICKER_EMOJIS[3];
const base: Sticker = {id: 'a', emoji: heart, x: 0.5, y: 0.5, size: 0.2, rotation: 0};

describe('sticker model', () => {
  describe('createSticker', () => {
    it('uses the first free start position, near the centre first', () => {
      const first = createSticker('a', {emoji: heart}, []);
      const second = createSticker('b', {emoji: heart}, [first]);
      expect(first).toEqual(jasmine.objectContaining({x: 0.5, y: 0.42, size: STICKER_SIZE.initial, rotation: 0}));
      expect(second).toEqual(jasmine.objectContaining({x: 0.5, y: 0.58}));
      // the position of a removed sticker is used again
      expect(createSticker('c', {emoji: heart}, [second])).toEqual(jasmine.objectContaining({x: 0.5, y: 0.42}));
    });

    it('gives each of the maximum number of stickers its own position', () => {
      const all = Array.from({length: MAX_STICKERS}).reduce<Sticker[]>(
        (list, _, i) => [...list, createSticker(`s${i}`, {emoji: heart}, list)],
        [],
      );
      expect(new Set(all.map(s => `${s.x}|${s.y}`)).size).toBe(MAX_STICKERS);
    });
  });

  it('creates ids that are unique within the list', () => {
    const id = newStickerId([], 1000);
    expect(id).toMatch(/^sticker-[a-z0-9]+$/);
    expect(newStickerId([{...base, id}], 1000)).toBe(`${id}-1`);
  });

  it('keeps position, size and rotation in range and rounded', () => {
    // the centre is pulled back into the round frame (radius 0.49 around the middle)
    expect(clampSticker({...base, x: 2, y: -1, size: 5, rotation: 270})).toEqual(jasmine.objectContaining({
      x: 0.8465,
      y: 0.1535,
      size: STICKER_SIZE.max,
      rotation: -90,
    }));
    expect(clampSticker({...base, x: 0.5, y: 0.95}).y).toBe(0.95);
    expect(clampSticker({...base, x: Number.NaN, size: 0, rotation: -180})).toEqual(jasmine.objectContaining({
      x: 0.5,
      size: STICKER_SIZE.min,
      rotation: 180,
    }));
    const once = clampSticker({...base, x: 0.223456789, rotation: 33.33333333});
    expect(once).toEqual(jasmine.objectContaining({x: 0.2235, rotation: 33.33}));
    expect(clampSticker(once)).toEqual(once);
    // rounding before normalising: a value just above -180 becomes 180 at once and stays there
    const edge = clampSticker({...base, rotation: -179.996});
    expect(edge.rotation).toBe(180);
    expect(clampSticker(edge)).toEqual(edge);
  });

  describe('sanitizeStickers', () => {
    it('keeps image stickers by id, but never a sticker that is both or neither', () => {
      const base = {id: 'a', x: 0.5, y: 0.5, size: 0.2, rotation: 0};
      const result = sanitizeStickers(
        [
          {...base, image: 'heart'},
          {...base, id: 'b', image: '../evil'},
          {...base, id: 'c', image: 'heart', emoji: '\u{2B50}'},
          {...base, id: 'd'},
          {...base, id: 'e', image: 5},
          {...base, id: 'f', image: 'x'.repeat(65)},
        ],
        DEFAULT_STICKER_EMOJIS,
      );
      expect(result).toEqual([{...base, image: 'heart'}]);
      expect(Object.keys(result[0])).not.toContain('emoji');
    });

    it('sees two stickers with another image as different', () => {
      const a = createSticker('a', {image: 'heart'}, []);
      expect(sameStickers([a], [{...a}])).toBe(true);
      expect(sameStickers([a], [createSticker('a', {image: 'star'}, [])])).toBe(false);
      expect(sameStickers([a], [createSticker('a', {emoji: 'x'}, [])])).toBe(false);
    });

    it('accepts only offered emojis, valid unique ids and at most the maximum', () => {
      const input = [
        base,
        {...base, id: 'a'},
        {...base, id: 'b', emoji: '<img>'},
        {...base, id: '../x'},
        {...base, id: 'c', size: 99},
        'not a sticker',
        ...Array.from({length: 20}, (_, i) => ({...base, id: `s${i}`})),
      ];
      const result = sanitizeStickers(input, DEFAULT_STICKER_EMOJIS);
      expect(result.length).toBe(MAX_STICKERS);
      expect(result.slice(0, 2).map(s => s.id)).toEqual(['a', 'c']);
      expect(result[1].size).toBe(STICKER_SIZE.max);
      expect(sanitizeStickers({length: 1}, DEFAULT_STICKER_EMOJIS)).toEqual([]);
    });

    it('uses the defaults for values that are not numbers', () => {
      const [s] = sanitizeStickers(
        [{...base, x: null, y: '', size: true, rotation: false}],
        DEFAULT_STICKER_EMOJIS,
      );
      expect(s).toEqual(jasmine.objectContaining({x: 0.5, y: 0.5, size: STICKER_SIZE.initial, rotation: 0}));
    });

    it('checks only the first 100 items of a huge list', () => {
      const junk = Array.from({length: 100}, () => 'junk');
      expect(sanitizeStickers([...junk, base], DEFAULT_STICKER_EMOJIS)).toEqual([]);
    });

    it('treats an emoji with and without variation selector as the same', () => {
      expect(sameEmoji('\u2764', '\u2764\uFE0F')).toBe(true);
      const [s] = sanitizeStickers([{...base, emoji: '\u2764'}], DEFAULT_STICKER_EMOJIS);
      expect(s.emoji).toBe(heart);
    });
  });

  it('compares lists by content and shows a draft in place of its sticker', () => {
    const b = {...base, id: 'b'};
    expect(sameStickers([base, b], [{...base}, {...b}])).toBe(true);
    expect(sameStickers([base], [{...base, x: 0.6}])).toBe(false);
    expect(sameStickers([base], [base, b])).toBe(false);
    const draft = {...b, x: 0.9};
    expect(withDraft([base, b], draft)).toEqual([base, draft]);
    expect(withDraft([base], null)).toEqual([base]);
  });

  describe('handles', () => {
    it('sit on the bottom right corner and above the sticker', () => {
      expect(handleSides(base)).toEqual({corner: 'bottom-right', rotate: 0});
    });

    it('move inside near the border of the frame', () => {
      const topRight = handleSides({...base, x: 0.95, y: 0.05});
      expect(topRight.rotate).toBe(180); // below instead of above
      expect(topRight.corner).toBe('bottom-left'); // left corner instead of right
    });

    it('follow the sticker rotation', () => {
      // turned upside down at the top edge: its own "below" is above, so the knob stays at its top (0)
      expect(handleSides({...base, y: 0.05, rotation: 180}).rotate).toBe(0);
    });
  });
});
