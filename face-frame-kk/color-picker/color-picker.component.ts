import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {FormControl, ReactiveFormsModule} from '@angular/forms';

import {hexToHsv, Hsv, hsvToHex, normalizeHex} from './color-utils';
import {FfStyleDirective} from '../style/ff-style.directive';

// Color field with a hex input and a hue / saturation picker, used for the ring, text and badge colors.

let nextId = 0;

/** Swatches plus a custom color panel. */
@Component({
  selector: 'app-color-picker',
  imports: [FfStyleDirective, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
    '(keydown.escape)': 'close(true)',
  },
  templateUrl: './color-picker.component.html',
  styleUrl: './color-picker.component.scss',
})
export class ColorPickerComponent {
  readonly value = model('#000000');
  readonly swatches = input<readonly string[]>([]);
  readonly label = input('');
  readonly customLabel = input('Custom colour');
  readonly areaLabel = input('Saturation and brightness');
  readonly hueLabel = input('Hue');
  readonly hexLabel = input('Hex colour');
  readonly doneLabel = input('OK');
  /** hex -> accessible name, falls back to the hex value */
  readonly colorNames = input<Readonly<Record<string, string>>>({});

  protected readonly id = `cp-${nextId++}`;
  protected readonly open = signal(false);
  // separate from value, otherwise the hue is lost for greys
  protected readonly hsv = signal<Hsv>({h: 0, s: 0, v: 0});
  protected readonly hexDraft = signal('#000000');
  protected readonly hexInvalid = signal(false);
  protected readonly isCustom = computed(() => !this.swatches().includes(this.value()));
  protected readonly hueColor = computed(() => `hsl(${this.hsv().h} 100% 50%)`);
  protected readonly saturationPercent = computed(() => Math.round(this.hsv().s * 100));
  protected dragging = false;
  // the hue slider and the hex field as reactive form controls, kept in step with hsv and hexDraft
  protected readonly hueControl = new FormControl(0, {nonNullable: true});
  protected readonly hexControl = new FormControl('#000000', {nonNullable: true});

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly customButton = viewChild.required<ElementRef<HTMLElement>>('customButton');

  constructor() {
    effect(() => {
      const value = this.value();
      if (hsvToHex(untracked(this.hsv)) !== value) {
        this.hsv.set(hexToHsv(value));
      }
      this.hexDraft.set(value);
      this.hexInvalid.set(false);
    });
    // a change made here (pointer, keys, swatch) is shown in the controls without their change events
    effect(() => {
      const h = this.hsv().h;
      untracked(() => h !== this.hueControl.value && this.hueControl.setValue(h, {emitEvent: false}));
    });
    effect(() => {
      const draft = this.hexDraft();
      untracked(() => draft !== this.hexControl.value && this.hexControl.setValue(draft, {emitEvent: false}));
    });
    const subscriptions = [
      this.hueControl.valueChanges.subscribe(h => this.setHsv({h})),
      this.hexControl.valueChanges.subscribe(text => this.onHexText(text)),
    ];
    inject(DestroyRef).onDestroy(() => subscriptions.forEach(s => s.unsubscribe()));
  }

  protected colorName(color: string): string {
    const names = this.colorNames();
    return Object.prototype.hasOwnProperty.call(names, color) ? names[color] : color;
  }

  protected pick(color: string): void {
    this.value.set(color);
    this.open.set(false);
  }

  protected toggle(): void {
    this.open.update(o => !o);
  }

  close(restoreFocus = false): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    if (restoreFocus) {
      this.customButton().nativeElement.focus();
    }
  }

  protected setHsv(change: Partial<Hsv>): void {
    const next = {...this.hsv(), ...change};
    this.hsv.set(next);
    this.value.set(hsvToHex(next));
  }

  protected onAreaDown(event: PointerEvent, area: HTMLElement): void {
    if (!event.isPrimary || event.button !== 0) {
      return;
    }
    area.setPointerCapture(event.pointerId);
    area.focus();
    this.dragging = true;
    this.setFromPointer(event, area);
  }

  protected onAreaMove(event: PointerEvent, area: HTMLElement): void {
    if (this.dragging) {
      this.setFromPointer(event, area);
    }
  }

  protected onAreaKey(event: KeyboardEvent): void {
    const step = event.shiftKey ? 0.1 : 0.02;
    const {s, v} = this.hsv();
    const keys: Record<string, Partial<Hsv>> = {
      ArrowLeft: {s: Math.max(0, s - step)},
      ArrowRight: {s: Math.min(1, s + step)},
      ArrowUp: {v: Math.min(1, v + step)},
      ArrowDown: {v: Math.max(0, v - step)},
    };
    const change = keys[event.key];
    if (change) {
      event.preventDefault();
      this.setHsv(change);
    }
  }

  private onHexText(text: string): void {
    this.hexDraft.set(text);
    const hex = normalizeHex(text);
    this.hexInvalid.set(hex === null);
    if (hex) {
      this.hsv.set(hexToHsv(hex));
      this.value.set(hex);
    }
  }

  protected onDocumentPointerDown(event: PointerEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }

  private setFromPointer(event: PointerEvent, area: HTMLElement): void {
    const rect = area.getBoundingClientRect();
    const s = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const v = Math.min(1, Math.max(0, 1 - (event.clientY - rect.top) / rect.height));
    this.setHsv({s, v});
  }
}
