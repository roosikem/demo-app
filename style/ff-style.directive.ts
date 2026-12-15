import {Directive, ElementRef, inject, Input, Renderer2, RendererStyleFlags2} from '@angular/core';

/** CSS property (dashed, e.g. 'background-color' or '--p') -> value; null, undefined or '' removes it. */
export type FfStyles = Readonly<Record<string, string | number | null | undefined>>;

// Runtime style values (colours, sizes, positions) set from code, like a [style.x] binding: the templates use no
// style bindings (lint rule no-inline-styles), and a CSS class cannot hold a value that is only known at runtime.
@Directive({
  selector: '[appFfStyle]',
  standalone: true,
})
export class FfStyleDirective {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private applied: string[] = [];

  @Input() set appFfStyle(styles: FfStyles | null | undefined) {
    const next = styles ?? {};
    const names = Object.keys(next);
    const el = this.element.nativeElement;
    for (const name of this.applied) {
      if (!names.includes(name)) {
        this.renderer.removeStyle(el, name, RendererStyleFlags2.DashCase);
      }
    }
    for (const name of names) {
      const value = next[name];
      if (value === null || value === undefined || value === '') {
        this.renderer.removeStyle(el, name, RendererStyleFlags2.DashCase);
      } else {
        // DashCase: el.style.setProperty, which takes custom properties (--p) too; CSP-safe like a style binding
        this.renderer.setStyle(el, name, String(value), RendererStyleFlags2.DashCase);
      }
    }
    this.applied = names;
  }
}
