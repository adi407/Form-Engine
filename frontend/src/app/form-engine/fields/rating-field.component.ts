import {
  Component, ChangeDetectionStrategy, signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { BaseFieldComponent } from './base-field.component';

@Component({
  selector: 'app-rating-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    @if (isVisible) {
      <div class="field-group">
        <label class="field-label">{{ field.label }}{{ isRequired ? ' *' : '' }}</label>
        <div class="stars">
          @for (star of stars; track star) {
            <mat-icon
              class="star"
              [class.filled]="star <= (hovered() || control.value)"
              [class.disabled]="isDisabled"
              (mouseenter)="hovered.set(star)"
              (mouseleave)="hovered.set(0)"
              (click)="setRating(star)"
            >
              {{ star <= (hovered() || control.value) ? 'star' : 'star_border' }}
            </mat-icon>
          }
        </div>
        @if (field.hint) { <small class="hint">{{ field.hint }}</small> }
        @if (isTouched && errorMessage) { <small class="error">{{ errorMessage }}</small> }
      </div>
    }
  `,
  styles: [`
    .field-group { display: flex; flex-direction: column; gap: 4px; }
    .field-label { font-size: 0.875rem; color: rgba(0,0,0,0.6); font-weight: 500; }
    .stars { display: flex; gap: 4px; }
    .star {
      cursor: pointer;
      color: #bdbdbd;
      font-size: 2rem;
      transition: color 0.15s;
      user-select: none;
    }
    .star.filled { color: #fbc02d; }
    .star.disabled { cursor: default; }
    .hint  { color: rgba(0,0,0,0.54); font-size: 0.75rem; }
    .error { color: #f44336; font-size: 0.75rem; }
  `]
})
export class RatingFieldComponent extends BaseFieldComponent {
  readonly stars = [1, 2, 3, 4, 5];
  readonly hovered = signal(0);

  setRating(star: number): void {
    if (this.isDisabled) return;
    this.control.setValue(star);
    this.onValueChange(star);
  }
}
