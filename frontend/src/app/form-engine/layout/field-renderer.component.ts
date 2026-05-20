import {
  Component, Input, ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup } from '@angular/forms';

import { FormField } from '../engine/form-schema.models';
import { TextFieldComponent } from '../fields/text-field.component';
import { TextareaFieldComponent } from '../fields/textarea-field.component';
import { SelectFieldComponent } from '../fields/select-field.component';
import { RadioFieldComponent } from '../fields/radio-field.component';
import { CheckboxFieldComponent } from '../fields/checkbox-field.component';
import { DateFieldComponent } from '../fields/date-field.component';
import { SliderFieldComponent } from '../fields/slider-field.component';
import { RatingFieldComponent } from '../fields/rating-field.component';
import { FileUploadFieldComponent } from '../fields/file-upload-field.component';
import { OtpFieldComponent } from '../fields/otp-field.component';
import { RepeaterFieldComponent } from '../fields/repeater-field.component';
import { HiddenFieldComponent } from '../fields/hidden-field.component';

@Component({
  selector: 'app-field-renderer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    TextFieldComponent,
    TextareaFieldComponent,
    SelectFieldComponent,
    RadioFieldComponent,
    CheckboxFieldComponent,
    DateFieldComponent,
    SliderFieldComponent,
    RatingFieldComponent,
    FileUploadFieldComponent,
    OtpFieldComponent,
    RepeaterFieldComponent,
    HiddenFieldComponent
  ],
  template: `
    <div [class]="columnClass">
      @switch (field.type) {
        @case ('text') {
          <app-text-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('email') {
          <app-text-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('password') {
          <app-text-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('number') {
          <app-text-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('phone') {
          <app-text-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('textarea') {
          <app-textarea-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('rich-text') {
          <app-textarea-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('select') {
          <app-select-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('multi-select') {
          <app-select-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('radio') {
          <app-radio-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('checkbox') {
          <app-checkbox-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('checkbox-group') {
          <app-checkbox-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('date') {
          <app-date-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('date-range') {
          <app-date-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('time') {
          <app-text-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('file') {
          <app-file-upload-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('image') {
          <app-file-upload-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('slider') {
          <app-slider-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('rating') {
          <app-rating-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('otp') {
          <app-otp-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('repeater') {
          <app-repeater-field [field]="field" [formGroup]="formGroup" />
        }
        @case ('hidden') {
          <app-hidden-field [field]="field" [formGroup]="formGroup" />
        }
        @default {
          <app-text-field [field]="field" [formGroup]="formGroup" />
        }
      }
    </div>
  `
})
export class FieldRendererComponent {
  @Input({ required: true }) field!: FormField;
  @Input({ required: true }) formGroup!: FormGroup;

  get columnClass(): string {
    const col = this.field.layout?.column;
    switch (col) {
      case 1:      return 'col-span-3';
      case 2:      return 'col-span-6';
      case 3:      return 'col-span-9';
      case 'full': return 'col-span-12';
      default:     return 'col-span-12';
    }
  }
}
