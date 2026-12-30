// Copied from demo-web-konva/src/testing by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
import {HttpClient, HttpErrorResponse, HttpHandler, HttpResponse} from '@angular/common/http';
import {Observable} from 'rxjs';

/**
 * TEST ONLY: an HttpClient that sends its requests to the global fetch(), so a test can answer them with
 * stubGlobal('fetch', ...). Cancelling the request (e.g. by a timeout) aborts the fetch.
 */
export function fetchHttpClient(): HttpClient {
  const handler: HttpHandler = {
    handle: req =>
      new Observable(subscriber => {
        const abort = new AbortController();
        fetch(req.urlWithParams, {signal: abort.signal}).then(
          async response => {
            if (!response.ok) {
              subscriber.error(new HttpErrorResponse({status: response.status, url: req.url}));
              return;
            }
            subscriber.next(new HttpResponse({body: await response.text(), status: 200, url: req.url}));
            subscriber.complete();
          },
          (error: unknown) => subscriber.error(error),
        );
        return () => abort.abort();
      }),
  };
  return new HttpClient(handler);
}
