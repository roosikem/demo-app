// Copied from demo-web-konva/src/testing by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {Stencil} from '../models/frame.model';

// Premade stencils for the tests: the app has no built-in ones any more (they come from the server).
export const TEST_STENCILS: readonly Stencil[] = [
  {
    id: 'classic',
    label: 'Classic',
    category: 'Celebration',
    config: {
      ring: {fill: {type: 'solid', color: '#0b3d6e'}, width: 0.17},
      texts: [
        {text: 'Welcome', color: '#ffffff', center: 0, direction: 'cw'},
        {text: 'to the team', color: '#ffffff', center: 180, direction: 'ccw'},
      ],
      photoClip: 'inner',
      photoBackground: '#eef1f4',
    },
  },
  {
    id: 'winter',
    label: 'Winter',
    category: 'Seasons',
    config: {
      ring: {fill: {type: 'solid', color: '#2a8fd6'}, width: 0.15},
      texts: [{text: 'Happy holidays', color: '#ffffff', center: 0, direction: 'cw'}],
      badge: {
        shape: 'bubble',
        color: '#f2b705',
        textColor: '#1b1b1b',
        lines: ['Snow'],
        angle: 135,
      },
      photoClip: 'inner',
      photoBackground: '#eef1f4',
    },
  },
];
