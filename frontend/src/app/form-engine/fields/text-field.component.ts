import {
  Component, ChangeDetectionStrategy, OnInit, inject, signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpClient } from '@angular/common/http';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, takeUntil, catchError, filter } from 'rxjs/operators';
import { of } from 'rxjs';

import { BaseFieldComponent } from './base-field.component';

@Component({
  selector: 'app-text-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatIconModule,
    MatProgressSpinnerModule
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
          [readonly]="isReadonly"
          (blur)="onValueChange(control.value)"
          (input)="onInput($event)"
        />

        @if (autoFilling()) {
          <mat-spinner matSuffix diameter="16" style="margin-right:8px" />
        }

        @if (autoFillSuccess()) {
          <mat-icon matSuffix style="color:#16a34a;font-size:18px">check_circle</mat-icon>
        }

        @if (autoFillError()) {
          <mat-icon matSuffix style="color:#dc2626;font-size:18px"
                    [title]="autoFillError()!">error_outline</mat-icon>
        }

        @if (field.hint && !autoFillError()) {
          <mat-hint>{{ field.hint }}</mat-hint>
        }
        @if (autoFillError()) {
          <mat-hint class="error-hint">{{ autoFillError() }}</mat-hint>
        }
        @if (isTouched && errorMessage) {
          <mat-error>{{ errorMessage }}</mat-error>
        }
      </mat-form-field>
    }
  `,
  styles: [`
    .full-width { width: 100%; }
    .error-hint { color: #dc2626 !important; }
  `]
})
export class TextFieldComponent extends BaseFieldComponent implements OnInit {
  private readonly http = inject(HttpClient);

  // Auto-fill UI state
  readonly autoFilling    = signal(false);
  readonly autoFillSuccess = signal(false);
  readonly autoFillError  = signal<string | null>(null);

  private readonly inputSubject$ = new Subject<string>();

  get inputType(): string {
    switch (this.field.type) {
      case 'email':    return 'email';
      case 'password': return 'password';
      case 'number':   return 'number';
      case 'phone':    return 'tel';
      default:         return 'text';
    }
  }

  override onInit(): void {
    if (this.field.autoFill) {
      this.setupAutoFill();
    }
  }

  onInput(event: Event): void {
    if (!this.field.autoFill) return;
    const value = (event.target as HTMLInputElement).value;
    this.inputSubject$.next(value);
  }

  private setupAutoFill(): void {
    const cfg = this.field.autoFill!;
    const triggerLen = cfg.triggerLength ?? 6;
    const debounceMs = cfg.debounceMs ?? 500;

    this.inputSubject$.pipe(
      debounceTime(debounceMs),
      distinctUntilChanged(),
      // Only trigger when value reaches exact trigger length
      filter(val => val?.length === triggerLen),
      switchMap(val => {
        // Reset states
        this.autoFillSuccess.set(false);
        this.autoFillError.set(null);
        this.autoFilling.set(true);
        this.cdr.markForCheck();

        const url = cfg.url.replace(/\{\{value\}\}/gi, encodeURIComponent(val));

        return this.http.get<unknown[]>(url).pipe(
          catchError(() => {
            this.autoFilling.set(false);
            this.autoFillError.set('Invalid pincode or lookup failed');
            this.cdr.markForCheck();
            return of([]);
          })
        );
      }),
      takeUntil(this.destroy$)
    ).subscribe(results => {
      this.autoFilling.set(false);
      this.cdr.markForCheck();

      const data = Array.isArray(results) ? results[0] : results;

      if (!data) {
        this.autoFillError.set('No details found for this pincode');
        return;
      }

      // Map response keys → form fields
      let anySet = false;
      for (const [targetFieldId, responseKey] of Object.entries(cfg.fields)) {
        const value = this.getNestedValue(data as Record<string, unknown>, responseKey);
        if (value !== null && value !== undefined) {
          // Update the reactive FormControl (triggers valueChanges → dependent dropdowns reload)
          const control = this.formGroup.get(targetFieldId);
          if (control) {
            control.setValue(value, { emitEvent: true });
          }
          // Also update the form engine's internal state
          this.formState.setValue(targetFieldId, value);
          anySet = true;
        }
      }

      if (anySet) {
        this.autoFillSuccess.set(true);
        // Clear success icon after 3s
        setTimeout(() => {
          this.autoFillSuccess.set(false);
          this.cdr.markForCheck();
        }, 3000);
      } else {
        this.autoFillError.set('No matching data found');
      }
    });
  }

  /** Resolve dot-notation keys like "address.state" from a nested object */
  private getNestedValue(obj: Record<string, unknown>, key: string): unknown {
    return key.split('.').reduce<unknown>((cur, k) => {
      if (cur && typeof cur === 'object') {
        return (cur as Record<string, unknown>)[k];
      }
      return undefined;
    }, obj);
  }
}
