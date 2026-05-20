import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { BaseFieldComponent } from './base-field.component';

@Component({
  selector: 'app-hidden-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `<input type="hidden" [formControl]="$any(control)" />`
})
export class HiddenFieldComponent extends BaseFieldComponent {}
