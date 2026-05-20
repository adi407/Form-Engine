import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, OnChanges, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormArray
} from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';

import { FormField, DependsOnRule } from '../engine/form-schema.models';

@Component({
  selector: 'app-builder-properties-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatCheckboxModule, MatButtonModule, MatIconModule,
    MatExpansionModule, MatDividerModule, MatTooltipModule
  ],
  template: `
    @if (!field) {
      <div class="empty-state">
        <div class="empty-icon-wrap">
          <mat-icon>touch_app</mat-icon>
        </div>
        <p class="empty-title">No field selected</p>
        <p class="empty-sub">Click a field in the canvas to edit its properties</p>
      </div>
    } @else {
      <div class="panel-wrapper">
        <div class="panel-header">
          <div class="field-type-chip">{{ field.type }}</div>
          <span class="panel-title">{{ field.label }}</span>
        </div>

        <form [formGroup]="propsForm" class="props-form">

          <!-- Basic -->
          <mat-expansion-panel expanded class="prop-panel">
            <mat-expansion-panel-header>
              <mat-panel-title class="panel-section-title">
                <mat-icon>tune</mat-icon> Basic
              </mat-panel-title>
            </mat-expansion-panel-header>
            <div class="field-group">
              <label>Field ID</label>
              <input class="prop-input mono" formControlName="id" />
            </div>
            <div class="field-group">
              <label>Label</label>
              <input class="prop-input" formControlName="label" />
            </div>
            <div class="field-group">
              <label>Placeholder</label>
              <input class="prop-input" formControlName="placeholder" />
            </div>
            <div class="field-group">
              <label>Hint / Helper Text</label>
              <input class="prop-input" formControlName="hint" />
            </div>
            <div class="field-group">
              <label>Default Value</label>
              <input class="prop-input" formControlName="defaultValue" />
            </div>
            <div class="checkbox-group">
              <label class="check-label">
                <input type="checkbox" formControlName="readonly" />
                Read Only
              </label>
              <label class="check-label">
                <input type="checkbox" formControlName="hidden" />
                Initially Hidden
              </label>
              <label class="check-label">
                <input type="checkbox" formControlName="disabled" />
                Initially Disabled
              </label>
            </div>
          </mat-expansion-panel>

          <!-- Layout -->
          <mat-expansion-panel class="prop-panel">
            <mat-expansion-panel-header>
              <mat-panel-title class="panel-section-title">
                <mat-icon>grid_view</mat-icon> Layout
              </mat-panel-title>
            </mat-expansion-panel-header>
            <div formGroupName="layout" class="layout-section">

              <div class="field-group">
                <label>Column Width</label>
                <div class="col-picker">
                  @for (opt of colOptions; track opt.value) {
                    <button
                      type="button"
                      class="col-btn"
                      [class.active]="propsForm.get('layout.column')?.value === opt.value"
                      (click)="setColumn(opt.value)"
                      [matTooltip]="opt.label"
                    >
                      <span class="col-visual">
                        @for (block of opt.blocks; track $index) {
                          <span class="col-block" [class.filled]="block"></span>
                        }
                      </span>
                      <span class="col-label">{{ opt.label }}</span>
                    </button>
                  }
                </div>
                <!-- Live preview of selected column -->
                <div class="col-preview-bar">
                  <div class="col-preview-fill"
                       [style.width]="colPreviewWidth(propsForm.get('layout.column')?.value)">
                  </div>
                </div>
              </div>

              <div class="field-group" style="margin-top:8px">
                <label>Order</label>
                <input class="prop-input" type="number" formControlName="order" />
              </div>
            </div>
          </mat-expansion-panel>

          <!-- Validations -->
          <mat-expansion-panel class="prop-panel">
            <mat-expansion-panel-header>
              <mat-panel-title class="panel-section-title">
                <mat-icon>verified</mat-icon> Validations
              </mat-panel-title>
            </mat-expansion-panel-header>
            <div formGroupName="validations" class="val-grid">
              <label class="check-label full-width">
                <input type="checkbox" formControlName="required" />
                Required field
              </label>
              <div class="field-group">
                <label>Min Length</label>
                <input class="prop-input" type="number" formControlName="minLength" />
              </div>
              <div class="field-group">
                <label>Max Length</label>
                <input class="prop-input" type="number" formControlName="maxLength" />
              </div>
              <div class="field-group">
                <label>Min Value</label>
                <input class="prop-input" type="number" formControlName="min" />
              </div>
              <div class="field-group">
                <label>Max Value</label>
                <input class="prop-input" type="number" formControlName="max" />
              </div>
              <div class="field-group full-width">
                <label>Pattern (regex)</label>
                <input class="prop-input mono" formControlName="pattern" placeholder="^[a-z]+$" />
              </div>
              <label class="check-label">
                <input type="checkbox" formControlName="email" />
                Email format
              </label>
              <label class="check-label">
                <input type="checkbox" formControlName="url" />
                URL format
              </label>
            </div>
          </mat-expansion-panel>

          <!-- Options (select / radio / checkbox-group) -->
          @if (hasStaticOptions) {
            <mat-expansion-panel class="prop-panel">
              <mat-expansion-panel-header>
                <mat-panel-title class="panel-section-title">
                  <mat-icon>list</mat-icon> Options
                </mat-panel-title>
              </mat-expansion-panel-header>
              <div formArrayName="options" class="options-list">
                @for (opt of optionsArray.controls; let i = $index; track i) {
                  <div [formGroupName]="i" class="option-row">
                    <input class="prop-input" formControlName="label" placeholder="Label" />
                    <input class="prop-input mono" formControlName="value" placeholder="value" />
                    <button class="icon-btn warn" type="button" (click)="removeOption(i)">
                      <mat-icon>remove</mat-icon>
                    </button>
                  </div>
                }
                <button class="add-btn" type="button" (click)="addOption()">
                  <mat-icon>add</mat-icon> Add Option
                </button>
              </div>
            </mat-expansion-panel>
          }

          <!-- API Options Source -->
          @if (hasApiOptions) {
            <mat-expansion-panel class="prop-panel">
              <mat-expansion-panel-header>
                <mat-panel-title class="panel-section-title">
                  <mat-icon>cloud_download</mat-icon> Data Source
                </mat-panel-title>
              </mat-expansion-panel-header>
              <div formGroupName="optionsSource" class="api-source-form">

                <div class="field-group">
                  <label>Source Type</label>
                  <select class="prop-select" formControlName="type" (change)="onSourceTypeChange()">
                    <option value="static">Static (manual options)</option>
                    <option value="api">API endpoint</option>
                    <option value="dependent">Dependent on another field</option>
                  </select>
                </div>

                @if (sourceType === 'api' || sourceType === 'dependent') {
                  <div class="field-group">
                    <label>
                      API URL
                      @if (sourceType === 'dependent') {
                        <span class="label-hint">Use <code>[parentValue]</code> token</span>
                      }
                    </label>
                    <input class="prop-input mono"
                           formControlName="url"
                           [placeholder]="sourceType === 'dependent' ? 'https://api.example.com/options?parent=PARENT_VALUE' : 'https://api.example.com/options'" />
                  </div>
                  <div class="two-col">
                    <div class="field-group">
                      <label>Label Key</label>
                      <input class="prop-input mono" formControlName="labelKey" placeholder="label" />
                    </div>
                    <div class="field-group">
                      <label>Value Key</label>
                      <input class="prop-input mono" formControlName="valueKey" placeholder="value" />
                    </div>
                  </div>
                }

                @if (sourceType === 'dependent') {
                  <div class="field-group">
                    <label>Parent Field</label>
                    <select class="prop-select" formControlName="parentFieldId">
                      <option value="">— Select parent field —</option>
                      @for (f of otherFields(); track f.id) {
                        <option [value]="f.id">{{ f.label }} ({{ f.id }})</option>
                      }
                    </select>
                    <small class="hint-text">The selected parent field's value replaces the PARENT_VALUE token in the URL</small>
                  </div>
                }
              </div>
            </mat-expansion-panel>
          }

          <!-- Dependency Rules -->
          <mat-expansion-panel class="prop-panel">
            <mat-expansion-panel-header>
              <mat-panel-title class="panel-section-title">
                <mat-icon>device_hub</mat-icon> Conditions
                @if (dependsOnArray.length > 0) {
                  <span class="badge-count">{{ dependsOnArray.length }}</span>
                }
              </mat-panel-title>
            </mat-expansion-panel-header>
            <div formArrayName="dependsOn" class="deps-list">
              @for (rule of dependsOnArray.controls; let i = $index; track i) {
                <div [formGroupName]="i" class="dep-rule">
                  <div class="dep-row">
                    <div class="field-group">
                      <label>When field</label>
                      <select class="prop-select" formControlName="field">
                        <option value="">— choose field —</option>
                        @for (f of otherFields(); track f.id) {
                          <option [value]="f.id">{{ f.label }}</option>
                        }
                      </select>
                    </div>
                    <div class="field-group">
                      <label>Operator</label>
                      <select class="prop-select" formControlName="operator">
                        <option value="equals">equals</option>
                        <option value="not_equals">not equals</option>
                        <option value="contains">contains</option>
                        <option value="greater_than">greater than</option>
                        <option value="less_than">less than</option>
                        <option value="in">in (comma-sep)</option>
                        <option value="not_in">not in</option>
                        <option value="is_empty">is empty</option>
                        <option value="is_not_empty">is not empty</option>
                      </select>
                    </div>
                  </div>
                  <div class="dep-row">
                    <div class="field-group">
                      <label>Value</label>
                      <input class="prop-input" formControlName="value" placeholder="comparison value" />
                    </div>
                    <div class="field-group">
                      <label>Effect</label>
                      <select class="prop-select" formControlName="effect">
                        <option value="show">show</option>
                        <option value="hide">hide</option>
                        <option value="enable">enable</option>
                        <option value="disable">disable</option>
                        <option value="require">require</option>
                        <option value="set_value">set value</option>
                      </select>
                    </div>
                    <div class="field-group">
                      <label>Logic</label>
                      <select class="prop-select" formControlName="logic">
                        <option value="AND">AND</option>
                        <option value="OR">OR</option>
                      </select>
                    </div>
                  </div>
                  <button class="remove-rule-btn" type="button" (click)="removeRule(i)">
                    <mat-icon>delete</mat-icon> Remove rule
                  </button>
                  <mat-divider />
                </div>
              }
              <button class="add-btn" type="button" (click)="addRule()">
                <mat-icon>add</mat-icon> Add Condition
              </button>
            </div>
          </mat-expansion-panel>

        </form>

        <div class="panel-footer">
          <button class="apply-btn" type="button" (click)="save()">
            <mat-icon>check</mat-icon> Apply Changes
          </button>
          <button class="remove-btn" type="button" (click)="remove.emit(field!.id)">
            <mat-icon>delete</mat-icon>
          </button>
        </div>
      </div>
    }
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;        /* fill the .properties-panel flex column */
      min-height: 0;  /* required so overflow-y: auto triggers on .props-form */
      background: #fff;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      padding: 32px;
      text-align: center;
    }
    .empty-icon-wrap {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: #f1f5f9;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 16px;
    }
    .empty-icon-wrap mat-icon { font-size: 28px; width: 28px; height: 28px; color: #94a3b8; }
    .empty-title { font-size: 0.875rem; font-weight: 600; color: #475569; margin: 0 0 4px; }
    .empty-sub { font-size: 0.78rem; color: #94a3b8; margin: 0; }

    .panel-wrapper {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 0;
      overflow: hidden;
    }

    .panel-header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 14px 16px 10px;
      border-bottom: 1px solid #e2e8f0;
      flex-shrink: 0;
    }
    .field-type-chip {
      font-size: 0.65rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      padding: 3px 8px;
      background: #dbeafe;
      color: #1e40af;
      border-radius: 10px;
    }
    .panel-title {
      font-size: 0.85rem;
      font-weight: 600;
      color: #1e293b;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .props-form {
      flex: 1;
      min-height: 0;       /* required: lets flexbox child actually scroll */
      overflow-y: auto;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      scrollbar-width: thin;
      scrollbar-color: #c8d3e0 transparent;
    }
    .props-form::-webkit-scrollbar { width: 5px; }
    .props-form::-webkit-scrollbar-track { background: transparent; }
    .props-form::-webkit-scrollbar-thumb { background: #d1d9e0; border-radius: 3px; }
    .props-form::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

    .prop-panel {
      border: none !important;
      border-radius: 8px !important;
      box-shadow: none !important;
      background: #f8fafc !important;
      margin-bottom: 4px !important;
    }

    ::ng-deep .prop-panel .mat-expansion-panel-body {
      padding: 8px 12px 12px !important;
    }
    ::ng-deep .prop-panel .mat-expansion-panel-header {
      padding: 0 12px !important;
      height: 42px !important;
    }

    .panel-section-title {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.78rem;
      font-weight: 600;
      color: #475569;
    }
    .panel-section-title mat-icon { font-size: 15px; width: 15px; height: 15px; }

    .badge-count {
      background: #dbeafe;
      color: #1e40af;
      font-size: 0.65rem;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 8px;
      margin-left: 4px;
    }

    .field-group {
      display: flex;
      flex-direction: column;
      gap: 3px;
      margin-bottom: 8px;
    }
    .field-group label {
      font-size: 0.72rem;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .field-group.full-width { grid-column: 1 / -1; }

    .prop-input {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 6px 8px;
      font-size: 0.82rem;
      color: #1e293b;
      outline: none;
      transition: border-color 0.15s;
      width: 100%;
      box-sizing: border-box;
    }
    .prop-input:focus { border-color: #3b82f6; }
    .prop-input.mono { font-family: monospace; font-size: 0.78rem; color: #475569; }

    .prop-select {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 6px 8px;
      font-size: 0.82rem;
      color: #1e293b;
      outline: none;
      width: 100%;
      cursor: pointer;
    }

    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }

    /* ── Column picker ──────────────────────────────── */
    .layout-section { display: flex; flex-direction: column; gap: 4px; }

    .col-picker {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 4px;
    }

    .col-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 8px 4px 6px;
      background: #f8fafc;
      border: 2px solid #e2e8f0;
      border-radius: 7px;
      cursor: pointer;
      transition: all 0.15s;
    }
    .col-btn:hover { border-color: #93c5fd; background: #eff6ff; }
    .col-btn.active { border-color: #3b82f6; background: #eff6ff; }

    .col-visual {
      display: flex;
      gap: 2px;
      width: 100%;
      justify-content: center;
    }
    .col-block {
      height: 8px;
      flex: 1;
      border-radius: 2px;
      background: #e2e8f0;
      transition: background 0.15s;
    }
    .col-block.filled { background: #3b82f6; }
    .col-btn.active .col-block.filled { background: #1e40af; }

    .col-label {
      font-size: 0.62rem;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .col-btn.active .col-label { color: #1e40af; }

    .col-preview-bar {
      height: 6px;
      background: #f1f5f9;
      border-radius: 3px;
      margin-top: 6px;
      overflow: hidden;
    }
    .col-preview-fill {
      height: 100%;
      background: linear-gradient(90deg, #3b82f6, #60a5fa);
      border-radius: 3px;
      transition: width 0.25s ease;
    }

    .val-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }

    .checkbox-group {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      padding: 6px 0;
    }
    .check-label {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 0.8rem;
      color: #475569;
      cursor: pointer;
      user-select: none;
    }
    .check-label.full-width { grid-column: 1 / -1; }

    .options-list, .deps-list, .api-source-form {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .option-row {
      display: grid;
      grid-template-columns: 1fr 1fr auto;
      gap: 6px;
      align-items: center;
    }

    .dep-rule {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-bottom: 8px;
    }
    .dep-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
      gap: 6px;
    }

    .icon-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border: none;
      border-radius: 5px;
      cursor: pointer;
      background: transparent;
      transition: all 0.15s;
      flex-shrink: 0;
    }
    .icon-btn mat-icon { font-size: 15px; width: 15px; height: 15px; }
    .icon-btn.warn { color: #94a3b8; }
    .icon-btn.warn:hover { color: #ef4444; background: #fef2f2; }

    .add-btn {
      display: flex;
      align-items: center;
      gap: 4px;
      background: none;
      border: 1px dashed #cbd5e1;
      border-radius: 6px;
      color: #64748b;
      font-size: 0.78rem;
      padding: 5px 10px;
      cursor: pointer;
      transition: all 0.15s;
      margin-top: 4px;
    }
    .add-btn:hover { border-color: #3b82f6; color: #3b82f6; }
    .add-btn mat-icon { font-size: 14px; width: 14px; height: 14px; }

    .remove-rule-btn {
      display: flex;
      align-items: center;
      gap: 4px;
      background: none;
      border: none;
      color: #ef4444;
      font-size: 0.75rem;
      cursor: pointer;
      padding: 2px 0;
      align-self: flex-start;
    }
    .remove-rule-btn mat-icon { font-size: 13px; width: 13px; height: 13px; }

    .label-hint {
      font-weight: 400;
      color: #94a3b8;
      font-size: 0.68rem;
      margin-left: 4px;
    }
    .hint-text { font-size: 0.7rem; color: #94a3b8; margin-top: 2px; }

    .panel-footer {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 16px;
      border-top: 1px solid #e2e8f0;
      flex-shrink: 0;
    }

    .apply-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: 1;
      padding: 8px 16px;
      background: #1e40af;
      border: none;
      border-radius: 7px;
      color: #fff;
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s;
      justify-content: center;
    }
    .apply-btn:hover { background: #1d4ed8; }
    .apply-btn mat-icon { font-size: 15px; width: 15px; height: 15px; }

    .remove-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      background: none;
      border: 1px solid #fca5a5;
      border-radius: 7px;
      color: #ef4444;
      cursor: pointer;
      transition: all 0.15s;
    }
    .remove-btn:hover { background: #fef2f2; }
    .remove-btn mat-icon { font-size: 18px; width: 18px; height: 18px; }
  `]
})
export class BuilderPropertiesPanelComponent implements OnChanges {
  @Input() field: FormField | null = null;
  @Input() allFields: FormField[] = [];
  @Output() fieldUpdated = new EventEmitter<FormField>();
  @Output() remove = new EventEmitter<string>();

