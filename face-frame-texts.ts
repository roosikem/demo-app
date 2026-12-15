// FaceFrame texts from the app's translation files: one key per editor text, built by faceFrameKey().
// Only ES2016 library functions (Object.keys, no Object.values / entries / fromEntries): the app compiles with lib ES2016.
// from the light entry, not from 'app/face-frame': the index also exports the editor, which would pull it and Konva
// into the first download of the page (the page loads the editor with @defer)
import {COLOR_NAMES, DEFAULT_CUSTOM_STATE, DEFAULT_LABELS, type FaceFrameOptionsInput, type FrameLabels, PALETTES} from 'app/face-frame/provide-face-frame';

/**
 * The key pattern of the translation files, e.g. ('LABEL', 'tabCustom') -> FACE_FRAME_LABEL_TAB_CUSTOM_TXT. The
 * prefix of the rows in profile_i18n is removed by the backend: the page gets the keys without it.
 * Change the pattern here; keys that do not fit go into KEY_EXCEPTIONS.
 */
export function faceFrameKey(group: string, name: string): string {
  const snake = name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').toUpperCase();
  return KEY_EXCEPTIONS[`${group}.${name}`] ?? `FACE_FRAME_${group}_${snake}_TXT`;
}

/** 'GROUP.name' -> full key, for keys that do not follow the pattern (e.g. 'LABEL.tabCustom': 'MY_KEY'). */
const KEY_EXCEPTIONS: Readonly<Record<string, string>> = {};

/** The texts of the customized circle a user starts with. */
export const DEFAULT_TEXT_NAMES = ['topText', 'bottomText', 'badgeLine1', 'badgeLine2'] as const;

/** Every key with its English text: the content of i18n-en.json for FaceFrame. */
export function faceFrameEnglish(): Record<string, string> {
  const english: Record<string, string> = {};
  for (const name of Object.keys(DEFAULT_LABELS) as (keyof FrameLabels)[]) {
    english[faceFrameKey('LABEL', name)] = DEFAULT_LABELS[name];
  }
  for (const name of DEFAULT_TEXT_NAMES) {
    english[faceFrameKey('DEFAULT', name)] = DEFAULT_CUSTOM_STATE[name];
  }
  for (const palette of PALETTES) {
    english[faceFrameKey('PALETTE', palette.id)] = palette.label;
  }
  for (const name of colorNames()) {
    english[faceFrameKey('COLOR', name)] = name;
  }
  return english;
}

/** The English names of the swatch colours (hex -> name in COLOR_NAMES). */
function colorNames(): string[] {
  return Object.keys(COLOR_NAMES).map(hex => COLOR_NAMES[hex]);
}

/**
 * The key for a name the editor passes through options.translate: palette and colour names by their English text
 * (own keys only, so "constructor" cannot hit Object.prototype); stencil and sticker names from the database only when
 * they are FaceFrame keys themselves (e.g. FACE_FRAME_STENCIL_LAUREL_TXT), so a label never shows another app text.
 */
function nameKey(text: string): string {
  if (Object.prototype.hasOwnProperty.call(NAME_KEYS, text)) {
    return NAME_KEYS[text];
  }
  return text.indexOf('FACE_FRAME_') === 0 ? text : '';
}

/** English name -> key, for the names the editor passes through options.translate (palettes, colours). */
const NAME_KEYS: Readonly<Record<string, string>> = nameKeys();

function nameKeys(): Record<string, string> {
  const keys: Record<string, string> = {};
  for (const palette of PALETTES) {
    keys[palette.label] = faceFrameKey('PALETTE', palette.id);
  }
  for (const name of colorNames()) {
    keys[name] = faceFrameKey('COLOR', name);
  }
  return keys;
}

/**
 * The editor texts in the current language, for the editor's options. A key without a translation keeps the
 * editor's English text. Stencil and sticker names from the database may be keys themselves.
 * @param instant e.g. key => translateService.instant(key)
 */
export function faceFrameTexts(
  instant: (key: string) => string,
): Pick<FaceFrameOptionsInput, 'labels' | 'defaultCustom' | 'translate'> {
  // ngx-translate returns the key itself when it has no translation
  const found = (key: string): string | null => {
    const text = key ? instant(key) : '';
    return typeof text === 'string' && text !== '' && text !== key ? text : null;
  };
  const labels: Partial<Record<keyof FrameLabels, string>> = {};
  for (const name of Object.keys(DEFAULT_LABELS) as (keyof FrameLabels)[]) {
    const text = found(faceFrameKey('LABEL', name));
    if (text) {
      labels[name] = text;
    }
  }
  const defaultTexts: Partial<Record<(typeof DEFAULT_TEXT_NAMES)[number], string>> = {};
  for (const name of DEFAULT_TEXT_NAMES) {
    const text = found(faceFrameKey('DEFAULT', name));
    if (text) {
      defaultTexts[name] = text;
    }
  }
  return {
    labels,
    defaultCustom: {...DEFAULT_CUSTOM_STATE, ...defaultTexts},
    translate: text => found(nameKey(text)) ?? text,
  };
}
