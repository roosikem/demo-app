// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {DEFAULT_CUSTOM_STATE, DEFAULT_LABELS, PALETTES} from 'app/face-frame';

import {faceFrameEnglish, faceFrameKey, faceFrameTexts} from './face-frame-texts';
import en from './i18n-en.json';

// The FaceFrame keys of the photo page: complete, unique, and translated texts reach the editor's options.
describe('FaceFrame texts', () => {
  const english = faceFrameEnglish();

  it('i18n-en.json has every key with the editor\'s English text', () => {
    const file = en as Record<string, string>;
    const missing = Object.keys(english).filter(key => file[key] !== english[key]);
    expect(missing).toEqual([]);
    expect((Object.keys(english).filter(k => k.startsWith('FACE_FRAME_LABEL_'))).length).toBe(Object.keys(DEFAULT_LABELS).length);
  });

  it('keys are unique and follow the pattern', () => {
    expect(faceFrameKey('LABEL', 'tabCustom')).toBe('FACE_FRAME_LABEL_TAB_CUSTOM_TXT');
    expect(faceFrameKey('DEFAULT', 'badgeLine1')).toBe('FACE_FRAME_DEFAULT_BADGE_LINE1_TXT');
    expect(new Set(Object.keys(english)).size).toBe(Object.keys(english).length);
  });

  it('looks up only FaceFrame keys among database names: no other app text, nothing from Object.prototype', () => {
    const asked: string[] = [];
    const texts = faceFrameTexts(key => {
      asked.push(key);
      return key === 'FACE_FRAME_STENCIL_LAUREL_TXT' ? 'Lorbeer' : key === 'SAVE_BUTTON_TXT' ? 'Save' : key;
    });
    asked.length = 0;
    // a stencil label that happens to equal another key of the app stays as it is
    expect(texts.translate!('SAVE_BUTTON_TXT')).toBe('SAVE_BUTTON_TXT');
    expect(texts.translate!('constructor')).toBe('constructor');
    expect(texts.translate!('toString')).toBe('toString');
    expect(texts.translate!('Laurel')).toBe('Laurel');
    expect(asked).toEqual([]);
    expect(texts.translate!('FACE_FRAME_STENCIL_LAUREL_TXT')).toBe('Lorbeer');
    expect(asked).toEqual(['FACE_FRAME_STENCIL_LAUREL_TXT']);
  });

  it('without translations the editor keeps its English texts', () => {
    const texts = faceFrameTexts(key => key);
    expect(texts.labels).toEqual({});
    expect(texts.defaultCustom).toEqual(DEFAULT_CUSTOM_STATE);
    expect(texts.translate!('Laurel')).toBe('Laurel');
  });

  it('passes translations: labels with placeholders, default texts, names and database keys', () => {
    const de: Record<string, string> = {
      [faceFrameKey('LABEL', 'tabCustom')]: 'Eigener Kreis',
      [faceFrameKey('LABEL', 'resultCount')]: '{n} von {total}',
      [faceFrameKey('DEFAULT', 'topText')]: 'Text oben',
      [faceFrameKey('PALETTE', PALETTES[0].id)]: 'Ozean',
      [faceFrameKey('COLOR', 'Red')]: 'Rot',
      FACE_FRAME_STENCIL_LAUREL_TXT: 'Lorbeer',
    };
    const texts = faceFrameTexts(key => de[key] ?? key);
    expect(texts.labels).toEqual({tabCustom: 'Eigener Kreis', resultCount: '{n} von {total}'});
    expect(texts.defaultCustom).toEqual({...DEFAULT_CUSTOM_STATE, topText: 'Text oben'});
    expect(texts.translate!(PALETTES[0].label)).toBe('Ozean');
    expect(texts.translate!('Red')).toBe('Rot');
    expect(texts.translate!('FACE_FRAME_STENCIL_LAUREL_TXT')).toBe('Lorbeer');
    expect(texts.translate!('')).toBe('');
  });
});
