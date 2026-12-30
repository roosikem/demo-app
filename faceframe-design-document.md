# FaceFrame: design document

FaceFrame lets a user put a frame around their profile photo on the "Update profile picture" page. The user can
design their own ring (colours, texts, badge, stickers) or pick a premade stencil, then save the framed photo as
profile picture or download it. Premade stencils, stickers and editor settings come from PostgreSQL; the editor
texts come from the translation table.

Related documents:

| Document | Content |
|---|---|
| `faceframe-database-design.md` | tables, import, refresh, error handling in detail |
| `faceframe-translation-texts.md` | all translation keys and how they reach the editor |
| `solution-approach-faceframe.md` | the original approach and POC results |
| `decision-own-canvas-vs-konva.md`, `comparison-canvas2d-vs-konva.md` | why Konva, and the differences |
| `demo-web-konva/demo-align-konva/README.md` | copy-ready files and integration checklist |
| `demo-web/demo-align/README.md` | options, settings, outputs (same for both editors) |
| `docs/db/03_face_frame.sql`, `04_face_frame_i18n_en.sql` | SQL for the DBA |

## 1. Goals and scope

- Optional: with the switch off, the photo page works exactly as before.
- One reusable Angular component (`app-face-frame-editor`), configured by the page; no NgRx or backend dependency
  inside the component.
- Stencils, stickers and settings maintained centrally (database), live after a refresh, without a web release.
- New settings or feature flags need no backend change (settings are passed through as JSON).
- Works with the project's constraints: Angular 20.3, TypeScript 5.9, `lib: ES2016`, Jakarta EE 10 on EAP 8.1,
  PostgreSQL, the app's `HttpClient` (interceptors and proxy apply).

Not in scope: an admin page or write endpoint for stencils (rows are maintained with SQL), server-side rendering of
the framed photo, the photo upload endpoint itself (existing, `photoStore.upload`).

## 2. System context

```mermaid
flowchart LR
    user([User<br/>browser])
    dba([DBA])
    sched([Scheduler<br/>not part of this code])

    subgraph web[Angular web app]
        page[Photo page<br/>photo.component]
        editor[FaceFrame editor<br/>Konva, lazy loaded]
    end

    subgraph eap[EAP 8.1 - Jakarta EE 10]
        rest[demo-rest<br/>StencilResource]
        ejb[demo-ejb<br/>faceframe package]
        i18n[Translation endpoint<br/>existing]
        upload[Photo upload endpoint<br/>existing]
    end

    db[(PostgreSQL<br/>profilecomp_obj)]

    user --> page
    page --> editor
    editor -- "GET stencils.json, settings, PNGs<br/>(HttpClient)" --> rest
    page -- "GET translations" --> i18n
    page -- "upload framed photo" --> upload
    rest --> ejb
    ejb -- "JPA / native query" --> db
    i18n --> db
    dba -- "SQL import<br/>face-frame-to-sql.mjs" --> db
    sched -- "refresh()" --> ejb
```

## 3. Architecture overview

```mermaid
flowchart TB
    subgraph browser[Browser]
        direction TB
        subgraph host[Photo page - host code]
            pc[photo.component.ts / .html<br/>switch, @defer, save]
            texts[face-frame-texts.ts<br/>faceFrameKey → FACE_FRAME_*_TXT]
            tr[ngx-translate<br/>onLangChange + onTranslationChange]
            store[NgRx photoStore<br/>upload]
        end
        subgraph ff[face-frame/ - the editor]
            comp[editor/<br/>FaceFrameEditorComponent]
            cfg[config/<br/>options, settings, manifest, json-http]
            scene[scene/<br/>Konva stage, ring, badge, stickers, export]
            layout[layout/<br/>geometry, text and badge placement]
            models[models/ stencils/ stickers/<br/>saved state, checks]
        end
        http[Angular HttpClient<br/>app interceptors, proxy]
    end

    subgraph server[EAP 8.1]
        subgraph restm[demo-rest]
            res[StencilResource<br/>GET/HEAD, ETag, 304, Cache-Control]
        end
        subgraph ejbm[demo-ejb: com.demo.ejb.faceframe]
            job[cache/StencilRefreshJob<br/>@Singleton @Startup]
            cache[cache/StencilCache<br/>@ApplicationScoped]
            svc[service/FaceFrameService]
            repoS[repository/FaceFrameStencilRepository]
            repoT[repository/FaceFrameSettingRepository]
            val[validator/<br/>StencilValidator, StencilImage, StencilSettings]
            rec[record/<br/>StencilFile, StencilData, StencilList,<br/>StencilEntry]
            ent[entity/FaceFrameStencil]
        end
    end

    subgraph pg[PostgreSQL: profilecomp_obj]
        t1[(face_frame_stencil<br/>+ face_frame_stencil_seq)]
        t2[(face_frame_setting)]
        t3[(profile_i18n)]
    end

    pc --> comp
    pc --> texts --> tr
    pc --> store
    comp --> cfg --> http
    comp --> scene --> layout
    comp --> models
    http --> res
    res --> cache
    job --> svc --> repoS --> ent --> t1
    svc --> repoT --> t2
    svc --> val
    svc --> rec
    job --> cache
    tr -. "existing translation endpoint" .-> t3
```

