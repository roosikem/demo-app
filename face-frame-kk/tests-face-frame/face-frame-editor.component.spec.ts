// Generated from demo-web-konva/src by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
/* eslint-disable @typescript-eslint/dot-notation --
   the tests read protected members as obj['name'], which keeps their types;
   dot notation does not compile for protected members */
// Same component tests as the Canvas 2D editor (demo-web), run against the Konva editor. jsdom has no canvas: every
// test gets a recording 2D context unless it installs its own. Left out: the Canvas 2D pointer tests on the preview
// <canvas> (badge, text and sticker dragging); in Konva the stage handles the pointer, covered by badge-mover.spec,
// text-mover.spec, sticker-layer.spec and the browser checks.
import {HttpClient} from '@angular/common/http';
import {TestBed} from '@angular/core/testing';

import {fetchHttpClient} from './fetch-http-client';
import {stubGlobal, unstubAllGlobals} from './globals';
import {spyOnMethod} from './jasmine-spies';
import {recordingContext} from './recording-context';
import {TEST_STENCILS} from './test-stencils';
import {ColorPickerComponent} from '../color-picker/color-picker.component';
import {FaceFrameOptionsInput} from '../config/face-frame-options';
import {DEFAULT_LABELS} from '../config/frame-labels';
import {FaceFrameEditorComponent} from '../editor/face-frame-editor.component';
import {Sticker} from '../stickers/sticker.model';

beforeEach(() => {
  spyOnMethod(HTMLCanvasElement.prototype, 'getContext').and.callFake(
    () => recordingContext().ctx as never,
  );
});
// the editor loads its JSON files with HttpClient: here it goes to the global fetch(), which the tests replace
beforeEach(() => TestBed.configureTestingModule({providers: [{provide: HttpClient, useFactory: fetchHttpClient}]}));

describe('FaceFrameEditorComponent tabs (ngx-bootstrap)', () => {
  const create = (options: FaceFrameOptionsInput = {}) => {
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {minWindowWidth: 0, stencils: TEST_STENCILS, ...options});
    fixture.detectChanges();
    return fixture;
  };
  // the main tabs only (the ring style has its own tabs, inside the customized circle panel)
  const tabs = (el: HTMLElement) =>
    Array.from(el.querySelectorAll<HTMLElement>('.ff-tabset > ul > li > [role="tab"]'));
  const selected = (el: HTMLElement) => tabs(el).map(t => t.getAttribute('aria-selected'));

  it('shows a labelled tablist with both tabs, the customized circle first', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    const list = el.querySelector('tabset [role="tablist"]');
    expect(list?.getAttribute('aria-label')).toBe('Frame type');
    expect(list?.classList.contains('nav-tabs')).toBe(true);
    expect(tabs(el).map(t => t.textContent?.trim())).toEqual(['Customized circle', 'Premade stencils']);
    expect(selected(el)).toEqual(['true', 'false']);
    const panel = el.querySelector('[role="tabpanel"].active');
    expect(panel?.getAttribute('aria-labelledby')).toBe(tabs(el)[0].id);
    expect(tabs(el)[0].getAttribute('aria-controls')).toBe(panel?.id ?? '');
  });

  it('switches the panel and the state on a click', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    tabs(el)[1].click();
    fixture.detectChanges();
    expect(selected(el)).toEqual(['false', 'true']);
    expect(fixture.componentInstance['tab']()).toBe('stencils');
    expect(el.querySelector('.ff-finder')).not.toBeNull();
    expect(el.querySelector('.ff-panel [role="radiogroup"][aria-label="Ring style"]')).toBeNull();

    tabs(el)[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance['tab']()).toBe('custom');
    expect(el.querySelector('.ff-finder')).toBeNull();
  });

  it('follows a tab change made by the editor itself', () => {
    const fixture = create();
    fixture.componentInstance['selectTab']('stencils');
    fixture.detectChanges();
    expect(selected(fixture.nativeElement)).toEqual(['false', 'true']);
    expect(fixture.nativeElement.querySelector('.ff-finder')).not.toBeNull();
  });

  it('opens on the saved tab', () => {
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {minWindowWidth: 0, stencils: TEST_STENCILS});
    fixture.componentRef.setInput('state', {tab: 'stencils'});
    fixture.detectChanges();
    expect(selected(fixture.nativeElement)).toEqual(['false', 'true']);
    expect(fixture.nativeElement.querySelector('.ff-finder')).not.toBeNull();
  });

  it('selects a tab with Enter and moves the focus with the arrow keys', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    const key = (target: HTMLElement, init: KeyboardEventInit) =>
      target.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, cancelable: true, ...init}));

    tabs(el)[0].focus();
    key(tabs(el)[0], {key: 'ArrowRight', keyCode: 39});
    expect(document.activeElement).toBe(tabs(el)[1]);
    key(tabs(el)[1], {key: 'Enter', keyCode: 13});
    fixture.detectChanges();
    expect(fixture.componentInstance['tab']()).toBe('stencils');
    key(tabs(el)[1], {key: 'ArrowLeft', keyCode: 37});
    expect(document.activeElement).toBe(tabs(el)[0]);
  });

  it('shows the labels of the app, also after a language change', () => {
    const labels = (lang: string) => ({
      tabsLabel: `${lang} type`,
      tabCustom: `${lang} circle`,
      tabStencils: `${lang} premade`,
    });
    const fixture = create({labels: labels('de')});
    const el: HTMLElement = fixture.nativeElement;
    expect(tabs(el).map(t => t.textContent?.trim())).toEqual(['de circle', 'de premade']);
    expect(el.querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe('de type');

    fixture.componentRef.setInput('options', {minWindowWidth: 0, stencils: TEST_STENCILS, labels: labels('fr')});
    fixture.detectChanges();
    expect(tabs(el).map(t => t.textContent?.trim())).toEqual(['fr circle', 'fr premade']);
    expect(el.querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe('fr type');
  });

  it('shows no tablist when only one tab is on', () => {
    const el: HTMLElement = create({features: {stencilsTab: false}}).nativeElement;
    expect(el.querySelector('tabset.ff-tabset')).toBeNull();
    expect(el.querySelector('.ff-panel [role="radiogroup"][aria-label="Ring style"]')).not.toBeNull();
  });
});

