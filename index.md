# FaceFrame

FaceFrame lets a user put a frame around their profile photo: a coloured ring with text, a badge, stickers, or a
ready-made stencil. The user sees a live preview and saves the framed photo as their new profile photo.

## How the user customizes a photo

1. Upload a photo on the photo page.
2. Switch on **"Would you like to personalize your photo with a custom frame?"**. The editor opens.
3. Adjust the photo: drag to move, scroll or slider to zoom, rotate.
4. Pick a frame:
    - **Customized circle**: choose ring style and colour, add text on top and bottom, add a badge.
    - **Premade stencils**: pick a ready-made frame from the list.
5. Check the preview, then **Save**. The framed photo becomes the profile photo.

## UI architecture

```mermaid
flowchart TB
    subgraph page[Photo page - host app]
        pc[Photo component<br/>switch, save]
        tx[face-frame-texts.ts<br/>translated texts]
    end
    subgraph ed[FaceFrame editor - loaded only when switched on]
        ui[Editor component<br/>panels and buttons]
        cfg[Config<br/>options + server settings]
        sc[Scene - Konva<br/>photo, ring, badge, stickers]
        lay[Layout<br/>text and badge placement]
    end
    api[REST API<br/>/api/face-frame/stencils/...]
    db[(PostgreSQL<br/>stencils, stickers, settings)]

    pc --> ui
    tx --> ui
    ui --> cfg
    ui --> sc --> lay
    cfg -->|stencils.json, settings| api
    sc -->|stencil images| api
    api --> db
    pc -->|framed photo| up[Photo upload]
```

| Part | What it does |
|---|---|
| Photo component | Shows the switch, loads the editor, saves the framed photo |
| face-frame-texts.ts | Gives the editor its texts in the user's language |
| Editor component | The panels: photo controls, ring, text, badge, stencils, stickers |
| Config | Merges the app options with the settings from the server |
| Scene (Konva) | Draws the photo and frame, handles drag, zoom, rotate, export |
| Layout | Keeps texts and badge in the right place on the ring |
| REST API | Serves the stencil list, images and settings from a cache |
| PostgreSQL | Stores stencils, stickers and settings |

## Features

### On by default

| Feature | Flag | What the user gets |
|---|---|---|
| Customized circle | `customTab` | Build your own ring: style, colour, width, font |
| Premade stencils | `stencilsTab` | Pick a ready-made frame |
| Badge | `badge` | A small round or diagonal label with text and icon |
| Photo controls | `photoControls` | Zoom, rotate, move and reset the photo |
| Chat preview | `chatPreview` | Small preview "as shown in chats" |
| Contrast warning | `contrastWarning` | Warns when text is hard to read on the ring colour |
| Download | `download` | Download the framed photo as PNG or JPEG |
| Show in my photo | `showInPhoto` | Shows the framed result on the photo page |
| Stencil search | `stencilSearch` | Search stencils by name or tag |
| Stencil categories | `stencilCategories` | Filter stencils by category |
| Stencil dropdown | `stencilDropdown` | Jump to a stencil from a list |
| Move badge | `badgeMove` | Drag the round badge to another place on the ring |
| Move text | `textMove` | Drag the ring texts along the ring |

### Off by default

| Feature | Flag | What the user gets |
|---|---|---|
| Stickers | `stickers` | Add emoji or image stickers on the photo; move, resize, rotate |
| Download as stencil | `stencilCreationAllowed` | Download the frame without the photo, to use as a new stencil (for admins / designers) |

## How to enable or disable a feature

Every feature is a flag in `features`. There are two ways to set it.

**1. From the database (no deployment needed)**

One row per setting in `face_frame_setting`:

```sql
insert into profilecomp_obj.face_frame_setting (name, value)
values ('features', '{"stickers": true}'::jsonb)
on conflict (name) do update set value = excluded.value;
```

The server picks up the change on the next refresh or restart. Only the flags you list change; the others keep
their default. To turn a feature off, set it to `false`, for example `{"download": false}`.

**2. From the app code**

In the photo component options:

```ts
frameOptions = { features: { stickers: true, chatPreview: false } };
```

The server settings win over the app code.

## Other settings

Set the same way as the flags (database row or app options).

| Setting | Default | Meaning |
|---|---|---|
| `previewSize` | 320 | Preview size in px |
| `zoom` | `{min: 1, max: 3}` | Zoom range of the photo |
| `download` | 1024 px, PNG + JPEG | Size, formats and file name of the download |
| `export` | 300 px PNG | Size and format of the saved photo |
| `minWindowWidth` | 1024 | Below this width the user is asked to make the window bigger |
| `minContrast` | 3 | Contrast level for the warning |
| `textMaxLength` / `badgeLineMaxLength` | built-in | Max length of ring text and badge lines |
| `badgeMovement` | inside frame: yes, over text: allowed | Where a moved badge may go |
| `stickerEmojis` | built-in list | Emojis offered as stickers; `[]` = image stickers only |
| `fonts` | `FONTS` (generic fonts, `stencils/stencils.ts`) | The font list; add the app's fonts after the built-in ones, e.g. `[...FONTS, 'Calibri, sans-serif', '"Brand Slab", serif']`: a system font is used where it is installed (else the fallback), a brand font needs its `@font-face` in the app's own styles (downloaded when the text is drawn with it). Import `FONTS` from `app/face-frame/stencils/stencils`, not from the index, so Konva stays out of the first download |

## For developers

- **Lazy loading**: the editor and Konva load only when the user switches the frame on. Keep imports from
  `face-frame/provide-face-frame`, never from the `face-frame` index, or the editor lands in the first download.
  `ci/faceframe/check-lazy.sh` checks this.
- **Settings order**: built-in defaults < `provideFaceFrame()` < `[options]` < server settings. A wrong server
  value is ignored and the app value stays.
- **New setting**: add a row in `face_frame_setting` plus support in the editor. No backend change.
- **New stencil or sticker**: add the PNG and run `docs/db/face-frame-to-sql.mjs`; the SQL inserts the rows.
- **Images**: one endpoint, `GET /api/face-frame/stencils/image/<id>.png`. Other paths answer 404.
- **Texts**: every UI text has a translation key in `face-frame-texts.ts`.
- **Security**: feature flags only hide UI. Real limits (photo type, size) must be checked on the server.
- **Browser support**: copy-ready files must compile with ES2016 (`ci/faceframe/check-es2016.sh`).
- **Errors**: the editor reports load and export errors through the `frameError` output.
