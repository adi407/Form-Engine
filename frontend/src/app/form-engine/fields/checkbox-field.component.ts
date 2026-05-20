import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { BaseFieldComponent } from './base-field.component';

@Component({
  selector: 'app-checkbox-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, MatCheckboxModule],
  template: `
    @if (isVisible) {
      <div class="field-group">
        @if (field.type === 'checkbox') {
          <mat-checkbox
            [formControl]="$any(control)"
            [disabled]="isDisabled"
            (change)="onValueChange($event.checked)"
          >
            {{ field.label }}{{ isRequired ? ' *' : '' }}
          </mat-checkbox>
        }

        @if (field.type === 'checkbox-group') {
          <label class="field-label">{{ field.label }}{{ isRequired ? ' *' : '' }}</label>
          @for (opt of field.options ?? []; track opt.value) {
            <mat-checkbox
              [checked]="isChecked(opt.value)"
              [disabled]="isDisabled"
              (change)="toggleOption(opt.value, $event.checked)"
            >
              {{ opt.label }}
            </mat-checkbox>
          }
        }

        @if (field.hint) { <small class="hint">{{ field.hint }}</small> }
        @if (isTouched && errorMessage) {
          <small class="error">{{ errorMessage }}</small>
        }
      </div>
    }
  `,
  styles: [`
    .field-group { display: flex; flex-direction: column; gap: 6px; }
    .field-label { font-size: 0.875rem; color: rgba(0,0,0,0.6); font-weight: 500; }
    .hint  { color: rgba(0,0,0,0.54); font-size: 0.75rem; }
    .error { color: #f44336; font-size: 0.75rem; }
  `]
})
export class CheckboxFieldComponent extends BaseFieldComponent {

  isChecked(value: unknown): boolean {
    const current = this.control.value as unknown[];
    return Array.isArray(current) && current.includes(value);
  }

  toggleOption(value: unknown, checked: boolean): void {
    const current: unknown[] = Array.isArray(this.control.value)
      ? [...this.control.value]
      : [];

    const updated = checked
      ? [...new Set([...current, value])]
      : current.filter(v => v !== value);

    this.control.setValue(updated);
    this.onValueChange(updated);
  }
}
