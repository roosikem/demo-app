// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';

import {testContext} from './editor-context';
import {ServerSources} from '../editor/server-sources';
import {StickerLayer} from '../editor/sticker-layer';

const STAR = '\u{2B50}';

function setup() {
  const t = testContext({features: {stickers: true}, stickerEmojis: [STAR]});
  const stencilApplied = signal(false);
  const sources = TestBed.runInInjectionContext(
    () =>
      new ServerSources({
        settingsUrl: () => null,
        manifestUrl: () => null,
        settingsFallback: () => true,
        reportError: () => undefined,
      }),
  );
  const layer = TestBed.runInInjectionContext(
    () => new StickerLayer(t.context, sources, () => stencilApplied()),
  );
  TestBed.tick();
  return {...t, layer, stencilApplied};
}

const key = (k: string) => new KeyboardEvent('keydown', {key: k});

describe('StickerLayer', () => {
  it('saves a drag or resize once, and only when the sticker changed', () => {
    const {layer, saves, state} = setup();
    layer.add({emoji: STAR});
    const added = layer.list()[0];
    saves.length = 0;
    layer.preview({...added, x: 0.3});
    expect(saves.length).toBe(0);
    layer.commit({...added, x: 0.3, size: 0.25});
    expect(saves.length).toBe(1);
    expect(state().stickers?.[0]).toEqual(jasmine.objectContaining({x: 0.3, size: 0.25}));
    layer.commit(layer.list()[0]);
    expect(saves.length).toBe(1);
    expect(layer.draft()).toBeNull();
  });

  it('turns, resizes and deletes the selected sticker with the keys; Escape ends the selection', () => {
    const {layer} = setup();
    layer.add({emoji: STAR});
    expect(layer.keyDown(key('r'))).toBe(true);
    expect(layer.list()[0].rotation).toBe(15);
    expect(layer.keyDown(key('Escape'))).toBe(true);
    expect(layer.selected()).toBeNull();
    expect(layer.keyDown(key('r'))).toBe(false);
    layer.select(layer.list()[0].id);
    layer.keyDown(key('Delete'));
    expect(layer.list()).toEqual([]);
  });

  it('hides the stickers while a premade stencil is applied, without deleting them', () => {
    const {layer, stencilApplied, state} = setup();
    layer.add({emoji: STAR});
    stencilApplied.set(true);
    expect(layer.active()).toBe(false);
    expect(layer.list()).toEqual([]);
    expect(state().stickers?.length).toBe(1);
    stencilApplied.set(false);
    expect(layer.list().length).toBe(1);
  });
});
