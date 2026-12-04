import { ExportFormat } from '../models/frame.model';
import { BADGE_LINE_MAX_LENGTH, TEXT_MAX_LENGTH } from '../rendering/custom-frame';
import {
  DEFAULT_FACE_FRAME_OPTIONS,
  FaceFrameOptionsInput,
  MAX_EXPORT_SIZE,
  MIN_EXPORT_SIZE,
  SAFE_FILE_NAME,
  sanitizeEmojis,
} from './face-frame-options';
import { HttpClient } from '@angular/common/http';
import { JsonLoadError, getJson } from './json-http';
import { resolveManifestUrl } from './stencil-manifest';

// face-frame-settings.json, served next to stencils.json from the database, e.g.
// { "features": { "stickers": true }, "badgeMovement": { "restrictOnText": true }, "download": { "size": 2048 } }
// Every setting is checked on its own: a missing or wrong one keeps the app's (or the built-in) value, the others
// still apply. Stencils, labels, URLs and callbacks are never taken from the server.

/** The settings that could be used, and what was wrong with the others (for options.settingsFallback = false). */
export interface CheckedSettings {
  readonly settings: FaceFrameOptionsInput;
  readonly problems: readonly string[];
}

const FORMATS: readonly ExportFormat[] = ['image/png', 'image/jpeg'];
const JSON_PATH = /\.json$/i;
const ZOOM_LIMIT = 10;
/** a wider minimum would show "expand window" instead of the editor on most screens */
const MAX_MIN_WINDOW_WIDTH = 1600;
/** the editor waits for the settings; a server that does not answer must not keep it hidden */
const LOAD_TIMEOUT_MS = 5000;

const cache = new Map<string, Promise<unknown>>();
const MAX_PROBLEMS = 20;
/** unknown keys come from the file: shown cut to this length */
const MAX_KEY_LENGTH = 40;

/** Checks the settings from the server one by one. */
export function checkSettings(data: unknown): CheckedSettings {
  const problems: string[] = [];
  if (!isObject(data)) {
    return { settings: {}, problems: ['the file is not a JSON object'] };
  }
  const settings: Record<string, unknown> = {};
  const take = (key: string, value: unknown, problem: string | null): void => {
    if (problem === null) {
      settings[key] = value;
    } else {
      problems.push(`${key}: ${problem}`);
    }
  };
  // a group (export, download, ...): its valid parts apply even when another part is wrong
  const takeParts = (key: string, parts: object | undefined, problem: string | null): void => {
    if (parts && Object.keys(parts).length) {
      settings[key] = parts;
    }
    if (problem !== null) {
      problems.push(`${key}: ${problem}`);
    }
  };
  for (const key of Object.keys(data)) {
    const value = data[key];
    switch (key) {
      case 'features':
        takeParts(key, ...flags(value, DEFAULT_FACE_FRAME_OPTIONS.features, key, problems));
        break;
      case 'badgeMovement':
        takeParts(key, ...flags(value, DEFAULT_FACE_FRAME_OPTIONS.badgeMovement, key, problems));
        break;
      case 'stickerEmojis':
        take(key, value, emojiList(value));
        break;
      case 'export':
        takeParts(key, ...exportSettings(value));
        break;
      case 'download':
        takeParts(key, ...downloadSettings(value));
        break;
      case 'zoom':
        takeParts(key, ...zoomRange(value));
        break;
      case 'previewSize':
        take(key, value, wholeNumber(value, 160, 800));
        break;
      case 'minWindowWidth':
        take(key, value, wholeNumber(value, 0, MAX_MIN_WINDOW_WIDTH));
        break;
      case 'minContrast':
        take(key, value, numberIn(value, 1, 21));
        break;
      case 'textMaxLength':
        take(key, value, wholeNumber(value, 1, TEXT_MAX_LENGTH * 2));
        break;
      case 'badgeLineMaxLength':
        take(key, value, wholeNumber(value, 1, BADGE_LINE_MAX_LENGTH * 2));
        break;
      case 'translateStencilTexts':
      case 'settingsFallback':
        take(key, value, typeof value === 'boolean' ? null : 'must be true or false');
        break;
      default:
        problems.push(`${key.slice(0, MAX_KEY_LENGTH)}: unknown setting`);
    }
  }
  // the list goes to the console and frameError: a file full of unknown keys must not flood them
  return {
    settings,
    problems: problems.slice(0, MAX_PROBLEMS),
  };
}

/**
 * Same-origin .json only, at most 5 seconds, with the app's HttpClient. Loaded once per URL and page; a 404 is kept
 * too (a server without settings would otherwise be asked again for every editor), other failures (no answer, 401
 * before a login, 5xx) are tried again by the next editor.
 */