describe('FaceFrameEditorComponent ring style radios and Bootstrap form controls', () => {
  const create = () => {
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {minWindowWidth: 0, stencils: TEST_STENCILS});
    fixture.detectChanges();
    return fixture;
  };
  // each option: a .form-check with a .form-check-input and its .form-check-label (label for = input id)
  const options = (group: Element | null) =>
    Array.from(group?.querySelectorAll('.form-check') ?? []).map(check => {
      const input = check.querySelector<HTMLInputElement>('input.form-check-input');
      const label = check.querySelector<HTMLLabelElement>('label.form-check-label');
      return {input, label, linked: !!input?.id && label?.htmlFor === input.id, text: label?.textContent?.trim()};
    });

  const ringGroup = (el: HTMLElement) =>
    el.querySelector<HTMLElement>('.ff-panel [role="radiogroup"][aria-label="Ring style"]');
  const ringRadios = (el: HTMLElement) =>
    Array.from(ringGroup(el)?.querySelectorAll<HTMLElement>('[role="radio"]') ?? []);
  const checked = (el: HTMLElement) => ringRadios(el).map(r => r.getAttribute('aria-checked'));
  // the colour picker or the palettes of the chosen style, right after the radios
  const ringPane = (el: HTMLElement) => ringGroup(el)?.nextElementSibling;

  it('shows the ring style as a radio group (ngx-bootstrap btnRadioGroup), the fields of the chosen style below', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    expect(ringGroup(el)).not.toBeNull();
    expect(ringRadios(el).map(r => r.textContent?.trim())).toEqual(['Solid', 'Gradient', 'Multicolour']);
    expect(checked(el)).toEqual(['true', 'false', 'false']);
    expect(ringPane(el)?.querySelector('app-color-picker')).not.toBeNull();
    expect(ringPane(el)?.querySelector('[aria-labelledby$="-palette"]')).toBeNull();

    ringRadios(el)[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance['custom']().ringStyle).toBe('gradient');
    expect(checked(el)).toEqual(['false', 'true', 'false']);
    expect(ringPane(el)?.querySelector('app-color-picker')).toBeNull();
    expect(ringPane(el)?.querySelector('[aria-labelledby$="-palette"]')).not.toBeNull();
    // the fields of every style stay below
    expect(el.querySelector('.ff-panel input[type="range"]')).not.toBeNull();
  });

  it('follows a ring style change made by the editor (reset frame)', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    fixture.componentInstance['patch']({ringStyle: 'segments'});
    fixture.detectChanges();
    expect(checked(el)).toEqual(['false', 'false', 'true']);
    fixture.componentInstance['resetCustom']();
    fixture.detectChanges();
    expect(checked(el)).toEqual(['true', 'false', 'false']);
  });

  it('selects with the arrow keys; only the checked radio is a Tab stop, not the group', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    const key = (target: HTMLElement, k: string, keyCode: number) =>
      target.dispatchEvent(new KeyboardEvent('keydown', {key: k, keyCode, bubbles: true, cancelable: true}));
    const tabStops = () => ringRadios(el).map(r => r.getAttribute('tabindex'));
    // the group is not a Tab stop: Shift+Tab from the checked radio would land on it and come back
    expect(ringGroup(el)?.getAttribute('tabindex')).toBe('-1');
    expect(tabStops()).toEqual(['0', '-1', '-1']);

    ringRadios(el)[0].focus();
    key(ringRadios(el)[0], 'ArrowLeft', 37);
    fixture.detectChanges();
    expect(fixture.componentInstance['custom']().ringStyle).toBe('segments');
    expect(document.activeElement).toBe(ringRadios(el)[2]);
    expect(tabStops()).toEqual(['-1', '-1', '0']);
    key(ringRadios(el)[2], 'ArrowRight', 39);
    fixture.detectChanges();
    expect(fixture.componentInstance['custom']().ringStyle).toBe('solid');
    expect(document.activeElement).toBe(ringRadios(el)[0]);
    expect(ringGroup(el)?.getAttribute('tabindex')).toBe('-1');
  });

  it('keeps the arrow keys of the main tabs inside the main tabs', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    const key = (target: HTMLElement, k: string, keyCode: number) =>
      target.dispatchEvent(new KeyboardEvent('keydown', {key: k, keyCode, bubbles: true, cancelable: true}));
    const main = Array.from(el.querySelectorAll<HTMLElement>('.ff-tabset > ul > li > [role="tab"]'));
    main[1].focus();
    key(main[1], 'ArrowRight', 39);
    expect(document.activeElement).toBe(main[0]);
    key(main[0], 'ArrowLeft', 37);
    expect(document.activeElement).toBe(main[1]);
    key(main[1], 'Home', 36);
    expect(document.activeElement).toBe(main[0]);
    expect(fixture.componentInstance['custom']().ringStyle).toBe('solid');
  });

  it('shows the white inner line as a checkbox that its label switches', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    const [line] = options(el.querySelector('.ff-panel')).filter(o => o.input?.type === 'checkbox');
    expect(line.linked).toBe(true);
    expect(line.text).toBe('White inner line');
    const before = fixture.componentInstance['custom']().innerLine;
    line.label?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance['custom']().innerLine).toBe(!before);
    expect(line.input?.checked).toBe(!before);
  });

  it('shows the download formats as inline radios next to the button', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    const group = el.querySelector('.ff-export .ff-radios[role="radiogroup"]');
    const formats = options(group);
    expect(formats.map(o => o.text)).toEqual(['PNG', 'JPG']);
    expect(formats.every(o => o.linked)).toBe(true);
    expect(formats.map(o => o.input?.checked)).toEqual([true, false]);

    formats[1].label?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance['format']()).toBe('image/jpeg');
  });
});

describe('FaceFrameEditorComponent reactive form fields (ReactiveFormsModule)', () => {
  const create = (state?: object) => {
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {minWindowWidth: 0, stencils: TEST_STENCILS});
    if (state) {
      fixture.componentRef.setInput('state', state);
    }
    fixture.detectChanges();
    return fixture;
  };
  const field = <T extends HTMLElement = HTMLInputElement>(
    fixture: {nativeElement: HTMLElement; componentInstance: FaceFrameEditorComponent},
    suffix: string,
  ) => fixture.nativeElement.querySelector(`#${fixture.componentInstance['uid']}-${suffix}`) as T;
  const type = (target: HTMLInputElement | HTMLSelectElement, value: string, event = 'input') => {
    target.value = value;
    target.dispatchEvent(new Event(event));
  };

  it('puts an edit in a field into the state, field by field', () => {
    const fixture = create();
    const changes: unknown[] = [];
    fixture.componentInstance.state.subscribe(st => changes.push(st?.custom?.topText));
    type(field(fixture, 'top'), 'Hello');
    type(field<HTMLSelectElement>(fixture, 'badge'), 'bubble', 'change');
    fixture.detectChanges();
    type(field(fixture, 'b1'), 'Line one');
    type(field(fixture, 'width'), '20');
    field(fixture, 'inner-line').click();
    fixture.detectChanges();
    const c = fixture.componentInstance['custom']();
    expect(c.topText).toBe('Hello');
    expect(c.badge).toBe('bubble');
    expect(c.badgeLine1).toBe('Line one');
    expect(c.ringWidth).toBe(20);
    expect(c.innerLine).toBe(true);
    expect(changes).toContain('Hello');
  });

  it('shows a saved design in the fields, also a badge size above the range default of 100', () => {
    const fixture = create({
      custom: {topText: 'Saved', badge: 'bubble', badgeLine1: 'One', badgeSize: 120, ringWidth: 20},
    });
    expect(field(fixture, 'top').value).toBe('Saved');
    expect(field<HTMLSelectElement>(fixture, 'badge').value).toBe('bubble');
    expect(field(fixture, 'b1').value).toBe('One');
    expect(field(fixture, 'badge-size').value).toBe('120');
    expect(field(fixture, 'width').value).toBe('20');
    const form = fixture.componentInstance['form'];
    expect(form.custom.controls.topText.value).toBe('Saved');
    expect(form.custom.controls.badgeSize.value).toBe(120);
  });

  it('writes a change made by the editor (reset frame) back into the fields without an edit of its own', () => {
    const fixture = create();
    type(field(fixture, 'top'), 'Changed');
    fixture.detectChanges();
    const defaultTop = fixture.componentInstance['opts']().defaultCustom.topText;
    const patch = spyOnMethod(fixture.componentInstance as never, 'patch').and.callThrough();
    fixture.componentInstance['resetCustom']();
    fixture.detectChanges();
    expect(field(fixture, 'top').value).toBe(defaultTop);
    expect(fixture.componentInstance['form'].custom.controls.topText.value).toBe(defaultTop);
    // the reset is not reported back as an edit of every field
    expect(patch).not.toHaveBeenCalled();
  });

  it('keeps zoom and rotation disabled until a photo is loaded', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    const zoom = el.querySelector<HTMLInputElement>(`input[aria-label="${DEFAULT_LABELS.zoom}"]`);
    const rotation = el.querySelector<HTMLInputElement>(`input[aria-label="${DEFAULT_LABELS.rotation}"]`);
    expect(zoom?.disabled).toBe(true);
    expect(rotation?.disabled).toBe(true);
    expect(fixture.componentInstance['form'].photo.disabled).toBe(true);
  });

  it('chooses the download format and the font with their controls', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    const jpg = el.querySelector<HTMLInputElement>(`#${fixture.componentInstance['uid']}-format-1`);
    jpg?.click();
    expect(fixture.componentInstance['format']()).toBe('image/jpeg');
    const font = field<HTMLSelectElement>(fixture, 'font');
    const other = Array.from(font.options).find(o => !o.selected);
    type(font, other?.value ?? '', 'change');
    expect(fixture.componentInstance['custom']().fontFamily).toBe(other?.value ?? '');
  });
});

