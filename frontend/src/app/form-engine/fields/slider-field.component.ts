import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatSliderModule } from '@angular/material/slider';
import { BaseFieldComponent } from './base-field.component';

@Component({
  selector: 'app-slider-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, MatSliderModule],
  template: `
    @if (isVisible) {
      <div class="field-group">
        <label class="field-label">
          {{ field.label }}{{ isRequired ? ' *' : '' }}:
          <strong>{{ control.value }}</strong>
        </label>
        <mat-slider
          [min]="field.validations?.min ?? 0"
          [max]="field.validations?.max ?? 100"
          [step]="1"
          [disabled]="isDisabled"
          class="full-width"
        >
          <input
            matSliderThumb
            [formControl]="$any(control)"
            (valueChange)="onValueChange($event)"
          />
        </mat-slider>
        @if (field.hint) { <small class="hint">{{ field.hint }}</small> }
        @if (isTouched && errorMessage) { <small class="error">{{ errorMessage }}</small> }
      </div>
    }
  `,
  styles: [`
    .field-group  { display: flex; flex-direction: column; gap: 4px; }
    .field-label  { font-size: 0.875rem; color: rgba(0,0,0,0.6); font-weight: 500; }
    .full-width   { width: 100%; }
    .hint  { color: rgba(0,0,0,0.54); font-size: 0.75rem; }
    .error { color: #f44336; font-size: 0.75rem; }
  `]
})
export class SliderFieldComponent extends BaseFieldComponent {}