export function loadSettings(http: HttpClient, url: string): Promise<unknown> {
  let pending = cache.get(url);
  if (!pending) {
    pending = fetchSettings(http, url);
    cache.set(url, pending);
    pending.catch((e: unknown) => {
      if (!(e instanceof JsonLoadError && e.status === 404)) {
        cache.delete(url);
      }
    });
  }
  return pending;
}

async function fetchSettings(http: HttpClient, url: string): Promise<unknown> {
  const parsed = resolveManifestUrl(url);
  if (parsed.origin !== location.origin || !JSON_PATH.test(parsed.pathname)) {
    throw new Error('settings must be a same-origin .json file');
  }
  // the URL as the app gave it: an interceptor may complete relative URLs
  return (await getJson(http, url, LOAD_TIMEOUT_MS, 'settings')).data;
}

/** Known switches that are true or false; the others are left out and reported. */
function flags<T extends object>(
  value: unknown,
  known: T,
  name: string,
  problems: string[],
): [Partial<T>, string | null] {
  if (!isObject(value)) {
    return [{}, 'must be an object'];
  }
  const result: Record<string, boolean> = {};
  for (const key of Object.keys(value)) {
    if (!Object.prototype.hasOwnProperty.call(known, key)) {
      problems.push(`${name}.${key.slice(0, MAX_KEY_LENGTH)}: unknown setting`);
    } else if (typeof value[key] === 'boolean') {
      result[key] = value[key];
    } else {
      problems.push(`${name}.${key}: must be true or false`);
    }
  }
  return [result as Partial<T>, null];
}

function exportSettings(value: unknown): [FaceFrameOptionsInput['export'], string | null] {
  if (!isObject(value)) {
    return [{}, 'must be an object'];
  }
  const problems: string[] = [];
  const result: { size?: number; format?: ExportFormat } = { ...imageSize(value, problems) };
  if ('format' in value) {
    if (FORMATS.includes(value['format'] as ExportFormat)) {
      result.format = value['format'] as ExportFormat;
    } else {
      problems.push(`format must be one of ${FORMATS.join(', ')}`);
    }
  }
  return [result, problems.length ? problems.join('; ') : null];
}

function downloadSettings(value: unknown): [FaceFrameOptionsInput['download'], string | null] {
  if (!isObject(value)) {
    return [{}, 'must be an object'];
  }
  const problems: string[] = [];
  const result: { size?: number; formats?: ExportFormat[]; fileName?: string } = {
    ...imageSize(value, problems),
  };
  if ('formats' in value) {
    const formats = value['formats'];
    if (
      Array.isArray(formats) &&
      formats.length > 0 &&
      formats.every((f, i) => FORMATS.includes(f as ExportFormat) && formats.indexOf(f) === i)
    ) {
      result.formats = formats as ExportFormat[];
    } else {
      problems.push(`formats must be a non-empty list of ${FORMATS.join(', ')}, each once`);
    }
  }
  if ('fileName' in value) {
    if (typeof value['fileName'] === 'string' && SAFE_FILE_NAME.test(value['fileName'])) {
      result.fileName = value['fileName'];
    } else {
      problems.push('fileName must be 1 to 64 of A-Z, a-z, 0-9, _, . and -');
    }
  }
  return [result, problems.length ? problems.join('; ') : null];
}

/** The size of an exported image (export and download), 32 .. 4096 px. */
function imageSize(value: Record<string, unknown>, problems: string[]): { size?: number } {
  if (!('size' in value)) {
    return {};
  }
  const problem = wholeNumber(value['size'], MIN_EXPORT_SIZE, MAX_EXPORT_SIZE);
  if (problem) {
    problems.push(`size ${problem}`);
    return {};
  }
  return { size: value['size'] as number };
}

/** Both or none: a single bound could cross the app's other bound. */
function zoomRange(value: unknown): [FaceFrameOptionsInput['zoom'], string | null] {
  if (!isObject(value)) {
    return [{}, 'must be an object'];
  }
  const { min, max } = value;
  const valid =
    typeof min === 'number' &&
    typeof max === 'number' &&
    min >= 1 &&
    max <= ZOOM_LIMIT &&
    min < max;
  return valid ? [{ min, max }, null] : [{}, `needs min and max, 1 <= min < max <= ${ZOOM_LIMIT}`];
}

function wholeNumber(value: unknown, min: number, max: number): string | null {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max
    ? null
    : `must be a whole number from ${min} to ${max}`;
}

function numberIn(value: unknown, min: number, max: number): string | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
    ? null
    : `must be a number from ${min} to ${max}`;
}

/** As the editor keeps it (sanitizeEmojis): each emoji once, 1 to 16 characters, at most 32; [] = images only. */
function emojiList(value: unknown): string | null {
  return Array.isArray(value) && sanitizeEmojis(value).length === value.length
    ? null
    : 'must be a list of at most 32 different emojis of 1 to 16 characters';
}

// plain objects only, so no values can come from a prototype
function isObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