describe('FaceFrameEditorComponent stencil gallery keys', () => {
  it('moves a whole row with ArrowDown, the row width measured on a card found by its role', () => {
    const stencils = [0, 1, 2, 3, 4, 5].map(i => ({...TEST_STENCILS[0], id: `s${i}`, label: `S${i}`}));
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {minWindowWidth: 0, stencils, features: {customTab: false}});
    fixture.componentRef.setInput('state', {tab: 'stencils', stencilId: 's0'});
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const gallery = el.querySelector<HTMLElement>('[role="radiogroup"][aria-label="Premade stencils"]') as HTMLElement;
    const cards = Array.from(gallery.querySelectorAll<HTMLElement>('[role="radio"]'));
    expect(cards.length).toBe(6);
    // jsdom has no layout: 3 cards of 100px (gap 12px) fit in 340px
    Object.defineProperty(gallery, 'clientWidth', {value: 340, configurable: true});
    cards.forEach(card => Object.defineProperty(card, 'offsetWidth', {value: 100, configurable: true}));
    cards[0].focus();
    cards[0].dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true, cancelable: true}));
    fixture.detectChanges();
    expect(fixture.componentInstance['finder'].focusableId()).toBe('s3');
  });
});

describe('ColorPickerComponent hex and hue fields (ReactiveFormsModule)', () => {
  const create = () => {
    const fixture = TestBed.createComponent(ColorPickerComponent);
    fixture.componentRef.setInput('swatches', ['#ffffff', '#000000']);
    fixture.componentRef.setInput('value', '#ffffff');
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.cp-custom')?.click();
    fixture.detectChanges();
    return fixture;
  };

  it('takes a typed hex colour, marks an unfinished one, and shows a swatch choice in the field', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    const hex = el.querySelector<HTMLInputElement>('.cp-hex') as HTMLInputElement;
    expect(hex.value).toBe('#ffffff');
    hex.value = '#00646d';
    hex.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('#00646d');
    hex.value = '#00';
    hex.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(hex.classList.contains('cp-invalid')).toBe(true);
    expect(fixture.componentInstance.value()).toBe('#00646d');
    fixture.componentInstance.value.set('#000000');
    fixture.detectChanges();
    expect(hex.value).toBe('#000000');
    expect(hex.classList.contains('cp-invalid')).toBe(false);
  });

  it('puts the focus back on the custom colour button when Escape closes the panel', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    const button = el.querySelector<HTMLElement>('[aria-haspopup="dialog"]') as HTMLElement;
    (el.querySelector('.cp-hex') as HTMLElement).focus();
    el.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    fixture.detectChanges();
    expect(el.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('sets the hue from its slider', () => {
    const fixture = create();
    fixture.componentInstance.value.set('#ff0000');
    fixture.detectChanges();
    const hue = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('.cp-hue') as HTMLInputElement;
    expect(hue.value).toBe('0');
    hue.value = '120';
    hue.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('#00ff00');
  });
});

describe('FaceFrameEditorComponent translation', () => {
  const create = (options: FaceFrameOptionsInput) => {
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      stencils: TEST_STENCILS,
      ...options,
    });
    fixture.detectChanges();
    return fixture;
  };

  it('translates stencil names, categories and the chosen stencil texts', () => {
    const fixture = create({translate: text => `T:${text}`, translateStencilTexts: true});
    const el: HTMLElement = fixture.nativeElement;
    (el.querySelectorAll('[role="tab"]')[1] as HTMLElement).click();
    fixture.detectChanges();

    const labels = Array.from(el.querySelectorAll('.ff-stencil-label')).map(e => e.textContent?.trim());
    expect(labels[0]).toBe('T:Classic');
    const chips = Array.from(el.querySelectorAll('.ff-chip-btn')).map(e => e.textContent?.trim());
    expect(chips).toContain('T:Celebration');

    (el.querySelector('.ff-stencil') as HTMLButtonElement).click();
    fixture.detectChanges();
    const texts = fixture.componentInstance.config().texts.map(t => t.text);
    expect(texts.every(t => t.startsWith('T:'))).toBe(true);
  });

  it('leaves stencil texts alone unless translateStencilTexts is set', () => {
    const fixture = create({translate: text => `T:${text}`, features: {customTab: false}});
    expect(fixture.componentInstance.config().texts.every(t => !t.text.startsWith('T:'))).toBe(
      true,
    );
  });

  it('uses the labels for icon names', () => {
    const fixture = create({labels: {iconCheck: 'Haken'}, defaultCustom: undefined});
    const el: HTMLElement = fixture.nativeElement;
    const badge = el.querySelector('select[id$="-badge"]') as HTMLSelectElement;
    badge.value = 'bubble';
    badge.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const icons = Array.from(el.querySelectorAll('select[id$="-icon"] option')).map(o =>
      o.textContent?.trim(),
    );
    expect(icons).toContain('Haken');
  });
});

