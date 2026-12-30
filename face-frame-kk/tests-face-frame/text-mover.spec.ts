// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {TestBed} from '@angular/core/testing';

import {testContext} from './editor-context';
import {TextMover} from '../editor/text-mover';
import {buildCustomFrame} from '../layout/custom-frame';

function setup() {
  const t = testContext();
  const mover = TestBed.runInInjectionContext(
    () => new TextMover(t.context, () => mover.applyTo(buildCustomFrame(t.state().custom))),
  );
  TestBed.tick();
  return {...t, mover};
}

describe('TextMover', () => {
  it('turns a dragged text with the pointer and saves once, on release', () => {
    const {mover, saves, state} = setup();
    mover.startDrag(0, {x: 0.5, y: 0.05});
    mover.dragTo({x: 0.95, y: 0.5});
    expect(mover.draft()).toEqual({index: 0, center: 90});
    expect(saves.length).toBe(0);
    mover.endDrag();
    expect(state().custom.topTextAngle).toBe(90);
    expect(saves.length).toBe(1);
  });

  it('saves nothing for a click or after Escape', () => {
    const {mover, saves} = setup();
    mover.startDrag(1, {x: 0.5, y: 0.95});
    mover.releaseWithoutMove();
    mover.endDrag();
    mover.startDrag(1, {x: 0.5, y: 0.95});
    mover.dragTo({x: 0.1, y: 0.6});
    mover.keyDown(new KeyboardEvent('keydown', {key: 'Escape'}));
    mover.endDrag();
    expect(saves.length).toBe(0);
    expect(mover.selected()).toBeNull();
  });

  it('moves the selected text with the keys the way it looks', () => {
    const {mover, state} = setup();
    mover.select(0);
    mover.keyDown(new KeyboardEvent('keydown', {key: 'ArrowRight'}));
    expect(state().custom.topTextAngle).toBe(1);
    mover.keyDown(new KeyboardEvent('keydown', {key: 'ArrowRight', shiftKey: true}));
    expect(state().custom.topTextAngle).toBe(6);
    mover.reset();
    expect(state().custom.topTextAngle).toBeUndefined();
  });
});