### Layers and responsibilities

| Layer | Part | Responsibility |
|---|---|---|
| Host page | `photo.component.ts` | switch "personalize your photo", loads the editor with `@defer`, passes options and texts, on Save exports 300 px PNG (`UPLOAD_SIZE`, `UPLOAD_FORMAT`) and dispatches `photoStore.upload` |
| Host page | `face-frame-texts.ts` | maps every editor text to a key `FACE_FRAME_<GROUP>_<NAME>_TXT`; translations re-applied on language or translation change |
| Editor | `editor/` | Angular component and panel; state of badge, texts, stickers, stencil finder; `server-sources.ts` loads server files |
| Editor | `config/` | merges options (defaults < `provideFaceFrame()` < `[options]` < server settings), checks settings and manifest; `json-http.ts` does every JSON request |
| Editor | `scene/` | Konva only: frame nodes, ring texts, badge, stickers, interaction layer, export, thumbnails |
| Editor | `layout/` | no Konva: geometry, text measuring, placement rules, contrast |
| Editor | `models/`, `stencils/`, `stickers/` | saved design (own JSON, never Konva JSON), validation of restored state |
| REST | `StencilResource` | answers only from the cache: bytes unchanged, ETag, 304/412, `nosniff`, JSON revalidated, images cached 1 day |
| EJB | `StencilRefreshJob` | first load at start, `refresh()` for a scheduler; one load at a time, a parallel call is skipped |
| EJB | `StencilCache` | holds the current `StencilData`; replaced as a whole |
| EJB | `FaceFrameService` | reads rows, checks them, builds `stencils.json` with JSON-B, takes the settings JSON as built by PostgreSQL |
| EJB | `validator/` | ids, texts (`StencilValidator`), PNG checks (`StencilImage`), settings size 16 KB (`StencilSettings`) |
| EJB | `record/` | immutable records; `StencilFile` = bytes + content type + ETag (SHA-256) |
| Database | `face_frame_stencil`, `face_frame_setting` | stencil and sticker rows with images; one row per top-level setting |

## 4. Main flows

### 4.1 Load at start and refresh (server)

```mermaid
sequenceDiagram
    autonumber
    participant S as Scheduler / @PostConstruct
    participant J as StencilRefreshJob
    participant F as FaceFrameService
    participant R as Repositories
    participant DB as PostgreSQL
    participant C as StencilCache

    S->>J: refresh()
    alt another refresh is running
        J-->>S: skipped (WARNING with start time)
    else
        J->>F: load(previous settings)
        F->>R: findActive("stencil", 201), findActive("sticker", 101)
        R->>DB: select ... where active and kind = ? order by sort_order, id
        DB-->>R: rows with images
        F->>F: check id, texts, PNG, a bad row is left out (WARNING with id)
        F->>F: JSON-B: StencilList → stencils.json
        F->>R: findAllAsJson()
        R->>DB: select jsonb_strip_nulls(jsonb_object_agg(name, value))
        DB-->>R: settings JSON text (or null)
        F->>F: size ≤ 16 KB, else none, a DB error keeps the previous
        F-->>J: StencilData (stencils, settings, images)
        J->>C: store(data) - replaces all at once
    end
```

A database error keeps the data already loaded. Each server has its own cache, so the scheduler calls `refresh()`
on every server.