  private readonly fb = inject(FormBuilder);

  propsForm!: FormGroup;

  readonly colOptions = [
    { value: 'full', label: 'Full',  blocks: [true, true, true, true] },
    { value: 3,      label: '3/4',   blocks: [true, true, true, false] },
    { value: 2,      label: '1/2',   blocks: [true, true, false, false] },
    { value: 1,      label: '1/4',   blocks: [true, false, false, false] },
  ];

  setColumn(value: unknown): void {
    this.propsForm.get('layout.column')?.setValue(value);
  }

  colPreviewWidth(val: unknown): string {
    switch (val) {
      case 1:      return '25%';
      case 2:      return '50%';
      case 3:      return '75%';
      case 'full': return '100%';
      default:     return '100%';
    }
  }

  get hasStaticOptions(): boolean {
    const t = this.field?.type;
    return t === 'select' || t === 'multi-select' || t === 'radio' || t === 'checkbox-group';
  }

  get hasApiOptions(): boolean {
    return this.hasStaticOptions;
  }

  get sourceType(): string {
    return this.propsForm?.get('optionsSource.type')?.value ?? 'static';
  }

  get dependsOnArray(): FormArray {
    return this.propsForm.get('dependsOn') as FormArray;
  }

  get optionsArray(): FormArray {
    return this.propsForm.get('options') as FormArray;
  }