describe('FaceFrameEditorComponent stencil manifest', () => {
  const manifest = {
    stencils: [{id: 'img-star-ring', file: 'star-ring.png', label: 'Star ring'}],
  };
  let n = 0;

  afterEach(() => unstubAllGlobals());

  const create = (response: Promise<Response>) => {
    stubGlobal('fetch', jasmine.createSpy().and.returnValue(response));
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      stencils: TEST_STENCILS,
      features: {customTab: false},
      stencilManifest: `assets/m${n++}/stencils.json`,
    });
    fixture.componentRef.setInput('state', {tab: 'stencils', stencilId: 'img-star-ring'});
    fixture.detectChanges();
    return fixture;
  };

  const settle = async (fixture: {detectChanges(): void; whenStable(): Promise<unknown>}) => {
    await new Promise(r => setTimeout(r));
    fixture.detectChanges();
    await fixture.whenStable();
  };

  it('keeps the saved stencil while the list loads and selects it when loaded', async () => {
    let resolve!: (r: Response) => void;
    const fixture = create(new Promise<Response>(r => (resolve = r)));
    const editor = fixture.componentInstance;
    const changed = jasmine.createSpy();
    editor.changed.subscribe(changed);
    fixture.detectChanges();
    expect(editor['stencilId']()).toBe('img-star-ring');
    expect(changed).not.toHaveBeenCalled();

    resolve({
      ok: true,
      status: 200,
      headers: new Headers(),
      text: () => Promise.resolve(JSON.stringify(manifest)),
    } as Response);
    await settle(fixture);
    expect(editor['stencilId']()).toBe('img-star-ring');
    expect(editor.config().image).toContain('star-ring.png');
    expect(changed).toHaveBeenCalled();
  });

  it('keeps the saved stencil id in the state when the list cannot be loaded', async () => {
    const fixture = create(Promise.resolve({ok: false, status: 404} as Response));
    const errors: string[] = [];
    fixture.componentInstance.frameError.subscribe(e => errors.push(e.key));
    await settle(fixture);
    const editor = fixture.componentInstance;
    expect(errors).toEqual(['STENCIL_MANIFEST_FAILED']);
    // the default stencil is shown, the saved choice is not overwritten by other changes
    expect(editor.config().image).toBeUndefined();
    editor['setPhoto']({zoom: 1.5});
    expect(editor.state()?.photo.zoom).toBe(1.5);
    expect(editor.state()?.stencilId).toBe('img-star-ring');
  });

  it('without HttpClient: a set URL is reported as failed, nothing else breaks', async () => {
    TestBed.overrideProvider(HttpClient, {useValue: null});
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    const errors: string[] = [];
    fixture.componentInstance.frameError.subscribe(e => errors.push(e.key));
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      stencilManifest: `assets/m${n++}/stencils.json`,
    });
    fixture.detectChanges();
    await settle(fixture);
    expect(errors).toEqual(['STENCIL_MANIFEST_FAILED']);
    expect(fixture.componentInstance.state()).toBeNull();
  });

  it('reports a failed list once, also when other options change', async () => {
    const fetchMock = jasmine.createSpy().and.resolveTo({ok: false, status: 500} as Response);
    stubGlobal('fetch', fetchMock);
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    const url = `assets/m${n++}/stencils.json`;
    const errors: string[] = [];
    fixture.componentInstance.frameError.subscribe(e => errors.push(e.key));
    fixture.componentRef.setInput('options', {minWindowWidth: 0, stencilManifest: url});
    fixture.detectChanges();
    await settle(fixture);
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      stencilManifest: url,
      previewSize: 300,
    });
    await settle(fixture);
    expect(errors).toEqual(['STENCIL_MANIFEST_FAILED']);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("adds the list after the app's stencils, in its category, without texts", async () => {
    const fixture = create(
      Promise.resolve({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: () =>
          Promise.resolve(
            JSON.stringify({
              stencils: [
                {
                  id: 'img-star-ring',
                  file: 'star-ring.png',
                  label: 'Star ring',
                  category: 'Artwork',
                },
                {id: 'classic', file: 'x.png', label: 'Clash with a built-in id'},
              ],
            }),
          ),
      } as Response),
    );
    await settle(fixture);
    const opts = fixture.componentInstance['opts']();
    const ids = opts.stencils.map(s => s.id);
    expect(ids[ids.length - 1]).toBe('img-star-ring');
    // a list entry cannot replace a stencil of the app
    expect(ids.filter(id => id === 'classic').length).toBe(1);
    expect(opts.stencils.find(s => s.id === 'classic')?.config.image).toBeUndefined();
    const star = opts.stencils.find(s => s.id === 'img-star-ring');
    expect(star?.category).toBe('Artwork');
    expect(star?.config.texts).toEqual([]);
    expect(Object.isFrozen(star)).toBe(true);
  });

  it('does not load anything without stencilManifest', () => {
    const fetchMock = jasmine.createSpy();
    stubGlobal('fetch', fetchMock);
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {minWindowWidth: 0});
    fixture.detectChanges();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(fixture.componentInstance['sources'].manifestStatus()).toBe('none');
  });
});

