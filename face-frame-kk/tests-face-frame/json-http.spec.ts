// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
// The editor loads its JSON files with the app's HttpClient: the app's interceptors run (e.g. an auth or tenant
// header), relative URLs stay relative (an interceptor or the proxy may complete them), and the answer must come
// from the page's origin.
import {
  HttpClient,
  HttpInterceptorFn,
  HttpResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';
import {map} from 'rxjs';

import {tickAsync} from './jasmine-clock';
import {loadSettings} from '../config/face-frame-settings';
import {FACE_FRAME_REQUEST} from '../config/json-http';
import {loadStencilManifest} from '../config/stencil-manifest';

let n = 0;
// the loaders cache per URL: every test uses its own
const settingsUrl = () => `/api/face-frame/stencils/http-${n++}/face-frame-settings.json`;
const manifestUrl = () => `/api/face-frame/stencils/http-${n++}/stencils.json`;
const MANIFEST = JSON.stringify({stencils: [{id: 'img-ring', file: 'ring.png', label: 'Ring'}]});

function setup(...interceptors: HttpInterceptorFn[]) {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(withInterceptors(interceptors)), provideHttpClientTesting()],
  });
  return {http: TestBed.inject(HttpClient), backend: TestBed.inject(HttpTestingController)};
}

afterEach(() => jasmine.clock().uninstall());

describe('loading with the app HttpClient', () => {
  it('runs the app interceptors and marks the requests with FACE_FRAME_REQUEST', async () => {
    const seen: boolean[] = [];
    const {http, backend} = setup((req, next) => {
      seen.push(req.context.get(FACE_FRAME_REQUEST));
      return next(req.clone({setHeaders: {'X-Tenant': 'APPLE'}}));
    });
    const sUrl = settingsUrl();
    const settings = loadSettings(http, sUrl);
    const sReq = backend.expectOne(sUrl);
    expect(sReq.request.headers.get('X-Tenant')).toBe('APPLE');
    sReq.flush('{"features":{"stickers":false}}');
    await expectAsync(settings).toBeResolvedTo({features: {stickers: false}});

    const mUrl = manifestUrl();
    const manifest = loadStencilManifest(http, mUrl);
    const mReq = backend.expectOne(mUrl);
    expect(mReq.request.headers.get('X-Tenant')).toBe('APPLE');
    mReq.flush(MANIFEST);
    expect((await manifest).stencils.map(s => s.id)).toEqual(['img-ring']);
    expect(seen).toEqual([true, true]);
    backend.verify();
  });

  it('resolves the image paths against the URL an interceptor completed', async () => {
    const {http, backend} = setup((req, next) => next(req.clone({url: `/ctx/rest${req.url}`})));
    const url = manifestUrl();
    const manifest = loadStencilManifest(http, url);
    backend.expectOne(`/ctx/rest${url}`).flush(MANIFEST);
    const image = (await manifest).stencils[0].config as {image: string};
    expect(image.image).toBe(new URL(`/ctx/rest${url.replace('stencils.json', 'ring.png')}`, document.baseURI).href);
  });

  it('refuses an answer from another origin (interceptor or redirect)', async () => {
    const {http, backend} = setup((req, next) => next(req.clone({url: `https://api.example.org${req.url}`})));
    const url = manifestUrl();
    const manifest = loadStencilManifest(http, url);
    backend.expectOne(`https://api.example.org${url}`).flush(MANIFEST);
    await expectAsync(manifest).toBeRejectedWithError(/another origin/);
  });

  it('takes a body an interceptor has already parsed', async () => {
    const {http, backend} = setup((req, next) =>
      next(req).pipe(
        map(e => (e instanceof HttpResponse ? e.clone({body: JSON.parse(e.body as string) as unknown}) : e)),
      ),
    );
    const url = settingsUrl();
    const settings = loadSettings(http, url);
    backend.expectOne(url).flush('{"previewSize":300}');
    await expectAsync(settings).toBeResolvedTo({previewSize: 300});
  });

  it('refuses a too large body an interceptor has already parsed', async () => {
    const {http, backend} = setup((req, next) =>
      next(req).pipe(
        map(e => (e instanceof HttpResponse ? e.clone({body: JSON.parse(e.body as string) as unknown}) : e)),
      ),
    );
    const url = settingsUrl();
    const settings = loadSettings(http, url);
    backend.expectOne(url).flush(JSON.stringify({a: 'x'.repeat(300 * 1024)}));
    await expectAsync(settings).toBeRejectedWithError(/larger than/);
  });

  it('reports HTTP errors, no answer and an empty body', async () => {
    const {http, backend} = setup();
    const u401 = settingsUrl();
    const s401 = loadSettings(http, u401);
    backend.expectOne(u401).flush('no access', {status: 401, statusText: 'Unauthorized'});
    await expectAsync(s401).toBeRejectedWithError(/settings: HTTP 401/);

    const u0 = manifestUrl();
    const m0 = loadStencilManifest(http, u0);
    backend.expectOne(u0).error(new ProgressEvent('error'));
    await expectAsync(m0).toBeRejectedWithError(/stencil manifest: no answer \(network error\)/);

    const uEmpty = settingsUrl();
    const empty = loadSettings(http, uEmpty);
    backend.expectOne(uEmpty).flush('', {status: 204, statusText: 'No Content'});
    await expectAsync(empty).toBeRejectedWithError(/settings: empty response/);
  });

  it('keeps a missing settings file (404) for the page, tries other failures again', async () => {
    const {http, backend} = setup();
    const missing = settingsUrl();
    const first = loadSettings(http, missing);
    backend.expectOne(missing).flush('', {status: 404, statusText: 'Not Found'});
    await expectAsync(first).toBeRejectedWithError(/HTTP 404/);
    await expectAsync(loadSettings(http, missing)).toBeRejectedWithError(/HTTP 404/);
    backend.expectNone(missing);

    const flaky = settingsUrl();
    const failed = loadSettings(http, flaky);
    backend.expectOne(flaky).flush('', {status: 503, statusText: 'Unavailable'});
    await expectAsync(failed).toBeRejectedWithError(/HTTP 503/);
    const again = loadSettings(http, flaky);
    backend.expectOne(flaky).flush('{"previewSize":300}');
    await expectAsync(again).toBeResolvedTo({previewSize: 300});
  });

  it('cancels the request after 5 s (settings) and 10 s (stencil list)', async () => {
    jasmine.clock().install();
    const {http, backend} = setup();
    const sUrl = settingsUrl();
    const settings = loadSettings(http, sUrl);
    const sCheck = expectAsync(settings).toBeRejectedWithError(/settings: no answer within 5000 ms/);
    const sReq = backend.expectOne(sUrl);
    await tickAsync(5000);
    await sCheck;
    expect(sReq.cancelled).toBe(true);

    const mUrl = manifestUrl();
    const manifest = loadStencilManifest(http, mUrl);
    const mCheck = expectAsync(manifest).toBeRejectedWithError(/stencil manifest: no answer within 10000 ms/);
    const mReq = backend.expectOne(mUrl);
    await tickAsync(9999);
    expect(mReq.cancelled).toBe(false);
    await tickAsync(1);
    await mCheck;
    expect(mReq.cancelled).toBe(true);
  });
});
