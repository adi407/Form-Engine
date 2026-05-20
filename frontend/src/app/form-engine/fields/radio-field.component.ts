import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatRadioModule } from '@angular/material/radio';
import { BaseFieldComponent } from './base-field.component';

@Component({
  selector: 'app-radio-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, MatRadioModule],
  template: `
    @if (isVisible) {
      <div class="field-group">
        <label class="field-label">{{ field.label }}{{ isRequired ? ' *' : '' }}</label>
        <mat-radio-group
          [formControl]="$any(control)"
          [disabled]="isDisabled"
          (change)="onValueChange($event.value)"
          class="radio-group"
        >
          @for (opt of field.options ?? []; track opt.value) {
            <mat-radio-button [value]="opt.value">{{ opt.label }}</mat-radio-button>
          }
        </mat-radio-group>
        @if (field.hint) { <small class="hint">{{ field.hint }}</small> }
        @if (isTouched && errorMessage) {
          <small class="error">{{ errorMessage }}</small>
        }
      </div>
    }
  `,
  styles: [`
    .field-group { display: flex; flex-direction: column; gap: 8px; }
    .field-label { font-size: 0.875rem; color: rgba(0,0,0,0.6); font-weight: 500; }
    .radio-group { display: flex; flex-direction: column; gap: 4px; }
    .hint  { color: rgba(0,0,0,0.54); font-size: 0.75rem; }
    .error { color: #f44336; font-size: 0.75rem; }
  `]
})
export class RadioFieldComponent extends BaseFieldComponent {}