describe('FaceFrameEditorComponent without app stencils', () => {
  let n = 0;
  afterEach(() => unstubAllGlobals());

  const create = (manifest: Promise<unknown> | null, state?: object) => {
    if (manifest) {
      stubGlobal('fetch', jasmine.createSpy().and.returnValue(manifest));
    }
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      ...(manifest ? {stencilManifest: `assets/none-${n++}/stencils.json`} : {}),
    });
    if (state) {
      fixture.componentRef.setInput('state', state);
    }
    fixture.detectChanges();
    return {fixture, editor: fixture.componentInstance, el: fixture.nativeElement as HTMLElement};
  };

  const ok = (body: unknown) =>
    Promise.resolve({
      ok: true,
      status: 200,
      headers: new Headers(),
      text: () => Promise.resolve(JSON.stringify(body)),
    });
  const settle = async (fixture: {detectChanges(): void}) => {
    await new Promise(r => setTimeout(r));
    fixture.detectChanges();
  };

  it('shows the category chips also for a single category, none without categories', () => {
    const one = TestBed.createComponent(FaceFrameEditorComponent);
    one.componentRef.setInput('options', {
      minWindowWidth: 0,
      stencils: TEST_STENCILS.map(st => ({...st, category: 'Artwork'})),
    });
    one.detectChanges();
    one.componentInstance['selectTab']('stencils');
    one.detectChanges();
    const chips = Array.from((one.nativeElement as HTMLElement).querySelectorAll('.ff-chip-btn'));
    expect(chips.map(c => c.textContent?.trim())).toEqual(['All', 'Artwork']);

    const none = TestBed.createComponent(FaceFrameEditorComponent);
    none.componentRef.setInput('options', {
      minWindowWidth: 0,
      stencils: TEST_STENCILS.map(({category: _category, ...st}) => st),
    });
    none.detectChanges();
    none.componentInstance['selectTab']('stencils');
    none.detectChanges();
    expect((none.nativeElement as HTMLElement).querySelector('.ff-chips')).toBeNull();
  });

  it('shows an empty premade tab with a message when there are no stencils', () => {
    const {fixture, editor, el} = create(null);
    editor['selectTab']('stencils');
    fixture.detectChanges();
    expect(el.querySelectorAll('.ff-tabset > ul > li > [role="tab"]').length).toBe(2);
    expect(el.querySelector('.ff-gallery')).toBeNull();
    expect(el.querySelector('.ff-nomatch')?.textContent?.trim()).toBe(
      'No premade stencils available.',
    );
    // the preview shows the customized circle meanwhile
    expect(editor.config().ring).not.toBeNull();
  });

  it('applies a premade stencil only when the user clicks one', async () => {
    const {fixture, editor, el} = create(
      ok({
        stencils: [
          {id: 'img-confetti', file: 'confetti.png', label: 'Confetti'},
          {id: 'img-laurel', file: 'laurel.png', label: 'Laurel'},
        ],
      }),
    );
    await settle(fixture);
    const custom = editor.config();
    editor['selectTab']('stencils');
    fixture.detectChanges();
    expect(editor.config()).toEqual(custom);
    expect(el.querySelector('.ff-stencil[aria-checked="true"]')).toBeNull();
    // keyboard users can still tab into the gallery
    expect(el.querySelector('.ff-stencil[tabindex="0"]')?.id).toMatch(/-st-img-confetti$/);

    (el.querySelectorAll('.ff-stencil')[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(editor.config().image).toContain('laurel.png');
    expect(el.querySelector('.ff-stencil[aria-checked="true"]')?.id).toMatch(/-st-img-laurel$/);

    editor['selectTab']('custom');
    editor['selectTab']('stencils');
    fixture.detectChanges();
    expect(editor.config().image).toContain('laurel.png');
  });

  it('shows the first stencil right away when there is no customized circle tab', async () => {
    stubGlobal(
      'fetch',
      jasmine.createSpy().and.returnValue(
        ok({stencils: [{id: 'img-confetti', file: 'confetti.png', label: 'Confetti'}]}),
      ),
    );
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      stencilManifest: `assets/none-${n++}/stencils.json`,
      features: {customTab: false},
    });
    fixture.detectChanges();
    await settle(fixture);
    expect(fixture.componentInstance.config().image).toContain('confetti.png');
  });

  it('says that the stencils are loading while stencils.json is on its way', () => {
    const {fixture, editor, el} = create(new Promise(() => undefined));
    editor['selectTab']('stencils');
    fixture.detectChanges();
    expect(el.querySelector('.ff-nomatch')?.textContent?.trim()).toBe('Loading premade stencils…');
  });

  it('shows a saved design with a removed stencil with the customized circle', async () => {
    const {fixture, editor} = create(
      ok({
        stencils: [
          {id: 'img-confetti', file: 'confetti.png', label: 'Confetti', category: 'Artwork'},
          {id: 'img-laurel', file: 'laurel.png', label: 'Laurel', category: 'Artwork'},
        ],
      }),
      {
        tab: 'stencils',
        stencilId: 'mentor',
        photo: {zoom: 1.5, rotation: 0, offsetX: 0.1, offsetY: 0},
      },
    );
    await settle(fixture);
    expect(editor['stencilId']()).toBe('');
    expect(editor.config().image).toBeUndefined();
    expect(editor.config().ring).not.toBeNull();
    expect(editor['photo']()).toEqual(jasmine.objectContaining({zoom: 1.5, offsetX: 0.1}));
  });

  it('shows the customized circle for such a design when the server has no stencils', async () => {
    const {fixture, editor, el} = create(ok({stencils: []}), {
      tab: 'stencils',
      stencilId: 'mentor',
    });
    await settle(fixture);
    expect(editor.config().image).toBeUndefined();
    expect(editor.config().ring).not.toBeNull();
    expect(el.querySelector('.ff-nomatch')?.textContent?.trim()).toBe(
      'No premade stencils available.',
    );
  });
});

describe('FaceFrameEditorComponent preview role', () => {
  it('uses the translatable previewRole label for aria-roledescription', () => {
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      labels: {previewRole: 'Fotovorschau'},
    });
    fixture.detectChanges();
    // Konva: the role is on the preview element around the Konva canvases
    const canvas = (fixture.nativeElement as HTMLElement).querySelector('.ff-canvas');
    expect(canvas?.getAttribute('role')).toBe('application');
    expect(canvas?.getAttribute('aria-roledescription')).toBe('Fotovorschau');
  });
});

