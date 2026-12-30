// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {spyOnMethod} from './jasmine-spies';
import {DEFAULT_PHOTO, FrameConfig} from '../models/frame.model';
import {FrameScene, SceneContent} from '../scene/frame-scene';
import Konva from '../scene/konva';

// Only node state is checked here: jsdom has no canvas, nothing is drawn.
describe('FrameScene frameOnly (download as stencil)', () => {
  beforeEach(() => {
    // every context method does nothing and returns an empty pixel / text size
    const result = {data: new Uint8ClampedArray(4), width: 0};
    const context = new Proxy({}, {get: () => () => result});
    spyOnMethod(HTMLCanvasElement.prototype, 'getContext').and.returnValue(context as never);
  });

  const config: FrameConfig = {
    ring: {fill: {type: 'solid', color: '#0b3d6e'}, width: 0.17},
    texts: [],
    photoClip: 'inner',
    photoBackground: '#eef1f4',
  };
  const content: SceneContent = {
    config,
    photo: null,
    transform: DEFAULT_PHOTO,
    stencilImage: null,
  };
  // photo group = photo background fill + photo
  const photoGroup = (scene: FrameScene) =>
    scene.layer.getChildren().find(n => n instanceof Konva.Group && n.clipFunc() !== undefined)!;

  it('shows the photo area normally', () => {
    const scene = new FrameScene(300);
    scene.render(content);
    expect(photoGroup(scene).visible()).toBe(true);
  });

  it('hides the photo and its background fill, keeps the ring', () => {
    const scene = new FrameScene(300);
    scene.render({...content, frameOnly: true});
    expect(photoGroup(scene).visible()).toBe(false);
    const visible = scene.layer.getChildren().filter(n => n.visible() && n.hasChildren?.());
    expect(visible.length).toBeGreaterThan(0); // the ring group
  });
});