  otherFields(): FormField[] {
    return this.allFields.filter(f => f.id !== this.field?.id);
  }

  ngOnChanges(): void {
    if (this.field) {
      this.buildForm(this.field);
    }
  }

  onSourceTypeChange(): void {
    // force re-render by triggering CD
  }

  private buildForm(field: FormField): void {
    const srcType = field.optionsSource?.type ?? 'static';
    this.propsForm = this.fb.group({
      id:           [field.id, Validators.required],
      label:        [field.label, Validators.required],
      placeholder:  [field.placeholder ?? ''],
      hint:         [field.hint ?? ''],
      defaultValue: [field.defaultValue ?? ''],
      readonly:     [field.readonly ?? false],
      hidden:       [field.hidden === true],
      disabled:     [field.disabled === true],
      layout: this.fb.group({
        column: [field.layout?.column ?? 'full'],
        order:  [field.layout?.order ?? 0]
      }),
      validations: this.fb.group({
        required:  [field.validations?.required ?? false],
        minLength: [field.validations?.minLength ?? null],
        maxLength: [field.validations?.maxLength ?? null],
        min:       [field.validations?.min ?? null],
        max:       [field.validations?.max ?? null],
        pattern:   [field.validations?.pattern ?? ''],
        email:     [field.validations?.email ?? false],
        url:       [field.validations?.url ?? false],
      }),
      optionsSource: this.fb.group({
        type:          [srcType],
        url:           [field.optionsSource?.url ?? ''],
        labelKey:      [field.optionsSource?.labelKey ?? 'label'],
        valueKey:      [field.optionsSource?.valueKey ?? 'value'],
        parentFieldId: [field.optionsSource?.parentFieldId ?? ''],
      }),
      dependsOn: this.fb.array(
        (field.dependsOn ?? []).map(r => this.buildRuleGroup(r))
      ),
      options: this.fb.array(
        (field.options ?? []).map(o => this.fb.group({ label: [o.label], value: [o.value] }))
      )
    });
  }

