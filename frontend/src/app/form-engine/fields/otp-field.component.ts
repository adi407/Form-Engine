import {
  Component, ChangeDetectionStrategy, signal, ViewChildren,
  QueryList, ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { BaseFieldComponent } from './base-field.component';

const OTP_LENGTH = 6;

@Component({
  selector: 'app-otp-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, MatInputModule, MatFormFieldModule],
  template: `
    @if (isVisible) {
      <div class="field-group">
        <label class="field-label">{{ field.label }}{{ isRequired ? ' *' : '' }}</label>
        <div class="otp-inputs">
          @for (digit of digits(); let i = $index; track i) {
            <input
              #digitInput
              type="text"
              inputmode="numeric"
              maxlength="1"
              [value]="digit"
              [disabled]="isDisabled"
              class="otp-box"
              (input)="onDigitInput($event, i)"
              (keydown)="onKeyDown($event, i)"
              (paste)="onPaste($event)"
            />
          }
        </div>
        @if (field.hint) { <small class="hint">{{ field.hint }}</small> }
        @if (isTouched && errorMessage) { <small class="error">{{ errorMessage }}</small> }
      </div>
    }
  `,
  styles: [`
    .field-group { display: flex; flex-direction: column; gap: 8px; }
    .field-label { font-size: 0.875rem; color: rgba(0,0,0,0.6); font-weight: 500; }
    .otp-inputs { display: flex; gap: 8px; }
    .otp-box {
      width: 48px;
      height: 56px;
      text-align: center;
      font-size: 1.5rem;
      font-weight: 600;
      border: 2px solid #bdbdbd;
      border-radius: 8px;
      outline: none;
      transition: border-color 0.2s;
    }
    .otp-box:focus { border-color: #1976d2; }
    .hint  { color: rgba(0,0,0,0.54); font-size: 0.75rem; }
    .error { color: #f44336; font-size: 0.75rem; }
  `]
})
export class OtpFieldComponent extends BaseFieldComponent {
  @ViewChildren('digitInput') digitInputs!: QueryList<ElementRef<HTMLInputElement>>;

  readonly digits = signal<string[]>(new Array(OTP_LENGTH).fill(''));

  onDigitInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.replace(/\D/g, '');
    input.value = val.charAt(0) ?? '';

    const updated = [...this.digits()];
    updated[index] = input.value;
    this.digits.set(updated);
    this.emitOtp();

    if (input.value && index < OTP_LENGTH - 1) {
      this.digitInputs.get(index + 1)?.nativeElement.focus();
    }
  }

  onKeyDown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace' && !this.digits()[index] && index > 0) {
      this.digitInputs.get(index - 1)?.nativeElement.focus();
    }
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text') ?? '';
    const digits = text.replace(/\D/g, '').slice(0, OTP_LENGTH).split('');
    const updated = new Array(OTP_LENGTH).fill('');
    digits.forEach((d, i) => (updated[i] = d));
    this.digits.set(updated);
    this.emitOtp();

    const inputs = this.digitInputs.toArray();
    inputs.forEach((inp, i) => (inp.nativeElement.value = updated[i]));
    inputs[Math.min(digits.length, OTP_LENGTH - 1)]?.nativeElement.focus();
  }

  private emitOtp(): void {
    const otp = this.digits().join('');
    this.control.setValue(otp);
    this.onValueChange(otp);
  }
}