### 4.2 Open the editor (browser)

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant P as Photo page
    participant E as FaceFrame editor
    participant H as HttpClient + interceptors
    participant API as StencilResource
    participant T as Translations

    U->>P: choose and crop photo
    U->>P: switch "personalize your photo" on
    P->>E: @defer loads the editor chunk (with Konva)
    P->>T: texts via ngx-translate (FACE_FRAME_*_TXT)
    P->>E: [source], [options] with labels
    E->>H: GET face-frame-settings.json (context FACE_FRAME_REQUEST)
    H->>API: request (ETag / If-None-Match)
    API-->>E: 200 JSON ({} if none = editor's own settings)
    E->>H: GET stencils.json
    API-->>E: list of stencils and stickers (ids as text)
    E->>E: check size (256 KB), origin, content; merge settings
    E->>H: GET image/<id>.png (on demand)
    API-->>E: PNG (cached 1 day)
    E-->>P: ready
```

### 4.3 Save the framed photo

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant P as Photo page
    participant E as FaceFrame editor
    participant N as NgRx photoStore
    participant UP as Upload endpoint (existing)

    U->>E: design frame / pick stencil
    U->>P: Save
    alt switch on
        P->>E: exportImage(300, 'image/png')
        E-->>P: Blob (framed photo)
    else switch off
        P->>P: cropped photo as before
    end
    P->>N: upload({photo})
    N->>UP: POST photo
```

The upload size and format are fixed by the page, never by a server setting.

### 4.4 Maintaining stencils (DBA)

```mermaid
flowchart LR
    folder[Stencil folder<br/>PNGs] --> s1[face-frame-stencils.mjs<br/>checks images, writes stencils.json]
    s1 --> s2[face-frame-to-sql.mjs<br/>checks texts, writes SQL]
    s2 --> sql[face-frame-data.sql<br/>one transaction, table lock,<br/>update by kind + label, else insert]
    sql --> db[(face_frame_stencil<br/>face_frame_setting)]
    db --> r["next refresh()"] --> live[visible after page reload]
```

## 5. Data model

```mermaid
erDiagram
    face_frame_stencil {
        bigint id PK "nextval(face_frame_stencil_seq)"
        varchar kind "stencil | sticker"
        varchar label
        varchar category "stencils only"
        varchar tags "comma separated"
        bytea image "PNG, max 1 MB"
        varchar content_type "image/png"
        integer sort_order
        boolean active
        timestamp updated_on
        varchar updated_by
    }
    face_frame_setting {
        varchar name PK "top-level setting"
        jsonb value
        timestamp updated_on
        varchar updated_by
    }
    profile_i18n {
        varchar key PK "FACE_FRAME_*_TXT"
        varchar language PK
        varchar translation
    }
```

The tables are independent (no foreign keys). Column details, checks and grants: `faceframe-database-design.md`.

### Served files

| Request | Content | Cache |
|---|---|---|
| `GET /api/face-frame/stencils/stencils.json` | active stencils and stickers (`version`, ids as text) | revalidated with ETag |
| `GET /api/face-frame/stencils/face-frame-settings.json` | settings as built by PostgreSQL; `{}` if there are none | revalidated with ETag |
| `GET /api/face-frame/stencils/image/<id>.png` | stencil or sticker image (the list in `stencils.json` says which) | 1 day |

### Settings (passthrough)

One row per top-level key of `face-frame-settings.json` (`features`, `download`, `previewSize`, ...). PostgreSQL
combines the rows into one JSON object; Java does not parse it, only limits its size. The editor ignores unknown
settings and uses its own value for a wrong one. So a new setting or flag is a row plus editor support, no
backend change. Feature flags (all in `features`): `customTab`, `stencilsTab`, `badge`, `photoControls`,
`chatPreview`, `contrastWarning`, `download`, `showInPhoto`, `stencilSearch`, `stencilCategories`,
`stencilDropdown`, `stickers` (off), `badgeMove`, `textMove`, `stencilCreationAllowed` (off).

## 6. Key design decisions

| Decision | Reason |
|---|---|
| Konva for the editor, loaded with `@defer` | drag, transform and hit areas for badge, texts and stickers; none of it in the first download |
| Saved design is own JSON, not Konva JSON | Canvas 2D and Konva can read each other's designs; restored state is validated |
| Database instead of the stencil zip | central maintenance, live after refresh, no file store |
| In-memory cache per server, refreshed by a scheduler | requests never touch the database; DB down = old data still served |
| `bigint` id from a sequence, sent as text | stable ids for saved designs; image name = id |
| Settings as JSON passthrough built by PostgreSQL | new settings without Java changes; one query |
| Records + JSON-B for `stencils.json` (no mapper class) | small, immutable, standard Jakarta EE |
| ETag from the exact bytes, bytes sent unchanged | correct 304s, ETag changes only when the content does |
| Angular `HttpClient` for all editor requests | interceptors (auth, headers) and proxy apply; `FACE_FRAME_REQUEST` lets an error interceptor skip them |
| Translation keys without company prefix in the UI | the backend handles the prefix; keys are `FACE_FRAME_*_TXT` |
| No query timeout on the refresh | requested; a lock only delays the refresh, the old data is served meanwhile |

## 7. Security model

- The editor settings (feature flags, limits) shape the user experience. They are not an access control: a user can
  change them in their own browser (developer tools) and only changes their own editor and photo.
- Nothing the browser changes reaches other users: settings and stencils are read-only for the browser and
  maintained by the DBA; "Download as stencil" only saves a file on the user's computer.
- Enforced on the server: stencil and sticker rows (ids, texts without control or direction characters or `< >`,
  PNG signature, size and dimensions), the settings size (16 KB), the limits (200 stencils, 100 stickers, 1 MB per
  image, 50 MB in all), and the photo upload (file type, size, dimensions; this check is in the existing upload
  endpoint and must be confirmed there).
- Enforced in the browser (defence in depth): JSON size 256 KB, same origin for the JSON answers, stencil and
  sticker data checked before use, image hosts allowed by list, photo pixel limit, export size and file name limited.
- REST answers: `X-Content-Type-Options: nosniff`, fixed content types. Images only at `image/<number>.png` (JAX-RS
  answers 404 for any other path), and only ids from the cache are served (no file system or database access per
  request).
- The import script refuses unsafe texts and writes SQL that is safe with `standard_conforming_strings` on or off
  (random dollar quote tag, `E''` for backslashes, NUL refused).
- If a feature becomes a company rule, it is enforced on the server (the server checks the design and draws the
  saved photo), not by the flag.

## 8. Error handling

| Situation | Behaviour |
|---|---|
| Bad stencil or sticker row | left out, WARNING with id; the other rows are served |
| More rows than the limit | the rows after the limit are not read, WARNING |
| Settings larger than 16 KB | no settings served, WARNING; the editor uses its own |
| Settings query fails | previous settings stay, WARNING |
| Database down at start | application starts, editor has no server stencils; next refresh tries again |
| Refresh while one runs | skipped, WARNING with the start time of the running one |
| Settings or manifest request fails in the browser | editor uses its own settings / built-in stencils; only a 404 settings answer is remembered |
| Translations change after start | texts re-applied (`onLangChange` + `onTranslationChange`) |

## 9. Deployment and configuration

- Database: DBA runs `03_face_frame.sql` (tables, sequence, grants, triggers), then the import SQL and
  `04_face_frame_i18n_en.sql`.
- Backend: `demo-ejb` (faceframe package, persistence unit `profilecompPU`, `hibernate.default_schema`
  for `{h-schema}`), `demo-rest` (`StencilResource`). JSON-B and JSON-P are provided by EAP.
- Scheduler: calls `StencilRefreshJob.refresh()` on every server (not part of this code).
- Frontend: copy `face-frame/` and the host files (see the README checklist), `npm install konva@10.11.0
  --save-exact`, `provideHttpClient()` and `provideFaceFrame` from the light entry in `app.config.ts`.

## 10. Testing

| Level | What | Where |
|---|---|---|
| ES2016 check | every copy-ready file compiles with `lib: ES2016`, strict and loose | `ci/faceframe/check-es2016.sh` |
| Unit (frontend) | options, settings, manifest, json-http, layout, state | Vitest in `demo-web`, `demo-web-konva` |
| Unit (backend) | service, cache, refresh, records, validators, REST (304, 412, HEAD) | JUnit in `demo-ejb`, `demo-rest` |
| Import scripts | SQL literals, texts, settings names | `docs/db/*.test.mjs` |
| API on EAP + DB | served files, limits, refresh, locks | `ci/faceframe/check-api.py`, `check-refresh.py` |
| Browser (e2e) | drawing, dragging, stickers, labels, settings, download | `demo-web-konva/e2e/` |

## 11. Limits

| Limit | Value |
|---|---|
| Stencils / stickers | 200 / 100 |
| Image | PNG, 1 MB; stencil 1024 x 1024; sticker square 128 to 1024 px |
| All images | 50 MB |
| Settings | 16 KB (server), JSON answers 256 KB (browser) |
| Label / category / tag | 40 / 30 / 30 characters, max. 10 tags |
| Upload | 300 px PNG (page constants) |
| Download | 1024 px, PNG or JPEG (settings) |

## 12. Open points

- Confirm the checks of the existing photo upload endpoint (type, size, dimensions).
- Scheduler for `refresh()` on every server.
- Grants: the application user needs `select` only.
- Saved designs from before the switch to numeric ids need a one-time id mapping.
- Optional: server-side check or rendering of the design if a feature becomes a company rule.