  private buildRuleGroup(rule?: Partial<DependsOnRule>): FormGroup {
    return this.fb.group({
      field:    [rule?.field ?? ''],
      operator: [rule?.operator ?? 'equals'],
      value:    [rule?.value ?? ''],
      effect:   [rule?.effect ?? 'show'],
      logic:    [rule?.logic ?? 'AND']
    });
  }

  addRule(): void {
    this.dependsOnArray.push(this.buildRuleGroup());
  }

  removeRule(i: number): void {
    this.dependsOnArray.removeAt(i);
  }

  addOption(): void {
    this.optionsArray.push(this.fb.group({ label: [''], value: [''] }));
  }

  removeOption(i: number): void {
    this.optionsArray.removeAt(i);
  }

  save(): void {
    if (this.propsForm.invalid || !this.field) return;
    const raw = this.propsForm.value;

    const srcType = raw.optionsSource?.type;
    let optionsSource = undefined;
    if (srcType !== 'static' && raw.optionsSource?.url) {
      optionsSource = {
        type: srcType,
        url: raw.optionsSource.url,
        labelKey: raw.optionsSource.labelKey || 'label',
        valueKey: raw.optionsSource.valueKey || 'value',
        ...(srcType === 'dependent' && raw.optionsSource.parentFieldId
          ? { parentFieldId: raw.optionsSource.parentFieldId }
          : {})
      };
    }

    const updated: FormField = {
      ...this.field,
      id:           raw.id,
      label:        raw.label,
      placeholder:  raw.placeholder || undefined,
      hint:         raw.hint || undefined,
      defaultValue: raw.defaultValue || undefined,
      readonly:     raw.readonly || undefined,
      hidden:       raw.hidden || undefined,
      disabled:     raw.disabled || undefined,
      layout:       raw.layout,
      validations:  this.cleanValidations(raw.validations),
      dependsOn:    raw.dependsOn?.filter((r: DependsOnRule) => r.field),
      options:      raw.options?.length ? raw.options : undefined,
      optionsSource,
    };

    this.fieldUpdated.emit(updated);
  }

  private cleanValidations(v: Record<string, unknown>): Record<string, unknown> | undefined {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(v)) {
      if (val !== null && val !== '' && val !== false) {
        clean[key] = val;
      }
    }
    return Object.keys(clean).length ? clean : undefined;
  }
}
