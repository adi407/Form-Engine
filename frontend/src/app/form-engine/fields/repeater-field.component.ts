import {
  Component, ChangeDetectionStrategy, OnInit, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';

import { BaseFieldComponent } from './base-field.component';
import { FieldRendererComponent } from '../layout/field-renderer.component';
import { FormField } from '../engine/form-schema.models';

@Component({
  selector: 'app-repeater-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatButtonModule, MatIconModule, MatCardModule,
    FieldRendererComponent
  ],
  template: `
    @if (isVisible) {
      <div class="repeater-wrapper">
        <div class="repeater-header">
          <label class="field-label">{{ field.label }}{{ isRequired ? ' *' : '' }}</label>
          <button
            mat-stroked-button
            color="primary"
            type="button"
            [disabled]="isDisabled || rows.length >= maxRows"
            (click)="addRow()"
          >
            <mat-icon>add</mat-icon>
            {{ field.repeater?.addLabel ?? 'Add Row' }}
          </button>
        </div>

        @for (row of rows.controls; let i = $index; track i) {
          <mat-card class="repeater-row">
            <mat-card-content>
              <div class="row-fields">
                @for (subField of subFields; track subField.id) {
                  <app-field-renderer
                    [field]="subField"
                    [formGroup]="$any(row)"
                  />
                }
              </div>
            </mat-card-content>
            <mat-card-actions>
              <button
                mat-icon-button
                color="warn"
                type="button"
                [disabled]="isDisabled || rows.length <= minRows"
                (click)="removeRow(i)"
              >
                <mat-icon>delete</mat-icon>
              </button>
            </mat-card-actions>
          </mat-card>
        }

        @if (field.hint) { <small class="hint">{{ field.hint }}</small> }
        @if (isTouched && errorMessage) { <small class="error">{{ errorMessage }}</small> }
      </div>
    }
  `,
  styles: [`
    .repeater-wrapper { display: flex; flex-direction: column; gap: 12px; }
    .repeater-header { display: flex; justify-content: space-between; align-items: center; }
    .field-label { font-size: 0.875rem; color: rgba(0,0,0,0.6); font-weight: 500; }
    .repeater-row { border: 1px solid #e0e0e0; }
    .row-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
    .hint  { color: rgba(0,0,0,0.54); font-size: 0.75rem; }
    .error { color: #f44336; font-size: 0.75rem; }
  `]
})
export class RepeaterFieldComponent extends BaseFieldComponent implements OnInit {
  rows!: FormArray;
  subFields: FormField[] = [];

  get minRows(): number { return this.field.repeater?.minRows ?? 0; }
  get maxRows(): number { return this.field.repeater?.maxRows ?? 50; }

  override onInit(): void {
    this.subFields = this.field.repeater?.fields ?? [];
    this.rows = new FormArray<FormGroup>([]);

    for (let i = 0; i < Math.max(this.minRows, 1); i++) {
      this.addRow();
    }

    this.formGroup.setControl(this.field.id, this.rows);
  }

  addRow(): void {
    const group = new FormGroup({});
    this.subFields.forEach(f => group.addControl(f.id, new FormControl(f.defaultValue ?? null)));
    this.rows.push(group);
    this.emitRows();
  }

  removeRow(index: number): void {
    this.rows.removeAt(index);
    this.emitRows();
  }

  private emitRows(): void {
    this.onValueChange(this.rows.value);
  }
}