describe('FaceFrameEditorComponent stickers', () => {
  const star = '\u{2B50}';
  const enabled: FaceFrameOptionsInput = {features: {stickers: true}, stickerEmojis: [star]};


  const create = (options: FaceFrameOptionsInput = {}) => {
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {minWindowWidth: 0, ...options});
    fixture.detectChanges();
    return fixture;
  };

  const withSticker = (options: FaceFrameOptionsInput = enabled) => {
    const fixture = create(options);
    fixture.componentInstance['stickers'].add({emoji: star});
    fixture.detectChanges();
    return fixture;
  };

  it('is off by default', () => {
    const fixture = create();
    expect(fixture.nativeElement.querySelector('.ff-stickers')).toBeNull();
  });

  it('ignores saved stickers while the feature is off', () => {
    const fixture = create();
    fixture.componentRef.setInput('state', {
      stickers: [{id: 'a', emoji: star, x: 0.5, y: 0.5, size: 0.2, rotation: 0}],
    });
    fixture.detectChanges();
    expect(fixture.componentInstance['stickers'].list()).toEqual([]);
  });

  it('hides the stickers while a premade stencil is applied and shows them again with the customized circle', () => {
    const fixture = withSticker({...enabled, stencils: TEST_STENCILS});
    const editor = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;
    const saved = editor.state()!.stickers;
    expect(saved?.length).toBe(1);

    // the premade tab alone still shows the customized circle, with its stickers
    editor['selectTab']('stencils');
    fixture.detectChanges();
    expect(editor['stickers'].list() as readonly Sticker[] | undefined).toEqual(saved);
    expect(el.querySelector('.ff-stickers')).not.toBeNull();

    editor['selectStencil'](TEST_STENCILS[0].id);
    fixture.detectChanges();
    expect(editor['stickers'].list()).toEqual([]);
    expect(editor['stickers'].selected()).toBeNull();
    expect(el.querySelector('.ff-stickers')).toBeNull();
    // kept in the saved design, only hidden
    expect(editor.state()!.stickers).toEqual(saved);

    editor['selectTab']('custom');
    fixture.detectChanges();
    expect(editor['stickers'].list() as readonly Sticker[] | undefined).toEqual(saved);
    expect(el.querySelector('.ff-stickers')).not.toBeNull();
  });

  it('shows the sticker how-to as a tooltip of the info button next to "Stickers"', () => {
    const el: HTMLElement = create(enabled).nativeElement;
    const tip = el.querySelector('.ff-stickers .ff-tip') as HTMLButtonElement;
    expect(tip.getAttribute('aria-label')).toBe('How to use stickers');
    expect(tip.dataset['tip']).toBe(DEFAULT_LABELS.stickerHint);
    const hint = el.querySelector(`#${tip.getAttribute('aria-describedby')}`);
    expect(hint?.textContent?.trim()).toBe(DEFAULT_LABELS.stickerHint);
    expect(hint?.classList).toContain('ff-sr');
  });

  it('adds and removes stickers through the state when enabled', () => {
    const fixture = create(enabled);
    const editor = fixture.componentInstance;
    const states: unknown[] = [];
    editor.state.subscribe(s => states.push(s));
    expect(fixture.nativeElement.querySelector('.ff-stickers')).not.toBeNull();

    editor['stickers'].add({emoji: star});
    fixture.detectChanges();
    expect(editor.state()?.stickers?.map(s => s.emoji)).toEqual([star]);
    expect(fixture.nativeElement.querySelectorAll('.ff-sticker-pick').length).toBe(1);

    editor['stickers'].remove(editor.state()!.stickers![0].id);
    fixture.detectChanges();
    expect(editor.state()?.stickers).toEqual([]);
    expect(states.length).toBe(2);
  });

  it('does not add, select or emit when the list is full', () => {
    const fixture = create(enabled);
    const editor = fixture.componentInstance;
    for (let i = 0; i < 10; i++) {
      editor['stickers'].add({emoji: star});
    }
    fixture.detectChanges();
    const states: unknown[] = [];
    editor.state.subscribe(s => states.push(s));
    const selected = editor['stickers'].selected();
    editor['stickers'].add({emoji: star});
    expect(states).toEqual([]);
    expect(editor['stickers'].selected()).toBe(selected);
    expect(fixture.nativeElement.textContent).toContain('Up to 10 stickers');
  });

  it('forgets the selection when the sticker is gone (reset, restored state)', () => {
    const fixture = withSticker();
    const editor = fixture.componentInstance;
    expect(editor['stickers'].selected()).not.toBeNull();
    editor.reset();
    expect(editor['stickers'].selected()).toBeNull();

    editor['stickers'].add({emoji: star});
    fixture.componentRef.setInput('state', {stickers: []});
    fixture.detectChanges();
    expect(editor['stickers'].selected()).toBeNull();
  });

  it('keeps the saved stickers when a command arrives while the feature is off', () => {
    const fixture = withSticker();
    const editor = fixture.componentInstance;
    const saved = editor.state()!.stickers;
    fixture.componentRef.setInput('options', {minWindowWidth: 0, features: {stickers: false}});
    fixture.detectChanges();
    editor['stickers']['apply']({type: 'remove', id: saved![0].id});
    expect(editor.state()?.stickers).toEqual(saved);
  });

  it('keeps the saved stickers on reset while the feature is off', () => {
    const fixture = withSticker();
    const editor = fixture.componentInstance;
    fixture.componentRef.setInput('options', {minWindowWidth: 0, features: {stickers: false}});
    fixture.detectChanges();
    editor.reset();
    expect(editor.state()?.stickers?.length).toBe(1);
  });

  it('does not emit a change while a sticker is only selected or dragged', async () => {
    const fixture = withSticker();
    const editor = fixture.componentInstance;
    await fixture.whenStable();
    const changes: unknown[] = [];
    editor.changed.subscribe(c => changes.push(c));

    const sticker = editor.state()!.stickers![0];
    editor['stickers'].select(null);
    editor['stickers'].select(sticker.id);
    editor['stickers'].draft.set({...sticker, x: 0.2});
    fixture.detectChanges();
    await fixture.whenStable();
    expect(changes).toEqual([]);
  });

  it('exports the stickers but never the selection frame', async () => {
    const recorded: ReturnType<typeof recordingContext>[] = [];
    spyOnMethod(HTMLCanvasElement.prototype, 'getContext').and.callFake(() => {
      const r = recordingContext();
      recorded.push(r);
      return r.ctx as never;
    });
    spyOnMethod(HTMLCanvasElement.prototype, 'toBlob').and.callFake(callback => {
      callback(new Blob(['png']));
    });
    const fixture = withSticker();
    const editor = fixture.componentInstance;
    editor['image'].set(new Image());
    expect(editor['stickers'].selected()).not.toBeNull();

    recorded.length = 0;
    await editor.exportImage(300, 'image/jpeg');
    const exported = recorded[recorded.length - 1];
    expect(exported.of('fillText').some(c => c.args[0] === star)).toBe(true);
    expect(exported.of('strokeRect')).toEqual([]);
    expect(exported.of('set:fillStyle')[0]?.args[0]).toBe('#ffffff'); // JPEG background
  });
});

