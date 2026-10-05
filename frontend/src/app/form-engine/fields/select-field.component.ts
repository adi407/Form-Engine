import {
  Component, ChangeDetectionStrategy, OnInit, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { takeUntil } from 'rxjs/operators';

import { BaseFieldComponent } from './base-field.component';
import { OptionsResolverService } from '../engine/options-resolver.service';
import { FieldOption } from '../engine/form-schema.models';

@Component({
  selector: 'app-select-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatSelectModule, MatProgressSpinnerModule
  ],
  template: `
    @if (isVisible) {
      <mat-form-field appearance="outline" class="full-width">
        <mat-label>{{ field.label }}{{ isRequired ? ' *' : '' }}</mat-label>

        @if (isLoading) {
          <mat-spinner matPrefix diameter="18" style="margin-right:8px" />
        }

        <mat-select
          [formControl]="$any(control)"
          [multiple]="field.type === 'multi-select'"
          [class.field-readonly]="isReadonly"
          (selectionChange)="onValueChange($event.value)"
        >
          @for (opt of resolvedOptions; track opt.value) {
            <mat-option [value]="opt.value">{{ opt.label }}</mat-option>
          }
        </mat-select>

        @if (field.hint) { <mat-hint>{{ field.hint }}</mat-hint> }
        @if (isTouched && errorMessage) { <mat-error>{{ errorMessage }}</mat-error> }
      </mat-form-field>
    }
  `,
  styles: [`.full-width { width: 100%; } :host .field-readonly { opacity: 0.7; pointer-events: none; }`]
})
export class SelectFieldComponent extends BaseFieldComponent implements OnInit {
  private readonly optionsResolver = inject(OptionsResolverService);

  resolvedOptions: FieldOption[] = [];

  override onInit(): void {
    const isDependent = this.field.optionsSource?.type === 'dependent';

    // For dependent dropdowns, skip the initial resolve — options only load
    // once a parent value is chosen. For static/api fields, load immediately.
    if (!isDependent) {
      this.optionsResolver.resolveOptions(this.field).subscribe(opts => {
        this.resolvedOptions = opts;
        this.cdr.markForCheck();
      });
    }

    if (isDependent) {
      const parentFieldId = this.extractParentFieldId();
      if (parentFieldId) {
        this.watchParentValue(parentFieldId);
      }
    }
  }

  private watchParentValue(parentFieldId: string): void {
    const parentControl = this.formGroup.get(parentFieldId);
    if (!parentControl) return;

    // ── Catch-up load ────────────────────────────────────────────────────────
    // This component is often created AFTER the parent already emitted its
    // first value (because visibleWhenGroups hid it until the parent was set).
    // valueChanges only fires on FUTURE changes, so we must seed options from
    // the parent's current value right now.
    const currentVal = parentControl.value;
    if (currentVal !== null && currentVal !== undefined && currentVal !== '') {
      this.optionsResolver.resolveOptions(this.field, currentVal).subscribe(opts => {
        this.resolvedOptions = opts;
        this.cdr.markForCheck();
      });
    }

    // ── Future changes ───────────────────────────────────────────────────────
    parentControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(val => {
        // Clear options and reset child value while parent loads
        this.resolvedOptions = [];
        this.control.setValue(null, { emitEvent: false });
        this.cdr.markForCheck();

        if (val === null || val === undefined || val === '') return;

        this.optionsResolver.resolveOptions(this.field, val).subscribe(opts => {
          this.resolvedOptions = opts;
          this.cdr.markForCheck();
        });
      });
  }

  private extractParentFieldId(): string | null {
    const url = this.field.optionsSource?.url ?? '';
    const match = url.match(/\{\{(\w+)\}\}/);
    return match ? match[1] : null;
  }
}
