// FaceFrame texts from the app's translation files: one key per editor text, built by faceFrameKey().
import {COLOR_NAMES, DEFAULT_CUSTOM_STATE, DEFAULT_LABELS, PALETTES} from 'app/face-frame';
import type {FaceFrameOptionsInput, FrameLabels} from 'app/face-frame';

/**
 * The key pattern of the translation files, e.g. ('LABEL', 'tabCustom') -> FACE_FRAME_LABEL_TAB_CUSTOM_TXT.
 * Change it here if the project uses another pattern; keys that do not fit go into KEY_EXCEPTIONS.
 */
export function faceFrameKey(group: string, name: string): string {
  const snake = name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').toUpperCase();
  return KEY_EXCEPTIONS[`${group}.${name}`] ?? `FACE_FRAME_${group}_${snake}_TXT`;
}

/** 'GROUP.name' -> key, for keys that do not follow the pattern (e.g. 'LABEL.tabCustom': 'MY_KEY'). */
const KEY_EXCEPTIONS: Readonly<Record<string, string>> = {};

/** The texts of the customized circle a user starts with. */
export const DEFAULT_TEXT_NAMES = ['topText', 'bottomText', 'badgeLine1', 'badgeLine2'] as const;

/** Every key with its English text: the content of i18n-en.json for FaceFrame. */
export function faceFrameEnglish(): Record<string, string> {
  const english: Record<string, string> = {};
  for (const [name, text] of Object.entries(DEFAULT_LABELS)) {
    english[faceFrameKey('LABEL', name)] = text;
  }
  for (const name of DEFAULT_TEXT_NAMES) {
    english[faceFrameKey('DEFAULT', name)] = DEFAULT_CUSTOM_STATE[name];
  }
  for (const palette of PALETTES) {
    english[faceFrameKey('PALETTE', palette.id)] = palette.label;
  }
  for (const name of Object.values(COLOR_NAMES)) {
    english[faceFrameKey('COLOR', name)] = name;
  }
  return english;
}

/** English name -> key, for the names the editor passes through options.translate (palettes, colours). */
const NAME_KEYS: Readonly<Record<string, string>> = Object.fromEntries([
  ...PALETTES.map((p) => [p.label, faceFrameKey('PALETTE', p.id)]),
  ...Object.values(COLOR_NAMES).map((name) => [name, faceFrameKey('COLOR', name)]),
]);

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
    translate: (text) => found(NAME_KEYS[text] ?? text) ?? text,
  };
}