describe('FaceFrameEditorComponent image stickers', () => {
  let n = 0;
  const manifest = {
    stencils: [],
    stickers: [{id: 'heart', file: 'stickers/heart.png', label: 'Heart'}],
  };

  /** an image that loads at once (jsdom does not load images) */
  class LoadingImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = 256;
    naturalHeight = 256;
    crossOrigin = '';
    referrerPolicy = '';
    set src(_url: string) {
      queueMicrotask(() => this.onload?.());
    }
  }

  afterEach(() => {
    unstubAllGlobals();
  });

  const create = async (options: FaceFrameOptionsInput = {}) => {
    stubGlobal(
      'fetch',
      jasmine.createSpy().and.resolveTo({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: () => Promise.resolve(JSON.stringify(manifest)),
      }),
    );
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      features: {stickers: true},
      stencilManifest: `assets/sticker-test-${n++}/stencils.json`,
      ...options,
    });
    fixture.detectChanges();
    await new Promise(r => setTimeout(r));
    fixture.detectChanges();
    return {fixture, editor: fixture.componentInstance, el: fixture.nativeElement as HTMLElement};
  };

  it('offers the stickers of stencils.json next to the emojis, named for screen readers', async () => {
    const {el} = await create();
    const image = el.querySelector<HTMLButtonElement>('.ff-sticker-add--image')!;
    expect(image.getAttribute('aria-label')).toBe('Add sticker Heart');
    expect(image.querySelector('img')?.getAttribute('src')).toContain('stickers/heart.png');
    expect(image.querySelector('img')?.getAttribute('alt')).toBe('');
    expect(image.id).toBe(''); // the first emoji keeps the id
  });

  it('adds an image sticker, saves only its id and names it in the list', async () => {
    const {fixture, editor, el} = await create();
    editor['image'].set(new Image());
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('.ff-sticker-add--image')!.click();
    fixture.detectChanges();
    const [sticker] = editor.state()!.stickers!;
    expect(sticker).toEqual(jasmine.objectContaining({image: 'heart'}));
    expect(Object.keys(sticker)).not.toContain('emoji');
    expect(el.querySelector('.ff-sticker-pick')?.getAttribute('aria-label')).toBe(
      'Sticker 1 Heart',
    );
  });

  it('offers only images when the app has no emojis', async () => {
    const {el, editor} = await create({stickerEmojis: []});
    const first = el.querySelector<HTMLButtonElement>('.ff-sticker-add')!;
    expect(first.classList).toContain('ff-sticker-add--image');
    expect(first.id).toBe(`${editor['uid']}-sticker-add`);
  });

  it('offers no image stickers while the feature is off', async () => {
    const {editor} = await create({features: {stickers: false}});
    expect(editor['stickers'].images()).toEqual([]);
  });

  it('leaves out an image sticker that stencils.json no longer offers, once the list is known', async () => {
    const {editor, el} = await create();
    // Konva: the state lives in the model
    editor.state.update(st => ({
      ...st!,
      stickers: [
        {id: 'a', image: 'heart', x: 0.5, y: 0.5, size: 0.2, rotation: 0},
        {id: 'b', image: 'gone', x: 0.4, y: 0.4, size: 0.2, rotation: 0},
      ],
    }));
    expect(editor['stickers'].list().map(s => s.id)).toEqual(['a']);
    expect(el).toBeTruthy();
  });

  it('keeps unknown image stickers while stencils.json is still loading', () => {
    stubGlobal('fetch', jasmine.createSpy().and.returnValue(new Promise(() => undefined)));
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      features: {stickers: true},
      stencilManifest: `assets/sticker-pending-${n++}/stencils.json`,
    });
    fixture.componentRef.setInput('state', {
      stickers: [{id: 'a', image: 'heart', x: 0.5, y: 0.5, size: 0.2, rotation: 0}],
    });
    fixture.detectChanges();
    expect(fixture.componentInstance['stickers'].list().length).toBe(1);
  });

  it('reports a sticker image that cannot be loaded', async () => {
    class FailingImage extends LoadingImage {
      override set src(_url: string) {
        queueMicrotask(() => this.onerror?.());
      }
    }
    stubGlobal('Image', FailingImage);
    const {fixture, editor} = await create();
    const errors: string[] = [];
    editor.frameError.subscribe(e => errors.push(e.key));
    editor['stickers'].add({image: 'heart'});
    fixture.detectChanges();
    await new Promise(r => setTimeout(r));
    expect(errors).toEqual(['STENCIL_LOAD_FAILED']);
  });

  it('draws the chat preview again when a sticker image arrives', async () => {
    stubGlobal('Image', LoadingImage);
    spyOnMethod(HTMLCanvasElement.prototype, 'getContext').and.callFake(
      () => recordingContext().ctx as never,
    );
    let n = 0;
    spyOnMethod(HTMLCanvasElement.prototype, 'toDataURL').and.callFake(() => `data:,${n++}`);
    const {fixture, editor} = await create();
    editor['stickers'].add({image: 'heart'});
    fixture.detectChanges();
    const before = editor['smallPreview']();
    await new Promise(r => setTimeout(r));
    fixture.detectChanges();
    expect(editor['stickers'].loadedImages().size).toBe(1);
    expect(editor['smallPreview']()).not.toBe(before);
  });

  it('waits for stencils.json when a restored design is exported before it is loaded', async () => {
    stubGlobal('Image', LoadingImage);
    let respond!: () => void;
    stubGlobal(
      'fetch',
      jasmine.createSpy().and.returnValue(
        new Promise(resolve => {
          respond = () =>
            resolve({
              ok: true,
              status: 200,
              headers: new Headers(),
              text: () => Promise.resolve(JSON.stringify(manifest)),
            });
        }),
      ),
    );
    const recorded: ReturnType<typeof recordingContext>[] = [];
    spyOnMethod(HTMLCanvasElement.prototype, 'getContext').and.callFake(() => {
      const r = recordingContext();
      recorded.push(r);
      return r.ctx as never;
    });
    spyOnMethod(HTMLCanvasElement.prototype, 'toDataURL').and.returnValue('data:image/png;base64,');
    spyOnMethod(HTMLCanvasElement.prototype, 'toBlob').and.callFake(callback => {
      callback(new Blob(['png']));
    });
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      features: {stickers: true},
      stencilManifest: `assets/sticker-late-${n++}/stencils.json`,
    });
    fixture.componentRef.setInput('state', {
      stickers: [{id: 'a', image: 'heart', x: 0.5, y: 0.5, size: 0.2, rotation: 0}],
    });
    fixture.detectChanges();
    const editor = fixture.componentInstance;
    editor['image'].set(new LoadingImage() as unknown as HTMLImageElement);
    const exported = editor.exportImage(300, 'image/png');
    respond();
    await exported;
    expect(recorded[recorded.length - 1].of('drawImage').length).toBeGreaterThan(0);
  });

  it('waits for the sticker images when exporting', async () => {
    stubGlobal('Image', LoadingImage);
    const recorded: ReturnType<typeof recordingContext>[] = [];
    spyOnMethod(HTMLCanvasElement.prototype, 'getContext').and.callFake(() => {
      const r = recordingContext();
      recorded.push(r);
      return r.ctx as never;
    });
    spyOnMethod(HTMLCanvasElement.prototype, 'toDataURL').and.returnValue('data:image/png;base64,');
    spyOnMethod(HTMLCanvasElement.prototype, 'toBlob').and.callFake(callback => {
      callback(new Blob(['png']));
    });
    const {fixture, editor} = await create();
    editor['image'].set(new LoadingImage() as unknown as HTMLImageElement);
    // exported at once: the image is not loaded for the preview yet, the export loads it
    editor['stickers'].add({image: 'heart'});
    expect(editor['stickers'].loadedImages().size).toBe(0);
    recorded.length = 0;
    await editor.exportImage(300, 'image/png');
    expect(recorded[recorded.length - 1].of('drawImage').length).toBeGreaterThan(0);
  });
});

