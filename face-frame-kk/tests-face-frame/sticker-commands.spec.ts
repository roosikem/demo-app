// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {applyStickerCommand, stickerKeyCommand} from '../stickers/sticker-commands';
import {MAX_STICKERS, Sticker} from '../stickers/sticker.model';

const sticker = (id: string): Sticker => ({
  id,
  emoji: 'x',
  x: 0.5,
  y: 0.5,
  size: 0.2,
  rotation: 0,
});
const key = (k: string, modifiers: Partial<KeyboardEvent> = {}) =>
  ({
    key: k,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    ...modifiers,
  }) as KeyboardEvent;

describe('sticker commands', () => {
  it('adds up to the maximum and ignores a duplicate id', () => {
    let list: readonly Sticker[] = [];
    for (let i = 0; i < MAX_STICKERS + 2; i++) {
      list = applyStickerCommand(list, {type: 'add', sticker: sticker(`s${i}`)});
    }
    expect(list.length).toBe(MAX_STICKERS);
    expect(applyStickerCommand([sticker('a')], {type: 'add', sticker: sticker('a')}).length).toBe(
      1,
    );
  });

  it('updates only the given sticker, within range', () => {
    const list = [sticker('a'), sticker('b')];
    const next = applyStickerCommand(list, {
      type: 'update',
      id: 'b',
      changes: {x: 3, size: 0.3},
    });
    expect(next[0]).toBe(list[0]);
    expect(next[1]).toEqual(jasmine.objectContaining({id: 'b', x: 0.99, size: 0.3})); // centre stays in the circle
  });

  it('removes by id', () => {
    const next = applyStickerCommand([sticker('a'), sticker('b')], {type: 'remove', id: 'a'});
    expect(next.map(s => s.id)).toEqual(['b']);
  });

  it('maps keys to commands', () => {
    const s = sticker('a');
    expect(stickerKeyCommand(s, key('ArrowRight'))).toEqual({
      type: 'update',
      id: 'a',
      changes: {x: 0.51},
    });
    expect(stickerKeyCommand(s, key('ArrowUp', {shiftKey: true}))).toEqual({
      type: 'update',
      id: 'a',
      changes: {y: 0.45},
    });
    expect(stickerKeyCommand(s, key('r'))).toEqual(jasmine.objectContaining({changes: {rotation: 15}}));
    expect(stickerKeyCommand(s, key('R', {shiftKey: true}))).toEqual(jasmine.objectContaining({
      changes: {rotation: -15},
    }));
    const smaller = stickerKeyCommand(s, key('-'));
    expect(smaller?.type === 'update' && smaller.changes.size).toBeCloseTo(0.2 / 1.1);
    expect(stickerKeyCommand(s, key('Delete'))).toEqual({type: 'remove', id: 'a'});
    expect(stickerKeyCommand(s, key('x'))).toBeNull();
  });

  it('leaves keys with Ctrl, Cmd or Alt to the browser', () => {
    const s = sticker('a');
    expect(stickerKeyCommand(s, key('r', {ctrlKey: true}))).toBeNull();
    expect(stickerKeyCommand(s, key('r', {metaKey: true}))).toBeNull();
    expect(stickerKeyCommand(s, key('ArrowLeft', {altKey: true}))).toBeNull();
  });
});
