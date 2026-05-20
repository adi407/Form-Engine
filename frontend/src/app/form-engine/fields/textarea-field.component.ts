import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { BaseFieldComponent } from './base-field.component';

@Component({
  selector: 'app-textarea-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule],
  template: `
    @if (isVisible) {
      <mat-form-field appearance="outline" class="full-width">
        <mat-label>{{ field.label }}{{ isRequired ? ' *' : '' }}</mat-label>
        <textarea
          matInput
          [formControl]="$any(control)"
          [placeholder]="field.placeholder ?? ''"
          [readonly]="field.readonly ?? false"
          rows="4"
          (blur)="onValueChange(control.value)"
        ></textarea>
        @if (field.hint) { <mat-hint>{{ field.hint }}</mat-hint> }
        @if (isTouched && errorMessage) { <mat-error>{{ errorMessage }}</mat-error> }
      </mat-form-field>
    }
  `,
  styles: [`.full-width { width: 100%; }`]
})
export class TextareaFieldComponent extends BaseFieldComponent {}
