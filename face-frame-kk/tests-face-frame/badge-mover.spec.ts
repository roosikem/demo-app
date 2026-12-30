// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {computed} from '@angular/core';
import {TestBed} from '@angular/core/testing';

import {testContext} from './editor-context';
import {BadgeMover} from '../editor/badge-mover';
import {buildCustomFrame} from '../layout/custom-frame';

function setup() {
  const t = testContext();
  t.state.update(s => ({...s, custom: {...s.custom, badge: 'bubble'}}));
  t.saves.length = 0;
  const designed = computed(() =>
    buildCustomFrame({...t.state().custom, badgePosition: undefined}),
  );
  const mover = TestBed.runInInjectionContext(
    () =>
      new BadgeMover(t.context, {
        designed,
        withTexts: designed,
        drawn: () => mover.applyTo(designed()),
        stencil: computed(() => undefined),
      }),
  );
  TestBed.tick();
  return {...t, mover};
}

const key = (k: string, shiftKey = false) => new KeyboardEvent('keydown', {key: k, shiftKey});

describe('BadgeMover', () => {
  it('saves a drag once, on release', () => {
    const {mover, saves, state} = setup();
    const start = mover.circle()!;
    mover.startDrag({x: start.x, y: start.y});
    mover.dragTo({x: 0.5, y: 0.55});
    mover.dragTo({x: 0.45, y: 0.6});
    expect(saves.length).toBe(0);
    expect(mover.draft()).not.toBeNull();
    mover.endDrag();
    expect(saves.length).toBe(1);
    expect(state().custom.badgePosition?.x).toBeCloseTo(0.45, 2);
    expect(mover.draft()).toBeNull();
  });

  it('saves nothing for a click or a cancelled drag', () => {
    const {mover, saves} = setup();
    const start = mover.circle()!;
    mover.startDrag({x: start.x, y: start.y});
    mover.releaseWithoutMove();
    mover.endDrag();
    mover.startDrag({x: start.x, y: start.y});
    mover.dragTo({x: 0.4, y: 0.4});
    expect(mover.keyDown(key('Escape'))).toBe(true);
    mover.endDrag();
    expect(saves.length).toBe(0);
    expect(mover.selected()).toBe(false);
  });

  it('moves a selected badge with the arrow keys, Shift for bigger steps', () => {
    const {mover, state, claims} = setup();
    mover.select();
    expect(claims).toEqual(['badge']);
    const before = mover.circle()!;
    mover.keyDown(key('ArrowLeft'));
    mover.keyDown(key('ArrowLeft', true));
    expect(state().custom.badgePosition?.x).toBeCloseTo(before.x - 0.03, 3);
    mover.reset();
    expect(state().custom.badgePosition).toBeUndefined();
  });

  it('leaves the arrow keys to the photo while the badge is not selected', () => {
    const {mover} = setup();
    expect(mover.keyDown(key('ArrowLeft'))).toBe(false);
  });
});