describe('FaceFrameEditorComponent server settings', () => {
  let n = 0;
  afterEach(() => {
    unstubAllGlobals();
  });

  const create = async (response: Promise<unknown>, options: FaceFrameOptionsInput = {}) => {
    stubGlobal('fetch', jasmine.createSpy().and.returnValue(response));
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      settingsUrl: `assets/settings-${n++}/face-frame-settings.json`,
      ...options,
    });
    fixture.detectChanges();
    const editor = fixture.componentInstance;
    const errors: {key: string; cause: unknown}[] = [];
    editor.frameError.subscribe(e => errors.push(e));
    await new Promise(r => setTimeout(r));
    fixture.detectChanges();
    return {fixture, editor, errors, el: fixture.nativeElement as HTMLElement};
  };

  const json = (body: unknown) =>
    Promise.resolve({
      ok: true,
      headers: new Headers(),
      text: () => Promise.resolve(JSON.stringify(body)),
    });

  it('switches features from the server, over the app options', async () => {
    const {editor, el} = await create(json({features: {stickers: true, textMove: false}}), {
      features: {stickers: false},
    });
    expect(editor['opts']().features.stickers).toBe(true);
    expect(editor['opts']().features.textMove).toBe(false);
    expect(el.querySelector('.ff-stickers')).not.toBeNull();
  });

  it('keeps the app value for a wrong setting, silently by default', async () => {
    const warn = spyOnMethod(console, 'warn').and.callFake(() => undefined);
    const {editor, errors} = await create(
      json({features: {stickers: 'yes'}, previewSize: 5}),
      {
        previewSize: 300,
      },
    );
    expect(editor['opts']().features.stickers).toBe(false);
    expect(editor['opts']().previewSize).toBe(300);
    expect(errors).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('reports what was not applied with settingsFallback = false', async () => {
    const warn = spyOnMethod(console, 'warn').and.callFake(() => undefined);
    const {editor, errors} = await create(
      json({previewSize: 5, features: {stickers: true}}),
      {
        settingsFallback: false,
      },
    );
    expect(editor['opts']().features.stickers).toBe(true); // the valid one still applies
    expect(errors).toEqual([
      {key: 'SETTINGS_INVALID', cause: ['previewSize: must be a whole number from 160 to 800']},
    ]);
    expect(warn).toHaveBeenCalled();
  });

  it('can be switched to reporting by the settings file itself', async () => {
    spyOnMethod(console, 'warn').and.callFake(() => undefined);
    const {errors} = await create(json({settingsFallback: false, zoom: 2}));
    expect(errors.map(e => e.key)).toEqual(['SETTINGS_INVALID']);
  });

  it('works with the app options when the file cannot be loaded, and reports it only on request', async () => {
    const silent = await create(Promise.resolve({ok: false, status: 404}));
    expect(silent.errors).toEqual([]);
    expect(silent.editor['opts']().features.stickers).toBe(false);

    spyOnMethod(console, 'warn').and.callFake(() => undefined);
    const loud = await create(Promise.resolve({ok: false, status: 404}), {
      settingsFallback: false,
    });
    expect(loud.errors.map(e => e.key)).toEqual(['SETTINGS_FAILED']);
  });

  it('shows and emits nothing until the settings are there, and exports with them', async () => {
    let respond!: (body: unknown) => void;
    stubGlobal(
      'fetch',
      jasmine.createSpy().and.returnValue(
        new Promise(resolve => {
          respond = body =>
            resolve({
              ok: true,
              headers: new Headers(),
              text: () => Promise.resolve(JSON.stringify(body)),
            });
        }),
      ),
    );
    spyOnMethod(HTMLCanvasElement.prototype, 'getContext').and.callFake(
      () => recordingContext().ctx as never,
    );
    spyOnMethod(HTMLCanvasElement.prototype, 'toDataURL').and.returnValue('data:image/png;base64,');
    const sizes: number[] = [];
    spyOnMethod(HTMLCanvasElement.prototype, 'toBlob').and.callFake(function (
      this: HTMLCanvasElement,
      callback,
    ) {
      sizes.push(this.width);
      callback(new Blob(['png']));
    });
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      settingsUrl: `assets/settings-wait-${n++}/face-frame-settings.json`,
    });
    const changed = jasmine.createSpy();
    fixture.componentInstance.changed.subscribe(changed);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.ff-grid')).toBeNull();
    expect(changed).not.toHaveBeenCalled();

    const editor = fixture.componentInstance;
    await new Promise(r => setTimeout(r)); // the photo input settles (no photo) while the settings still load
    expect(el.querySelector('.ff-grid')).toBeNull();
    editor['image'].set(new Image());
    const exported = editor.exportImage();
    respond({export: {size: 512}});
    await exported;
    await new Promise(r => setTimeout(r));
    fixture.detectChanges();
    expect(sizes).toEqual([512]);
    expect(el.querySelector('.ff-grid')).not.toBeNull();
    expect(changed).toHaveBeenCalled();
  });

  it('starts the photo inside a zoom range from the server', async () => {
    const {editor} = await create(json({zoom: {min: 2, max: 4}}));
    expect(editor['photo']().zoom).toBe(2);
    editor['resetPhoto']();
    expect(editor['photo']().zoom).toBe(2);
  });

  it('loads nothing without settingsUrl', () => {
    const fetchMock = jasmine.createSpy();
    stubGlobal('fetch', fetchMock);
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {minWindowWidth: 0});
    fixture.detectChanges();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('FaceFrameEditorComponent without the new options (unchanged behaviour)', () => {
  // Measured with the same test on the version before badge size and stickers: one state and one
  // `changed` per action, nothing for the download format besides the state.
  it('emits the same number of changes per action as before', async () => {
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {minWindowWidth: 0});
    fixture.detectChanges();
    await fixture.whenStable();
    const editor = fixture.componentInstance;
    const counts: Record<string, [number, number]> = {};
    let states = 0;
    let changes = 0;
    editor.state.subscribe(() => states++);
    editor.changed.subscribe(() => changes++);

    const actions: Record<string, () => void> = {
      photo: () => editor['setPhoto']({zoom: 1.5}),
      zoom: () => editor['zoomBy'](1),
      custom: () => editor['patch']({topText: 'Hello'}),
      tab: () => editor['selectTab']('stencils'),
      stencil: () => editor['selectStencil']('winter'),
      format: () => editor['setFormat']('image/jpeg'),
    };
    for (const name of Object.keys(actions)) {
      const action = actions[name as keyof typeof actions];
      const before: [number, number] = [states, changes];
      action();
      fixture.detectChanges();
      await fixture.whenStable();
      counts[name] = [states - before[0], changes - before[1]];
    }
    expect(counts).toEqual(EXPECTED_COUNTS);
  });
});

const EXPECTED_COUNTS: Record<string, [number, number]> = {
  photo: [1, 1],
  zoom: [1, 1],
  custom: [1, 1],
  tab: [1, 1],
  stencil: [1, 1],
  format: [1, 1],
};

describe('FaceFrameEditorComponent download as stencil', () => {

  const create = (stencilCreationAllowed?: boolean) => {
    const fixture = TestBed.createComponent(FaceFrameEditorComponent);
    fixture.componentRef.setInput('options', {
      minWindowWidth: 0,
      stencils: TEST_STENCILS,
      download: {fileName: 'my.frame'},
      features: stencilCreationAllowed === undefined ? {} : {stencilCreationAllowed},
    });
    fixture.detectChanges();
    return fixture;
  };
  const button = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('button')).find(
      b => b.textContent?.trim() === DEFAULT_LABELS.downloadStencil,
    );

  it('is off by default', () => {
    expect(button(create().nativeElement)).toBeUndefined();
  });

  it('shows on the customized circle tab only, with a hint for screen readers', () => {
    const fixture = create(true);
    const el: HTMLElement = fixture.nativeElement;
    const btn = button(el)!;
    const hint = el.querySelector(`#${btn.getAttribute('aria-describedby')}`);
    expect(hint?.textContent?.trim()).toBe(DEFAULT_LABELS.downloadStencilHint);

    (el.querySelectorAll('[role="tab"]')[1] as HTMLElement).click();
    fixture.detectChanges();
    expect(button(el)).toBeUndefined();
  });

  it('saves a 1024 px PNG with a valid stencil name, without a downloaded event', async () => {
    const sizes: number[] = [];
    spyOnMethod(HTMLCanvasElement.prototype, 'getContext').and.callFake(function (
      this: HTMLCanvasElement,
    ) {
      sizes.push(this.width);
      return recordingContext().ctx as never;
    });
    // Konva sizes its canvas after creating the context: record the size when the file is made
    spyOnMethod(HTMLCanvasElement.prototype, 'toBlob').and.callFake(function (
      this: HTMLCanvasElement,
      callback,
    ) {
      sizes.push(this.width);
      callback(new Blob(['png']));
    });
    const names: string[] = [];
    spyOnMethod(HTMLAnchorElement.prototype, 'click').and.callFake(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    const fixture = create(true);
    const downloaded = jasmine.createSpy();
    const failed = jasmine.createSpy();
    fixture.componentInstance.downloaded.subscribe(downloaded);
    fixture.componentInstance.frameError.subscribe(failed);

    sizes.length = 0;
    button(fixture.nativeElement)!.click();
    await fixture.whenStable();
    await new Promise(resolve => setTimeout(resolve));

    expect(failed).not.toHaveBeenCalled();
    expect(sizes).toContain(1024);
    expect(names).toEqual(['my-frame-stencil.png']);
    expect(downloaded).not.toHaveBeenCalled();
  });
});
