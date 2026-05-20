import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { BaseFieldComponent } from './base-field.component';

@Component({
  selector: 'app-text-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatIconModule
  ],
  template: `
    @if (isVisible) {
      <mat-form-field appearance="outline" class="full-width">
        <mat-label>{{ field.label }}{{ isRequired ? ' *' : '' }}</mat-label>
        <input
          matInput
          [type]="inputType"
          [formControl]="$any(control)"
          [placeholder]="field.placeholder ?? ''"
          [readonly]="field.readonly ?? false"
          (blur)="onValueChange(control.value)"
        />
        @if (field.hint) {
          <mat-hint>{{ field.hint }}</mat-hint>
        }
        @if (isTouched && errorMessage) {
          <mat-error>{{ errorMessage }}</mat-error>
        }
      </mat-form-field>
    }
  `,
  styles: [`.full-width { width: 100%; }`]
})
export class TextFieldComponent extends BaseFieldComponent {
  get inputType(): string {
    switch (this.field.type) {
      case 'email':    return 'email';
      case 'password': return 'password';
      case 'number':   return 'number';
      case 'phone':    return 'tel';
      default:         return 'text';
    }
  }
}
