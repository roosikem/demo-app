import {DestroyRef, effect, inject, Signal, untracked} from '@angular/core';
import {FormControl, FormGroup} from '@angular/forms';
import {Subscription} from 'rxjs';

import {CustomFrameState} from '../layout/custom-frame';
import {BadgeIcon, ExportFormat, PhotoTransform} from '../models/frame.model';

// The editor's fields as reactive form controls (ReactiveFormsModule). The editor state stays the source: saved
// designs, [(state)], reset and stencils keep working. A state change is written into the controls without their
// change events; a change in a control goes into the state, field by field.

/** The state the fields show. */
export interface FrameFormSources {
  readonly custom: Signal<CustomFrameState>;
  /** the badge size the slider shows (custom.badgeSize or the initial size) */
  readonly badgeSize: Signal<number>;
  readonly photo: Signal<PhotoTransform>;
  /** zoom and rotation are disabled without a photo */
  readonly hasImage: Signal<boolean>;
  readonly format: Signal<ExportFormat>;
  readonly query: Signal<string>;
  readonly stencilId: Signal<string | null | undefined>;
}

/** Where a change in a field goes. */
export interface FrameFormActions {
  patch(change: Partial<CustomFrameState>): void;
  setPhoto(change: Partial<PhotoTransform>): void;
  setFormat(format: ExportFormat): void;
  setQuery(query: string): void;
  jumpTo(id: string): void;
}

const control = <T>(value: T): FormControl<T> => new FormControl<T>(value, {nonNullable: true});

type Controls<T> = {[K in keyof T]: FormControl<T[K]>};

/** writes values into the controls that differ, without change events (a state change, not an edit) */
const write = <T extends object>(controls: Controls<T>, values: T): void => {
  for (const key of Object.keys(values) as (keyof T)[]) {
    const field = controls[key];
    if (field.value !== values[key]) {
      field.setValue(values[key], {emitEvent: false});
    }
  }
};

/** each control's edits, as a change of that one field */
const listen = <T extends object>(
  controls: Controls<T>,
  onChange: (change: Partial<T>) => void,
): Subscription[] =>
  (Object.keys(controls) as (keyof T)[]).map(key =>
    controls[key].valueChanges.subscribe(value => onChange({[key]: value} as unknown as Partial<T>)),
  );

interface CustomFields {
  ringStyle: CustomFrameState['ringStyle'];
  ringWidth: number;
  innerLine: boolean;
  fontFamily: string;
  topText: string;
  bottomText: string;
  badge: CustomFrameState['badge'];
  badgeLine1: string;
  badgeLine2: string;
  badgeSize: number;
  badgeIcon: BadgeIcon;
}

export class FrameForm {
  readonly custom = new FormGroup<Controls<CustomFields>>({
    ringStyle: control<CustomFrameState['ringStyle']>('solid'),
    ringWidth: control(0),
    innerLine: control(false),
    fontFamily: control(''),
    topText: control(''),
    bottomText: control(''),
    badge: control<CustomFrameState['badge']>('none'),
    badgeLine1: control(''),
    badgeLine2: control(''),
    badgeSize: control(0),
    badgeIcon: control<BadgeIcon>('none'),
  });
  readonly photo = new FormGroup<Controls<{zoom: number; rotation: number}>>({
    zoom: control(1),
    rotation: control(0),
  });
  readonly download = new FormGroup<Controls<{format: ExportFormat}>>({
    format: control<ExportFormat>('image/png'),
  });
  readonly finder = new FormGroup<Controls<{search: string; stencil: string}>>({
    search: control(''),
    stencil: control(''),
  });

  /** Call in an injection context (a component's field or constructor). */
  constructor(sources: FrameFormSources, actions: FrameFormActions) {
    effect(() => {
      const c = sources.custom();
      const badgeSize = sources.badgeSize();
      untracked(() =>
        write(this.custom.controls, {
          ringStyle: c.ringStyle,
          ringWidth: c.ringWidth,
          innerLine: c.innerLine,
          fontFamily: c.fontFamily,
          topText: c.topText,
          bottomText: c.bottomText,
          badge: c.badge,
          badgeLine1: c.badgeLine1,
          badgeLine2: c.badgeLine2,
          badgeSize,
          badgeIcon: c.badgeIcon,
        }),
      );
    });
    effect(() => {
      const {zoom, rotation} = sources.photo();
      untracked(() => write(this.photo.controls, {zoom, rotation}));
    });
    effect(() => {
      const on = sources.hasImage();
      untracked(() => (on ? this.photo.enable({emitEvent: false}) : this.photo.disable({emitEvent: false})));
    });
    effect(() => {
      const format = sources.format();
      untracked(() => write(this.download.controls, {format}));
    });
    effect(() => {
      const search = sources.query();
      const stencil = sources.stencilId() ?? '';
      untracked(() => write(this.finder.controls, {search, stencil}));
    });

    const subscriptions = [
      ...listen(this.custom.controls, change => actions.patch(change)),
      ...listen(this.photo.controls, change => actions.setPhoto(change)),
      this.download.controls.format.valueChanges.subscribe(format => actions.setFormat(format)),
      this.finder.controls.search.valueChanges.subscribe(query => actions.setQuery(query)),
      this.finder.controls.stencil.valueChanges.subscribe(id => actions.jumpTo(id)),
    ];
    inject(DestroyRef).onDestroy(() => subscriptions.forEach(s => s.unsubscribe()));
  }
}
