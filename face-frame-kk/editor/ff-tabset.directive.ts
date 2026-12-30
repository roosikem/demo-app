import {ChangeDetectorRef, DestroyRef, Directive, ElementRef, inject, Input} from '@angular/core';
import {TabsetComponent} from 'ngx-bootstrap/tabs';

/** What the tabset shows that it does not take as an input. */
export interface FfTabsetState {
  /** the tablist label (aria-label) */
  readonly label: string;
  /** the active tab, set on the tabs with [active] */
  readonly active: string;
}

// The ngx-bootstrap tabset takes its tablist label as a property, not an input, and a tab set active with [active]
// does not mark the tabset for rendering (ngx-bootstrap 20 in an app whose components default to OnPush). This input
// is set before the tabset renders, in the same pass; markForCheck renders the tabset with it.
// Arrow keys, Home and End move the focus between this tabset's own tabs. ngx-bootstrap's own handler counts every
// tab link inside the tabset, also those of a tabset in one of its panels (the ring style tabs), and would jump there.
@Directive({
  selector: 'tabset[appFfTabset]',
  standalone: true,
})
export class FfTabsetDirective {
  private readonly tabset = inject(TabsetComponent);
  // on a component's element this is the component's own view
  private readonly view = inject(ChangeDetectorRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    // capture: runs before ngx-bootstrap's keydown handler on the tab's list item
    const onKey = (event: KeyboardEvent) => this.moveFocus(event);
    this.host.addEventListener('keydown', onKey, true);
    inject(DestroyRef).onDestroy(() => this.host.removeEventListener('keydown', onKey, true));
  }

  @Input({required: true}) set appFfTabset(state: FfTabsetState) {
    this.tabset.ariaLabel = state.label;
    this.view.markForCheck();
  }

  private moveFocus(event: KeyboardEvent): void {
    // by role, not by class: the classes may change with the app's styles
    const links = Array.from(this.host.querySelectorAll<HTMLElement>(':scope > ul > li > [role="tab"]'));
    const at = links.indexOf(event.target as HTMLElement);
    // a key in a panel, or on a tab of a tabset inside a panel: not this tabset's
    if (at < 0) {
      return;
    }
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = (at + 1) % links.length;
        break;
      case 'ArrowLeft':
        next = (at - 1 + links.length) % links.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = links.length - 1;
        break;
      default:
        return; // Enter and Space: ngx-bootstrap selects the tab
    }
    event.preventDefault();
    event.stopPropagation();
    links[next].focus();
  }
}
