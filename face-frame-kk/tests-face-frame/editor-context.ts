// Copied from demo-web-konva/src/testing by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {computed, signal} from '@angular/core';

import {
  DEFAULT_FACE_FRAME_OPTIONS,
  FaceFrameOptionsInput,
  mergeFaceFrameOptions,
} from '../config/face-frame-options';
import {
  FaceFrameState,
  initialFaceFrameState,
} from '../config/face-frame-state';
import {DEFAULT_LABELS} from '../config/frame-labels';
import {EditorContext, Selectable} from '../editor/editor-context';

/** An editor context for testing the editor parts without the component: state in a signal, saves counted. */
export function testContext(options: FaceFrameOptionsInput = {}) {
  const opts = signal(mergeFaceFrameOptions(DEFAULT_FACE_FRAME_OPTIONS, options));
  const state = signal<FaceFrameState>(initialFaceFrameState(opts()));
  const saves: FaceFrameState[] = [];
  const claims: Selectable[] = [];
  const save = (next: FaceFrameState): void => {
    state.set(next);
    saves.push(next);
  };
  const context: EditorContext = {
    opts,
    labels: computed(() => ({...DEFAULT_LABELS, ...opts().labels})),
    tab: computed(() => state().tab),
    state,
    update: change => save({...state(), ...change}),
    replaceState: save,
    patch: change => save({...state(), custom: {...state().custom, ...change}}),
    claimSelection: part => claims.push(part),
    focusPreview: () => undefined,
    focusLater: () => undefined,
    reportError: () => undefined,
  };
  return {context, state, saves, claims, opts};
}
