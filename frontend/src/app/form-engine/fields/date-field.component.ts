import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { BaseFieldComponent } from './base-field.component';

@Component({
  selector: 'app-date-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule,
    MatDatepickerModule, MatNativeDateModule
  ],
  template: `
    @if (isVisible) {
      <mat-form-field appearance="outline" class="full-width">
        <mat-label>{{ field.label }}{{ isRequired ? ' *' : '' }}</mat-label>
        <input
          matInput
          [matDatepicker]="picker"
          [formControl]="$any(control)"
          [placeholder]="field.placeholder ?? 'MM/DD/YYYY'"
          [readonly]="field.readonly ?? false"
          (dateChange)="onValueChange($event.value)"
        />
        <mat-datepicker-toggle matIconSuffix [for]="picker" />
        <mat-datepicker #picker />
        @if (field.hint) { <mat-hint>{{ field.hint }}</mat-hint> }
        @if (isTouched && errorMessage) { <mat-error>{{ errorMessage }}</mat-error> }
      </mat-form-field>
    }
  `,
  styles: [`.full-width { width: 100%; }`]
})
export class DateFieldComponent extends BaseFieldComponent {}
