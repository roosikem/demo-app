import {AfterViewChecked, Directive, ElementRef, inject} from '@angular/core';

// The ngx-bootstrap btnRadioGroup is a Tab stop itself (tabindex 0) and sends its focus on to the checked radio,
// so Shift+Tab from that radio lands on the group and comes straight back: the focus cannot leave backwards.
// The checked radio is the Tab stop already (tabindex 0, the others -1), so the group only needs tabindex -1.
// ngx-bootstrap writes its tabindex again when the group is enabled: set back after each check.
@Directive({
  selector: '[btnRadioGroup][appFfRadioGroup]',
  standalone: true,
})
export class FfRadioGroupDirective implements AfterViewChecked {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  ngAfterViewChecked(): void {
    if (this.host.getAttribute('tabindex') !== '-1') {
      this.host.setAttribute('tabindex', '-1');
    }
  }
}
