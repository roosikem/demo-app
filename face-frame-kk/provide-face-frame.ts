// Light entry for app.config.ts and the page: provideFaceFrame, the option types and the default texts without the
// editor, so the editor and Konva stay out of the first download when the host page loads the editor with @defer.
export {provideFaceFrame} from './config/face-frame-options';
export type {FaceFrameError, FaceFrameOptions, FaceFrameOptionsInput} from './config/face-frame-options';
export type {FaceFrameState} from './config/face-frame-state';
export {FACE_FRAME_REQUEST} from './config/json-http';
// the default texts, for the page's translation keys (face-frame-texts.ts)
export {DEFAULT_LABELS} from './config/frame-labels';
export type {FrameLabels} from './config/frame-labels';
export {DEFAULT_CUSTOM_STATE} from './layout/custom-frame';
export {PALETTES} from './stencils/stencils';
export {COLOR_NAMES} from './stencils/colors';
