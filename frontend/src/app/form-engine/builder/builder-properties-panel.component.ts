import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, OnChanges, inject, signal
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
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';

import { FormField, DependsOnRule, CHOICE_FIELD_TYPES } from '../engine/form-schema.models';

@Component({
  selector: 'app-builder-properties-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatCheckboxModule, MatButtonModule, MatIconModule,
    MatDividerModule, MatTooltipModule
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

        <!-- Tab strip -->
        <div class="tab-bar">
          <button type="button" class="tab-btn" [class.active]="activeTab() === 'basic'"
                  (click)="activeTab.set('basic')">
            <mat-icon>tune</mat-icon> Basic
          </button>
          @if (hasStaticOptions) {
            <button type="button" class="tab-btn" [class.active]="activeTab() === 'options'"
                    (click)="activeTab.set('options')">
              <mat-icon>list</mat-icon> Options
            </button>
          }
          <button type="button" class="tab-btn" [class.active]="activeTab() === 'validation'"
                  (click)="activeTab.set('validation')">
            <mat-icon>verified</mat-icon> Rules
          </button>
          <button type="button" class="tab-btn" [class.active]="activeTab() === 'conditions'"
                  (click)="activeTab.set('conditions')">
            <mat-icon>auto_awesome</mat-icon> Logic
            @if (hasAnyCondition()) { <span class="tab-dot"></span> }
          </button>
        </div>

        <form [formGroup]="propsForm" class="props-form">

          <!-- ═══ BASIC TAB ═══ -->
          <div class="tab-page" [hidden]="activeTab() !== 'basic'">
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
                <input type="checkbox" formControlName="hidden"
                  [attr.disabled]="field!.type === 'hidden' ? true : null" />
                @if (field!.type === 'hidden') {
                  Always hidden <small>(hidden field type)</small>
                } @else {
                  Initially Hidden
                }
              </label>
              <label class="check-label">
                <input type="checkbox" formControlName="disabled" />
                Initially Disabled
              </label>
            </div>

            <!-- Layout subsection -->
            <div class="subsection-label"><mat-icon>grid_view</mat-icon> Layout</div>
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
          </div><!-- /basic tab -->

          <!-- ═══ VALIDATION TAB ═══ -->
          <div class="tab-page" [hidden]="activeTab() !== 'validation'">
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
          </div><!-- /validation tab -->

          <!-- ═══ OPTIONS TAB ═══ -->
          @if (hasStaticOptions) {
            <div class="tab-page" [hidden]="activeTab() !== 'options'">
              <div class="subsection-label"><mat-icon>list</mat-icon> Manual Options</div>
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

              <div class="subsection-label" style="margin-top:14px">
                <mat-icon>cloud_download</mat-icon> Data Source
              </div>
              <div formGroupName="optionsSource" class="api-source-form">

                <div class="field-group">
                  <label>Source Type</label>
                  <select class="prop-select" formControlName="type">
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
            </div><!-- /options tab -->
          }

          <!-- ═══ CONDITIONS (LOGIC) TAB ═══ -->
          <div class="tab-page" [hidden]="activeTab() !== 'conditions'">
            <div class="smart-conditions" [formGroup]="conditionsForm">

              <!-- ── VISIBILITY ─────────────────────────────────── -->
              <div class="sc-section">
                <div class="sc-section-header">
                  <mat-icon class="sc-icon">visibility</mat-icon>
                  <span class="sc-title">When to <strong>show</strong> this field</span>
                </div>

                <div class="sc-mode-pills">
                  <button type="button" class="pill"
                    [class.active]="showModeValue === 'always'"
                    (click)="setMode('showMode', 'always')">
                    Always
                  </button>
                  <button type="button" class="pill"
                    [class.active]="showModeValue === 'when'"
                    (click)="setMode('showMode', 'when')">
                    Only when…
                  </button>
                </div>

                @if (showModeValue === 'when') {
                  <div class="scenario-wrap" formArrayName="showGroups">
                    @for (grp of showGroupsArr.controls; let gi = $index; track gi) {
                      <div class="scenario-card" [formGroupName]="gi">
                        <div class="scenario-head">
                          <span class="scenario-badge">Scenario {{ gi + 1 }}</span>
                          <span class="scenario-hint">All rules below must match</span>
                          @if (showGroupsArr.length > 1) {
                            <button type="button" class="sc-icon-btn danger"
                              (click)="removeShowGroup(gi)" matTooltip="Remove scenario">
                              <mat-icon>close</mat-icon>
                            </button>
                          }
                        </div>

                        <div class="rules-list" formArrayName="rules">
                          @for (rule of getShowRules(gi).controls; let ri = $index; track ri) {
                            <div class="rule-row" [formGroupName]="ri">
                              <!-- Field picker -->
                              <select class="rule-select" formControlName="fieldId">
                                <option value="">Pick a field…</option>
                                @for (f of otherFields(); track f.id) {
                                  <option [value]="f.id">{{ f.label }}</option>
                                }
                              </select>

                              <!-- Operator picker -->
                              <select class="rule-select rule-op" formControlName="operator">
                                @for (op of friendlyOps; track op.value) {
                                  <option [value]="op.value">{{ op.label }}</option>
                                }
                              </select>

                              <!-- Value input — hidden for is_empty / is_not_empty -->
                              @if (!noValueOps.has(rule.get('operator')?.value)) {
                                @if (fieldOptions(rule.get('fieldId')?.value); as opts) {
                                  <!-- Static options field → show a proper dropdown -->
                                  <select class="rule-select rule-val" formControlName="value">
                                    <option value="">Any…</option>
                                    @for (o of opts; track o.value) {
                                      <option [value]="o.value">{{ o.label }}</option>
                                    }
                                  </select>
                                } @else {
                                  <!-- API / text field → show text input with smart hint -->
                                  <input class="rule-input rule-val" formControlName="value"
                                    [placeholder]="fieldValueHint(rule.get('fieldId')?.value)"
                                    [title]="fieldValueTitle(rule.get('fieldId')?.value)" />
                                }
                              }

                              <button type="button" class="sc-icon-btn" (click)="removeShowRule(gi, ri)"
                                [disabled]="getShowRules(gi).length === 1" matTooltip="Remove condition">
                                <mat-icon>remove_circle_outline</mat-icon>
                              </button>
                            </div>
                          }
                        </div>

                        <button type="button" class="sc-link-btn" (click)="addShowRule(gi)">
                          <mat-icon>add</mat-icon> AND — add another condition
                        </button>
                      </div>

                      @if (gi < showGroupsArr.length - 1) {
                        <div class="or-divider"><span>OR</span></div>
                      }
                    }
                  </div>

                  <button type="button" class="sc-outline-btn" (click)="addShowGroup()">
                    <mat-icon>add_circle_outline</mat-icon> OR — add another scenario
                  </button>
                }
              </div>

              <!-- ── REQUIRED ───────────────────────────────────── -->
              <div class="sc-section">
                <div class="sc-section-header">
                  <mat-icon class="sc-icon">star</mat-icon>
                  <span class="sc-title">When <strong>required</strong></span>
                </div>
                <div class="sc-mode-pills">
                  @for (m of ['never','always','when'] ; track m) {
                    <button type="button" class="pill"
                      [class.active]="conditionsForm.get('requiredMode')!.value === m"
                      (click)="setMode('requiredMode', m)">
                      {{ m | titlecase }}
                    </button>
                  }
                </div>
                @if (conditionsForm.get('requiredMode')!.value === 'when') {
                  <div class="simple-rule-row" formGroupName="requiredRule">
                    <ng-container *ngTemplateOutlet="simpleRuleInputs; context: { rulePath: 'requiredRule' }" />
                  </div>
                }
              </div>

              <!-- ── READ-ONLY ──────────────────────────────────── -->
              <div class="sc-section">
                <div class="sc-section-header">
                  <mat-icon class="sc-icon">lock</mat-icon>
                  <span class="sc-title">When <strong>read-only</strong></span>
                </div>
                <div class="sc-mode-pills">
                  @for (m of ['never','always','when'] ; track m) {
                    <button type="button" class="pill"
                      [class.active]="conditionsForm.get('readonlyMode')!.value === m"
                      (click)="setMode('readonlyMode', m)">
                      {{ m | titlecase }}
                    </button>
                  }
                </div>
                @if (conditionsForm.get('readonlyMode')!.value === 'when') {
                  <div class="simple-rule-row" formGroupName="readonlyRule">
                    <ng-container *ngTemplateOutlet="simpleRuleInputs; context: { rulePath: 'readonlyRule' }" />
                  </div>
                }
              </div>

            </div><!-- /smart-conditions -->

            <!-- Shared template for Required / Readonly simple rule inputs.
                 Context: { rulePath: 'requiredRule' | 'readonlyRule' }
                 Each renders independently so their operator checks don't bleed into each other. -->
            <ng-template #simpleRuleInputs let-rulePath="rulePath">
              <!-- Field picker -->
              <select class="rule-select" formControlName="fieldId">
                <option value="">Pick a field…</option>
                @for (f of otherFields(); track f.id) {
                  <option [value]="f.id">{{ f.label }}</option>
                }
              </select>

              <!-- Operator picker -->
              <select class="rule-select rule-op" formControlName="operator">
                @for (op of friendlyOps; track op.value) {
                  <option [value]="op.value">{{ op.label }}</option>
                }
              </select>

              <!-- Value — hidden only when THIS rule's operator needs no value -->
              @if (!noValueOps.has(conditionsForm.get(rulePath + '.operator')?.value)) {
                @if (fieldOptions(conditionsForm.get(rulePath + '.fieldId')?.value); as opts) {
                  <!-- Static options → dropdown -->
                  <select class="rule-select rule-val" formControlName="value">
                    <option value="">Any…</option>
                    @for (o of opts; track o.value) {
                      <option [value]="o.value">{{ o.label }}</option>
                    }
                  </select>
                } @else {
                  <!-- API / free-text field → smart placeholder -->
                  <input class="rule-input rule-val" formControlName="value"
                    [placeholder]="fieldValueHint(conditionsForm.get(rulePath + '.fieldId')?.value)"
                    [title]="fieldValueTitle(conditionsForm.get(rulePath + '.fieldId')?.value)" />
                }
              }
            </ng-template>

          </div><!-- /conditions tab -->

        </form>

        <div class="panel-footer">
          <button class="apply-btn" [class.dirty]="propsForm.dirty" type="button" (click)="save()">
            <mat-icon>check</mat-icon> Apply Changes
            @if (propsForm.dirty) { <span class="unsaved-dot"></span> }
          </button>
          <button class="remove-btn" type="button" (click)="remove.emit(field!.id)" matTooltip="Delete field">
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

    /* ── Tab strip ──────────────────────────────────────────── */
    .tab-bar {
      display: flex;
      gap: 2px;
      padding: 6px 8px 0;
      border-bottom: 1px solid #e2e8f0;
      background: #f8fafc;
      flex-shrink: 0;
    }
    .tab-btn {
      position: relative;
      display: flex;
      align-items: center;
      gap: 4px;
      flex: 1;
      justify-content: center;
      padding: 8px 6px;
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      color: #64748b;
      font-size: 0.74rem;
      font-weight: 600;
      cursor: pointer;
      transition: color 0.15s, border-color 0.15s;
      white-space: nowrap;
    }
    .tab-btn mat-icon { font-size: 15px; width: 15px; height: 15px; }
    .tab-btn:hover { color: #334155; }
    .tab-btn.active { color: #1d4ed8; border-bottom-color: #3b82f6; }
    .tab-dot {
      width: 6px; height: 6px;
      border-radius: 50%;
      background: #10b981;
      flex-shrink: 0;
    }

    .tab-page {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    /* An explicit display overrides the UA [hidden]{display:none}, so re-assert it */
    .tab-page[hidden] { display: none !important; }

    .subsection-label {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #475569;
      padding: 4px 0 2px;
      border-bottom: 1px solid #f1f5f9;
      margin-bottom: 4px;
    }
    .subsection-label mat-icon { font-size: 14px; width: 14px; height: 14px; color: #94a3b8; }

    .props-form {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 8px;
      /* display: flex; */
      flex-direction: column;
      gap: 4px;
      scrollbar-width: thin;
      scrollbar-color: #c8d3e0 transparent;
    }
    .props-form::-webkit-scrollbar { width: 5px; }
    .props-form::-webkit-scrollbar-track { background: transparent; }
    .props-form::-webkit-scrollbar-thumb { background: #d1d9e0; border-radius: 3px; }
    .props-form::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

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

    .options-list, .api-source-form {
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

    /* ── Smart Conditions ───────────────────────────────────────────────── */
    .smart-conditions { display: flex; flex-direction: column; gap: 0; }

    .sc-section {
      padding: 12px 0;
      border-bottom: 1px solid #f1f5f9;
    }
    .sc-section:last-child { border-bottom: none; }

    .sc-section-header {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 10px;
    }
    .sc-icon { font-size: 16px; width: 16px; height: 16px; color: #64748b; }
    .sc-title { font-size: 0.8rem; font-weight: 600; color: #334155; }
    .sc-title strong { color: #1e293b; }

    .sc-mode-pills {
      display: flex;
      gap: 4px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }
    .pill {
      padding: 4px 12px;
      border-radius: 20px;
      border: 1.5px solid #e2e8f0;
      background: #f8fafc;
      font-size: 0.75rem;
      font-weight: 500;
      color: #64748b;
      cursor: pointer;
      transition: all 0.15s;
    }
    .pill:hover { border-color: #94a3b8; color: #334155; }
    .pill.active { border-color: #3b82f6; background: #eff6ff; color: #1d4ed8; font-weight: 600; }

    .scenario-wrap { display: flex; flex-direction: column; gap: 6px; margin-bottom: 8px; }

    .scenario-card {
      border: 1.5px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px;
      background: #fafbfc;
    }
    .scenario-head {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 8px;
    }
    .scenario-badge {
      font-size: 0.68rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      background: #dbeafe;
      color: #1d4ed8;
      padding: 2px 7px;
      border-radius: 10px;
    }
    .scenario-hint { font-size: 0.7rem; color: #94a3b8; flex: 1; }

    .rules-list { display: flex; flex-direction: column; gap: 6px; margin-bottom: 6px; }

    .rule-row {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
    }
    .rule-select, .rule-input {
      flex: 1;
      min-width: 80px;
      padding: 5px 8px;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      font-size: 0.75rem;
      color: #334155;
      background: #fff;
      outline: none;
      transition: border-color 0.15s;
    }
    .rule-select:focus, .rule-input:focus { border-color: #3b82f6; }
    .rule-op { flex: 0 0 auto; min-width: 100px; }
    .rule-val { flex: 0 0 auto; min-width: 90px; }

    .sc-icon-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      border: none;
      background: none;
      cursor: pointer;
      color: #94a3b8;
      border-radius: 4px;
      padding: 0;
      transition: all 0.15s;
      flex-shrink: 0;
    }
    .sc-icon-btn:hover { color: #ef4444; background: #fef2f2; }
    .sc-icon-btn.danger { color: #ef4444; }
    .sc-icon-btn mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .sc-icon-btn:disabled { opacity: 0.3; cursor: default; }

    .sc-link-btn {
      display: flex;
      align-items: center;
      gap: 3px;
      font-size: 0.72rem;
      color: #3b82f6;
      background: none;
      border: none;
      cursor: pointer;
      padding: 2px 0;
      font-weight: 600;
    }
    .sc-link-btn:hover { color: #1d4ed8; }
    .sc-link-btn mat-icon { font-size: 13px; width: 13px; height: 13px; }

    .or-divider {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 2px 0;
    }
    .or-divider::before, .or-divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: #e2e8f0;
    }
    .or-divider span {
      font-size: 0.65rem;
      font-weight: 700;
      text-transform: uppercase;
      color: #94a3b8;
      letter-spacing: 0.1em;
    }

    .sc-outline-btn {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 5px 10px;
      border: 1.5px dashed #cbd5e1;
      border-radius: 8px;
      background: none;
      font-size: 0.73rem;
      color: #64748b;
      cursor: pointer;
      font-weight: 500;
      transition: all 0.15s;
      width: 100%;
      justify-content: center;
      margin-top: 2px;
    }
    .sc-outline-btn:hover { border-color: #3b82f6; color: #3b82f6; background: #eff6ff; }
    .sc-outline-btn mat-icon { font-size: 14px; width: 14px; height: 14px; }

    .simple-rule-row {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
      padding: 8px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
    }
    /* ── End Smart Conditions ───────────────────────────────────────────── */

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
    .apply-btn.dirty { background: #059669; animation: applyPulse 1.6s ease-in-out infinite; }
    .apply-btn.dirty:hover { background: #047857; }
    @keyframes applyPulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(5,150,105,0.4); }
      50%      { box-shadow: 0 0 0 4px rgba(5,150,105,0); }
    }
    .unsaved-dot {
      width: 7px; height: 7px;
      border-radius: 50%;
      background: #fff;
      flex-shrink: 0;
    }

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

  /** Active tab in the drawer. Reset to 'basic' only when a different field is selected. */
  readonly activeTab = signal<'basic' | 'options' | 'validation' | 'conditions'>('basic');
  private _lastFieldId: string | null = null;

  // Lookups rebuilt in ngOnChanges so template-bound helpers don't scan allFields each CD cycle.
  private _otherFields: FormField[] = [];
  private _fieldById = new Map<string, FormField>();

  readonly colOptions = [
    { value: 'full', label: 'Full',  blocks: [true, true, true, true] },
    { value: 3,      label: '3/4',   blocks: [true, true, true, false] },
    { value: 2,      label: '1/2',   blocks: [true, true, false, false] },
    { value: 1,      label: '1/4',   blocks: [true, false, false, false] },
  ];

  setColumn(value: unknown): void {
    this.propsForm.get('layout.column')?.setValue(value);
    this.propsForm.markAsDirty();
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
    return this.field ? CHOICE_FIELD_TYPES.has(this.field.type) : false;
  }

  get sourceType(): string {
    return this.propsForm?.get('optionsSource.type')?.value ?? 'static';
  }

  // ── Smart Conditions helpers ──────────────────────────────────────────────

  /** Friendly operator labels shown to non-tech users */
  readonly friendlyOps = [
    { value: 'equals',       label: 'is' },
    { value: 'not_equals',   label: 'is not' },
    { value: 'contains',     label: 'contains' },
    { value: 'in',           label: 'is one of (comma-sep)' },
    { value: 'not_in',       label: 'is not one of' },
    { value: 'greater_than', label: 'is greater than' },
    { value: 'less_than',    label: 'is less than' },
    { value: 'is_not_empty', label: 'has a value' },
    { value: 'is_empty',     label: 'is empty' },
  ];

  /** Operators that don't need a value input */
  readonly noValueOps = new Set(['is_empty', 'is_not_empty']);

  get conditionsForm(): FormGroup {
    return this.propsForm.get('conditions') as FormGroup;
  }

  get showModeValue(): string {
    return this.conditionsForm?.get('showMode')?.value ?? 'always';
  }

  get showGroupsArr(): FormArray {
    return this.conditionsForm.get('showGroups') as FormArray;
  }

  getShowRules(groupIndex: number): FormArray {
    return (this.showGroupsArr.at(groupIndex) as FormGroup).get('rules') as FormArray;
  }

  addShowGroup(): void {
    this.showGroupsArr.push(this.fb.group({
      rules: this.fb.array([this.buildSimpleRuleFg()])
    }));
    this.propsForm.markAsDirty();
  }

  removeShowGroup(i: number): void {
    this.showGroupsArr.removeAt(i);
    this.propsForm.markAsDirty();
  }

  addShowRule(gi: number): void {
    this.getShowRules(gi).push(this.buildSimpleRuleFg());
    this.propsForm.markAsDirty();
  }

  removeShowRule(gi: number, ri: number): void {
    this.getShowRules(gi).removeAt(ri);
    this.propsForm.markAsDirty();
  }

  hasAnyCondition(): boolean {
    if (!this.conditionsForm) return false;
    return this.showModeValue === 'when' ||
      this.conditionsForm.get('requiredMode')?.value !== 'never' ||
      this.conditionsForm.get('readonlyMode')?.value !== 'never';
  }

  /** Return options for a field if it's a choice field with STATIC options. */
  fieldOptions(fieldId: string): { label: string; value: unknown }[] | null {
    if (!fieldId) return null;
    const f = this._fieldById.get(fieldId);
    if (!f?.options?.length) return null;
    return f.options;
  }

  /**
   * Short placeholder text for the condition value input.
   * For API-driven fields we explain that the user must type the option's VALUE (ID),
   * not its display label — because that's what the form field stores at runtime.
   */
  fieldValueHint(fieldId: string): string {
    if (!fieldId) return 'value';
    const f = this._fieldById.get(fieldId);
    if (!f) return 'value';
    if (f.optionsSource?.type === 'api' || f.optionsSource?.type === 'dependent') {
      return 'e.g. 1  (option ID)';
    }
    if (f.type === 'number') return 'number';
    if (f.type === 'date' || f.type === 'date-time') return 'YYYY-MM-DD';
    return 'value';
  }

  /**
   * Tooltip shown on the input (title attr) explaining what value to enter.
   */
  fieldValueTitle(fieldId: string): string {
    if (!fieldId) return '';
    const f = this._fieldById.get(fieldId);
    if (!f) return '';
    if (f.optionsSource?.type === 'api' || f.optionsSource?.type === 'dependent') {
      return `"${f.label}" loads options from an API. Enter the option's VALUE (ID), not its display label. For example, if Tribunal "Appellate" has id=1, type 1.`;
    }
    return `Enter the value that "${f.label}" must match`;
  }

  // ── Existing helpers ──────────────────────────────────────────────────────

  get optionsArray(): FormArray {
    return this.propsForm.get('options') as FormArray;
  }

  /** Memoized (rebuilt in ngOnChanges) so template bindings don't scan allFields every CD cycle. */
  otherFields(): FormField[] {
    return this._otherFields;
  }

  ngOnChanges(): void {
    // Rebuild the field lookups whenever inputs change (cheap; avoids per-CD scans below)
    this._fieldById = new Map(this.allFields.map(f => [f.id, f]));
    this._otherFields = this.allFields.filter(f => f.id !== this.field?.id);

    // Only (re)build the editing form when a DIFFERENT field is selected.
    // Rebuilding on every allFields change (reorder/duplicate/add elsewhere) would
    // silently wipe the user's unsaved edits on the currently-open field.
    if (this.field && this.field.id !== this._lastFieldId) {
      this.buildForm(this.field);   // fresh form → pristine
      this.activeTab.set('basic');
      this._lastFieldId = this.field.id;
    } else if (!this.field) {
      this._lastFieldId = null;
    }
  }

  /** True when the user has unsaved edits — read by the parent before switching fields. */
  isDirty(): boolean {
    return this.propsForm?.dirty ?? false;
  }

  /** Set a Smart-Conditions mode control and flag the form dirty (setValue alone doesn't). */
  setMode(controlName: string, value: string): void {
    this.conditionsForm.get(controlName)?.setValue(value);
    this.propsForm.markAsDirty();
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
      hidden:       [field.hidden === true || field.type === 'hidden'],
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
      ),
      // ── Smart Conditions ────────────────────────────────────────────────
      conditions: this.buildConditionsForm(field),
    });
  }

  private buildConditionsForm(field: FormField): FormGroup {
    // Detect show mode from visibleWhenGroups
    const hasVwg = Array.isArray(field.visibleWhenGroups) && field.visibleWhenGroups.length > 0;
    const showMode = hasVwg ? 'when' : 'always';
    const showGroups = hasVwg
      ? this.fb.array(field.visibleWhenGroups!.map(group =>
          this.fb.group({
            rules: this.fb.array(group.map(r => this.buildSimpleRuleFg({
              fieldId: r.field, operator: r.operator, value: String(r.value ?? '')
            })))
          })
        ))
      : this.fb.array([this.fb.group({ rules: this.fb.array([this.buildSimpleRuleFg()]) })]);

    // Detect required mode
    const reqRule = (field.dependsOn ?? []).find(r => r.effect === 'require');
    const requiredMode = field.validations?.required ? 'always' : (reqRule ? 'when' : 'never');

    // Detect readonly mode
    const roRule = (field.dependsOn ?? []).find(r => r.effect === 'readonly');
    const readonlyMode = field.readonly ? 'always' : (roRule ? 'when' : 'never');

    return this.fb.group({
      showMode:     [showMode],
      showGroups,
      requiredMode: [requiredMode],
      requiredRule: this.buildSimpleRuleFg(reqRule ? {
        fieldId: reqRule.field, operator: reqRule.operator, value: String(reqRule.value ?? '')
      } : undefined),
      readonlyMode: [readonlyMode],
      readonlyRule: this.buildSimpleRuleFg(roRule ? {
        fieldId: roRule.field, operator: roRule.operator, value: String(roRule.value ?? '')
      } : undefined),
    });
  }

  private buildSimpleRuleFg(r?: { fieldId: string; operator: string; value: string }): FormGroup {
    return this.fb.group({
      fieldId:  [r?.fieldId  ?? ''],
      operator: [r?.operator ?? 'equals'],
      value:    [r?.value    ?? ''],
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

  addOption(): void {
    this.optionsArray.push(this.fb.group({ label: [''], value: [''] }));
    this.propsForm.markAsDirty();
  }

  removeOption(i: number): void {
    this.optionsArray.removeAt(i);
    this.propsForm.markAsDirty();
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

    // ── Convert Smart Conditions → schema format ────────────────────────────
    const cond = raw.conditions;

    // visibleWhenGroups
    let visibleWhenGroups: DependsOnRule[][] | undefined;
    if (cond.showMode === 'when') {
      const built = (cond.showGroups as any[])
        .map((g: any) => (g.rules as any[])
          .filter((r: any) => r.fieldId)
          .map((r: any): DependsOnRule => ({
            field:    r.fieldId,
            operator: r.operator as any,
            value:    r.value || undefined,
            effect:   'show'  // placeholder (not used by visibleWhenGroups resolver)
          }))
        )
        .filter((g: DependsOnRule[]) => g.length > 0);
      visibleWhenGroups = built.length ? built : undefined;
    }

    // required: 'always' → validations.required; 'when' → dependsOn rule
    const baseValidations = this.cleanValidations(raw.validations);
    const validations = {
      ...baseValidations,
      required: (cond.requiredMode === 'always' ? true : (baseValidations?.['required'] ?? false)) as boolean,
    };

    // readonly: 'always' → field.readonly; 'when' → dependsOn rule
    const fieldReadonly = cond.readonlyMode === 'always' ? true : (raw.readonly || undefined);

    // dependsOn: keep existing non-visibility/non-require/non-readonly rules, append new ones
    const keepRules = (raw.dependsOn as DependsOnRule[] ?? [])
      .filter((r: DependsOnRule) => r.field && !['require', 'readonly'].includes(r.effect as string));

    const condRules: DependsOnRule[] = [];
    if (cond.requiredMode === 'when' && cond.requiredRule?.fieldId) {
      condRules.push({
        field: cond.requiredRule.fieldId, operator: cond.requiredRule.operator as any,
        value: cond.requiredRule.value || undefined, effect: 'require'
      });
    }
    if (cond.readonlyMode === 'when' && cond.readonlyRule?.fieldId) {
      condRules.push({
        field: cond.readonlyRule.fieldId, operator: cond.readonlyRule.operator as any,
        value: cond.readonlyRule.value || undefined, effect: 'readonly'
      });
    }
    const dependsOn = [...keepRules, ...condRules];

    const updated: FormField = {
      ...this.field,
      id:              raw.id,
      label:           raw.label,
      placeholder:     raw.placeholder  || undefined,
      hint:            raw.hint         || undefined,
      defaultValue:    raw.defaultValue || undefined,
      readonly:        fieldReadonly,
      hidden:          raw.hidden        || undefined,
      disabled:        raw.disabled      || undefined,
      layout:          raw.layout,
      validations:     validations,
      dependsOn:       dependsOn.length  ? dependsOn : undefined,
      visibleWhenGroups,
      options:         raw.options?.length ? raw.options : undefined,
      optionsSource,
    };

    this.fieldUpdated.emit(updated);
    this.propsForm.markAsPristine();  // edits applied → clear unsaved state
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
