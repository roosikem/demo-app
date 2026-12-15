// Downloads a small JSON file (stencils.json, face-frame-settings.json) with the app's HttpClient, so the app's
// interceptors (e.g. auth or tenant headers) and the proxy apply as for every other request. The timeout covers the
// whole download, so a stalled response cannot keep the editor waiting; the size is checked after the download (an
// answer from the app's own server, bounded by that timeout) and a larger file is not used. The answer must come from
// the page's own origin, also after an interceptor or a redirect.
import {HttpClient, HttpContext, HttpContextToken, HttpErrorResponse} from '@angular/common/http';
import {firstValueFrom, timeout, TimeoutError} from 'rxjs';

/**
 * Set on every request of the editor, so an app interceptor can recognise them, e.g. to skip its error toast: a
 * missing face-frame-settings.json is normal, the editor then keeps its defaults.
 *   if (req.context.get(FACE_FRAME_REQUEST)) { return next(req); }
 */
export const FACE_FRAME_REQUEST = new HttpContextToken<boolean>(() => false);

/** both files are a few KB; this leaves plenty of room */
const MAX_JSON_BYTES = 256 * 1024;

export interface LoadedJson {
  data: unknown;
  /** the URL that answered (after interceptors and redirects), for resolving relative paths in the file */
  url: string;
}

/** Thrown for an HTTP status; 0 means no answer (network error, blocked, cancelled). */
export class JsonLoadError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function getJson(
  http: HttpClient,
  url: string,
  timeoutMs: number,
  what: string,
): Promise<LoadedJson> {
  let body: unknown;
  let answeredBy: string;
  try {
    // timeout() unsubscribes, which cancels the request
    const response = await firstValueFrom(
      http
        .get(url, {
          responseType: 'text',
          observe: 'response',
          context: new HttpContext().set(FACE_FRAME_REQUEST, true),
        })
        .pipe(timeout(timeoutMs)),
    );
    body = response.body;
    // an empty response URL falls back to the requested one too
    answeredBy = new URL(response.url ? response.url : url, document.baseURI).href;
  } catch (e) {
    if (e instanceof HttpErrorResponse) {
      throw new JsonLoadError(
        e.status === 0 ? `${what}: no answer (network error)` : `${what}: HTTP ${e.status}`,
        e.status,
      );
    }
    if (e instanceof TimeoutError) {
      throw new JsonLoadError(`${what}: no answer within ${timeoutMs} ms`, 0);
    }
    throw e;
  }
  if (new URL(answeredBy).origin !== location.origin) {
    throw new Error(`${what}: answered by another origin`);
  }
  // an interceptor may already have parsed the body: the same size limit, measured as JSON text
  if (typeof body === 'object' && body !== null) {
    let length: number;
    try {
      length = JSON.stringify(body).length;
    } catch {
      // e.g. a cycle or a BigInt: not JSON data
      throw new Error(`${what}: not JSON data`);
    }
    if (length > MAX_JSON_BYTES) {
      throw new Error(`${what}: larger than ${MAX_JSON_BYTES} bytes`);
    }
    return {data: body, url: answeredBy};
  }
  if (typeof body !== 'string' || body === '') {
    throw new Error(`${what}: empty response`);
  }
  if (body.length > MAX_JSON_BYTES) {
    throw new Error(`${what}: larger than ${MAX_JSON_BYTES} bytes`);
  }
  return {data: JSON.parse(body) as unknown, url: answeredBy};
}
