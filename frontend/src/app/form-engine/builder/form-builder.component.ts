import {
  Component, OnInit, OnDestroy, ChangeDetectionStrategy,
  signal, computed, inject, Output, EventEmitter, Input
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CdkDragDrop, DragDropModule, moveItemInArray, CdkDrag, CdkDropList
} from '@angular/cdk/drag-drop';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatChipsModule } from '@angular/material/chips';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDialogModule } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { Subject, takeUntil } from 'rxjs';

import { FormField, FormSchema, FieldType, LayoutType, SubmitConfig } from '../engine/form-schema.models';
import { BuilderFieldPaletteComponent } from './builder-field-palette.component';
import { BuilderPropertiesPanelComponent } from './builder-properties-panel.component';
import { FormRendererComponent } from '../layout/form-renderer.component';

let fieldCounter = 0;

function createDefaultField(type: FieldType): FormField {
  const id = `${type}_${++fieldCounter}`;
  const label = `${type.charAt(0).toUpperCase() + type.slice(1).replace(/-/g, ' ')} Field`;
  const base: FormField = {
    id,
    type,
    label,
    placeholder: '',
    layout: { column: 'full', order: fieldCounter },
    validations: {}
  };

  if (['select', 'multi-select', 'radio', 'checkbox-group'].includes(type)) {
    base.options = [
      { label: 'Option A', value: 'a' },
      { label: 'Option B', value: 'b' }
    ];
  }
  if (type === 'slider') {
    base.slider = { min: 0, max: 100, step: 1, showValue: true };
  }
  if (type === 'instruction') {
    base.instruction = { content: 'Add your instruction text here.', contentType: 'text' };
  }

  return base;
}

@Component({
  selector: 'app-form-builder',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule, DragDropModule,
    MatButtonModule, MatIconModule, MatToolbarModule,
    MatInputModule, MatFormFieldModule, MatSelectModule,
    MatDividerModule, MatTooltipModule, MatMenuModule,
    MatChipsModule, MatBadgeModule, MatDialogModule,
    MatTabsModule, MatSnackBarModule,
    ScrollingModule,
    BuilderFieldPaletteComponent, BuilderPropertiesPanelComponent,
    FormRendererComponent
  ],
  template: `
    <div class="builder-shell">

      <!-- Top Bar -->
      <div class="builder-topbar">
        <div class="topbar-meta">
          <div class="form-identity">
            <mat-icon class="form-icon">dynamic_form</mat-icon>
            <div class="meta-inputs" [formGroup]="metaForm">
              <input class="meta-input name-input" formControlName="name" placeholder="Form name…" />
              <span class="meta-sep">/</span>
              <input class="meta-input slug-input" formControlName="slug" placeholder="slug" />
              <div class="layout-select-wrapper">
                <mat-icon class="layout-icon">view_quilt</mat-icon>
                <select class="native-select" formControlName="layout">
                  <option value="single-page">Single Page</option>
                  <option value="wizard">Wizard</option>
                  <option value="tabs">Tabs</option>
                  <option value="accordion">Accordion</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div class="topbar-actions">
          <!-- Mode toggle -->
          <div class="mode-switcher">
            <button class="mode-btn" [class.active]="!showPreview()" (click)="setMode('edit')">
              <mat-icon>edit</mat-icon> Editor
            </button>
            <button class="mode-btn" [class.active]="showPreview() && activeTab() === 'preview'" (click)="setMode('preview')">
              <mat-icon>preview</mat-icon> Preview
            </button>
            <button class="mode-btn" [class.active]="showPreview() && activeTab() === 'settings'" (click)="setMode('settings')">
              <mat-icon>settings</mat-icon> Settings
            </button>
          </div>

          <!-- Export menu -->
          <button class="topbar-btn" [matMenuTriggerFor]="exportMenu" matTooltip="Export">
            <mat-icon>ios_share</mat-icon>
            <span>Export</span>
          </button>
          <mat-menu #exportMenu="matMenu">
            <button mat-menu-item (click)="exportJson()">
              <mat-icon>download</mat-icon> Download JSON
            </button>
            <button mat-menu-item (click)="copyShareUrl()">
              <mat-icon>link</mat-icon> Copy Share URL
            </button>
            <button mat-menu-item (click)="copyEmbedCode()">
              <mat-icon>code</mat-icon> Copy Embed Code
            </button>
            <button mat-menu-item (click)="copyAngularCode()">
              <mat-icon>integration_instructions</mat-icon> Angular Snippet
            </button>
          </mat-menu>

          <!-- Save button -->
          <button class="topbar-btn save-btn" (click)="onSave()" [disabled]="metaForm.invalid">
            <mat-icon>save</mat-icon>
            <span>{{ initialSchema ? 'Update' : 'Save' }}</span>
          </button>
        </div>
      </div>

      <!-- Builder Body -->
      <div class="builder-body">

        @if (!showPreview()) {
          <!-- ── EDITOR MODE ────────────────────────────── -->
          <aside class="palette-panel">
            <app-builder-field-palette (addField)="onAddField($event)" />
          </aside>

          <main class="canvas-panel" cdkScrollable>
            <div class="canvas-inner">
              <div class="canvas-topbar">
                <span class="canvas-count">
                  <mat-icon>layers</mat-icon>
                  {{ fields().length }} field{{ fields().length !== 1 ? 's' : '' }}
                </span>
                @if (fields().length === 0) {
                  <span class="canvas-hint">Click or drag field types from the left panel</span>
                }
                @if (fields().length > 0) {
                  <button class="clear-btn" (click)="clearCanvas()" matTooltip="Clear all fields">
                    <mat-icon>clear_all</mat-icon>
                  </button>
                }
              </div>

              <div
                class="canvas-drop-zone"
                cdkDropList
                id="canvas-list"
                [cdkDropListData]="fields()"
                [cdkDropListConnectedTo]="['palette-list']"
                (cdkDropListDropped)="onDrop($event)"
              >
                @for (field of fields(); track field.id; let i = $index) {
                  <div
                    class="canvas-card"
                    [class.selected]="selectedFieldId() === field.id"
                    cdkDrag
                    [cdkDragData]="field"
                    cdkDragBoundary=".canvas-drop-zone"
                    (click)="selectField(field.id)"
                  >
                    <!-- Floating preview shown while dragging -->
                    <div *cdkDragPreview class="canvas-card-preview">
                      <mat-icon class="preview-grip">drag_indicator</mat-icon>
                      <span class="preview-type-badge">{{ field.type }}</span>
                      <span class="preview-label">{{ field.label }}</span>
                    </div>

                    <!-- Drop slot placeholder -->
                    <div *cdkDragPlaceholder class="drop-slot">
                      <span class="drop-slot-label">
                        <mat-icon>arrow_downward</mat-icon>
                        Drop here
                      </span>
                    </div>

                    <div class="card-handle" cdkDragHandle>
                      <mat-icon>drag_indicator</mat-icon>
                    </div>

                    <div class="card-type-badge" [attr.data-type]="field.type">
                      {{ field.type }}
                    </div>

                    <div class="card-info">
                      <span class="card-label">{{ field.label }}</span>
                      <span class="card-id">{{ field.id }}</span>
                    </div>

                    <div class="card-badges">
                      @if (field.validations?.required) {
                        <span class="badge badge-req" matTooltip="Required">R</span>
                      }
                      @if (field.dependsOn?.length) {
                        <span class="badge badge-dep" matTooltip="Has conditions">
                          <mat-icon>device_hub</mat-icon>
                        </span>
                      }
                      @if (field.optionsSource?.type === 'api') {
                        <span class="badge badge-api" matTooltip="API-driven">API</span>
                      }
                    </div>

                    <button class="card-delete" (click)="removeField(field.id); $event.stopPropagation()"
                            matTooltip="Remove field">
                      <mat-icon>close</mat-icon>
                    </button>
                  </div>
                }

                @if (fields().length === 0) {
                  <div class="empty-canvas">
                    <div class="empty-icon">
                      <mat-icon>drag_indicator</mat-icon>
                    </div>
                    <p class="empty-title">Drag fields here to build your form</p>
                    <p class="empty-sub">Or click any field type in the left panel</p>
                  </div>
                }
              </div>
            </div>
          </main>

          <aside class="properties-panel">
            <app-builder-properties-panel
              [field]="selectedField()"
              [allFields]="fields()"
              (fieldUpdated)="onFieldUpdated($event)"
              (remove)="removeField($event)"
            />
          </aside>

        } @else if (activeTab() === 'preview') {
          <!-- ── PREVIEW MODE ───────────────────────────── -->
          <div class="preview-panel">
            <div class="preview-toolbar">
              <div class="preview-info">
                <mat-icon class="preview-icon">preview</mat-icon>
                <span class="preview-title">Live Preview</span>
                <span class="preview-layout-badge">{{ metaForm.value.layout }}</span>
                <span class="preview-field-count">{{ fields().length }} field{{ fields().length !== 1 ? 's' : '' }}</span>
              </div>
              <div class="preview-device-toggle">
                <button class="device-btn" [class.active]="previewDevice() === 'desktop'"
                        (click)="previewDevice.set('desktop')" matTooltip="Desktop">
                  <mat-icon>desktop_windows</mat-icon>
                </button>
                <button class="device-btn" [class.active]="previewDevice() === 'tablet'"
                        (click)="previewDevice.set('tablet')" matTooltip="Tablet">
                  <mat-icon>tablet</mat-icon>
                </button>
                <button class="device-btn" [class.active]="previewDevice() === 'mobile'"
                        (click)="previewDevice.set('mobile')" matTooltip="Mobile">
                  <mat-icon>phone_android</mat-icon>
                </button>
              </div>
            </div>

            <div class="preview-stage">
              @if (fields().length === 0) {
                <div class="preview-empty">
                  <mat-icon>dynamic_form</mat-icon>
                  <p>Add fields in the Editor to see a live preview here</p>
                </div>
              } @else {
                <div class="preview-device-frame" [attr.data-device]="previewDevice()">
                  <!-- Browser chrome -->
                  <div class="browser-chrome">
                    <div class="chrome-dots">
                      <span class="dot dot-red"></span>
                      <span class="dot dot-yellow"></span>
                      <span class="dot dot-green"></span>
                    </div>
                    <div class="chrome-url">
                      <mat-icon class="url-lock">lock</mat-icon>
                      <span>formengine.local / {{ metaForm.value.slug || 'untitled-form' }}</span>
                    </div>
                  </div>
                  <!-- Form content -->
                  <div class="preview-content">
                    <div class="preview-form-header">
                      <h2>{{ metaForm.value.name || 'Untitled Form' }}</h2>
                    </div>
                    <app-form-renderer [formSchema]="previewSchema()" />
                  </div>
                </div>
              }
            </div>
          </div>

        } @else {
          <!-- ── SETTINGS MODE ──────────────────────────── -->
          <div class="settings-panel">
            <div class="settings-header">
              <mat-icon>tune</mat-icon>
              <span>Form Settings</span>
            </div>
            <div class="settings-body" [formGroup]="submitConfigForm">
              <div class="settings-section">
                <h4>Submission API</h4>
                <div class="setting-row">
                  <label>Endpoint URL</label>
                  <input class="settings-input" formControlName="apiEndpoint" placeholder="https://api.example.com/submit" />
                </div>
                <div class="setting-row">
                  <label>Method</label>
                  <select class="settings-select" formControlName="method">
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="PATCH">PATCH</option>
                  </select>
                </div>
                <div class="setting-row">
                  <label>Submit Button Label</label>
                  <input class="settings-input" formControlName="label" placeholder="Submit" />
                </div>
                <div class="setting-row">
                  <label>Success Message</label>
                  <input class="settings-input" formControlName="successMessage" placeholder="Form submitted successfully!" />
                </div>
                <div class="setting-row">
                  <label>Redirect After Submit</label>
                  <input class="settings-input" formControlName="redirectUrl" placeholder="https://..." />
                </div>
              </div>

              <div class="settings-section">
                <div class="settings-section-header">
                  <h4>Custom Headers</h4>
                  <button class="add-header-btn" type="button" (click)="addHeader()">
                    <mat-icon>add</mat-icon> Add Header
                  </button>
                </div>

                <div formArrayName="headers" class="headers-list">
                  @for (hdr of headersArray.controls; let i = $index; track i) {
                    <div [formGroupName]="i" class="header-row">
                      <input class="settings-input" formControlName="key" placeholder="Header name" />
                      <input class="settings-input" formControlName="value" placeholder="Value" />
                      <button class="icon-btn warn" type="button" (click)="removeHeader(i)">
                        <mat-icon>delete</mat-icon>
                      </button>
                    </div>
                  }
                  @if (headersArray.length === 0) {
                    <p class="empty-note">No custom headers. Click "Add Header" to add one.</p>
                  }
                </div>
              </div>

              <div class="settings-section">
                <h4>Behaviour</h4>
                <div class="setting-checkbox">
                  <input type="checkbox" id="resetAfter" formControlName="resetAfterSubmit" />
                  <label for="resetAfter">Reset form after submit</label>
                </div>
                <div class="setting-checkbox">
                  <input type="checkbox" id="includeFormId" formControlName="includeFormId" />
                  <label for="includeFormId">Include form ID in payload</label>
                </div>
              </div>

              <button class="save-settings-btn" type="button" (click)="onSave()">
                <mat-icon>save</mat-icon> Save Form
              </button>
            </div>
          </div>
        }

      </div>
    </div>

    <!-- Toast overlay -->
    @if (toastMsg()) {
      <div class="toast-overlay" [class]="'toast-' + toastType()">
        <mat-icon>{{ toastType() === 'success' ? 'check_circle' : 'info' }}</mat-icon>
        {{ toastMsg() }}
      </div>
    }
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }

    /* fill :host so the topbar + body can split the height */
    .builder-shell {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }

    /* ── Top Bar ──────────────────────────────────────── */
    .builder-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 16px;
      height: 56px;
      background: #0f172a;
      border-bottom: 1px solid #1e293b;
      flex-shrink: 0;
      gap: 16px;
    }

    .topbar-meta { display: flex; align-items: center; flex: 1; min-width: 0; }

    .form-identity {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .form-icon { color: #3b82f6; font-size: 20px; width: 20px; height: 20px; flex-shrink: 0; }

    .meta-inputs {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }

    .meta-input {
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 6px;
      color: #e2e8f0;
      padding: 5px 10px;
      font-size: 0.875rem;
      outline: none;
      transition: border-color 0.15s;
    }
    .meta-input:focus { border-color: #3b82f6; }
    .name-input { width: 180px; font-weight: 600; }
    .slug-input { width: 140px; font-family: monospace; color: #94a3b8; font-size: 0.8rem; }

    .meta-sep { color: #475569; font-size: 1.2rem; }

    .layout-select-wrapper {
      display: flex;
      align-items: center;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 6px;
      padding: 0 8px;
      gap: 4px;
    }
    .layout-icon { font-size: 16px; width: 16px; height: 16px; color: #64748b; }
    .native-select {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 0.8rem;
      padding: 5px 2px;
      outline: none;
      cursor: pointer;
    }
    .native-select option { background: #1e293b; }

    .topbar-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .mode-switcher {
      display: flex;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 3px;
      gap: 2px;
    }
    .mode-btn {
      display: flex;
      align-items: center;
      gap: 5px;
      background: transparent;
      border: none;
      border-radius: 5px;
      color: #64748b;
      font-size: 0.78rem;
      font-weight: 500;
      padding: 5px 10px;
      cursor: pointer;
      transition: all 0.15s;
    }
    .mode-btn mat-icon { font-size: 15px; width: 15px; height: 15px; }
    .mode-btn:hover { color: #94a3b8; background: #0f172a; }
    .mode-btn.active { background: #1e40af; color: #fff; }

    .topbar-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 7px;
      color: #94a3b8;
      font-size: 0.8rem;
      font-weight: 500;
      padding: 6px 12px;
      cursor: pointer;
      transition: all 0.15s;
    }
    .topbar-btn:hover { border-color: #475569; color: #e2e8f0; background: #293548; }
    .topbar-btn mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .save-btn {
      background: #1e40af;
      border-color: #1e40af;
      color: #fff;
      font-weight: 600;
    }
    .save-btn:hover { background: #1d4ed8; border-color: #1d4ed8; }
    .save-btn:disabled { background: #334155; border-color: #334155; color: #64748b; cursor: not-allowed; }

    /* ── Builder Body ─────────────────────────────────── */
    .builder-body {
      display: flex;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }

    /* ── Palette Panel ────────────────────────────────── */
    .palette-panel {
      width: 200px;
      min-width: 200px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      border-right: 1px solid #1e293b;
    }

    /* ── Canvas ───────────────────────────────────────── */
    .canvas-panel {
      flex: 1;
      background: #f1f5f9;
      overflow-y: auto;
    }

    .canvas-inner {
      max-width: 760px;
      margin: 0 auto;
      padding: 24px 20px;
    }

    .canvas-topbar {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 16px;
    }
    .canvas-count {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 0.8rem;
      font-weight: 600;
      color: #475569;
    }
    .canvas-count mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .canvas-hint { font-size: 0.78rem; color: #94a3b8; }
    .clear-btn {
      margin-left: auto;
      display: flex;
      align-items: center;
      background: none;
      border: none;
      color: #94a3b8;
      cursor: pointer;
      padding: 4px;
      border-radius: 4px;
      transition: color 0.15s;
    }
    .clear-btn:hover { color: #ef4444; }
    .clear-btn mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .canvas-drop-zone {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-height: 320px;
    }

    .canvas-card {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      background: #fff;
      border: 2px solid #e2e8f0;
      border-radius: 10px;
      cursor: pointer;
      transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;
      position: relative;
      will-change: transform;
    }
    .canvas-card:hover { border-color: #93c5fd; box-shadow: 0 2px 8px rgba(59,130,246,0.1); }
    .canvas-card.selected { border-color: #3b82f6; background: #eff6ff; box-shadow: 0 2px 12px rgba(59,130,246,0.15); }
    /* While a card is being dragged, the original fades to signal it's "lifted" */
    .canvas-card.cdk-drag-placeholder { opacity: 0 !important; }
    /* Sibling cards glide into position smoothly */
    .cdk-drop-list-dragging .canvas-card:not(.cdk-drag-placeholder) {
      transition: transform 220ms cubic-bezier(0.2, 0, 0, 1);
    }
    /* The card snaps back to its final position after being dropped */
    .canvas-card.cdk-drag-animating {
      transition: transform 260ms cubic-bezier(0.2, 0, 0, 1);
    }

    .card-handle {
      cursor: grab;
      color: #cbd5e1;
      display: flex;
      align-items: center;
      padding: 2px;
      border-radius: 4px;
      transition: color 0.12s, background 0.12s;
    }
    .card-handle:hover { color: #64748b; background: #f1f5f9; }
    .card-handle:active { cursor: grabbing; color: #3b82f6; }
    .card-handle mat-icon { font-size: 20px; }

    .card-type-badge {
      font-size: 0.65rem;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 12px;
      background: #dbeafe;
      color: #1e40af;
      white-space: nowrap;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      flex-shrink: 0;
    }

    .card-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .card-label {
      font-size: 0.875rem;
      font-weight: 600;
      color: #1e293b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .card-id {
      font-size: 0.7rem;
      color: #94a3b8;
      font-family: monospace;
    }

    .card-badges {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .badge {
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.6rem;
      font-weight: 700;
      padding: 2px 5px;
      border-radius: 4px;
    }
    .badge mat-icon { font-size: 11px; width: 11px; height: 11px; }
    .badge-req { background: #fef3c7; color: #92400e; }
    .badge-dep { background: #ede9fe; color: #5b21b6; }
    .badge-api { background: #d1fae5; color: #065f46; }

    .card-delete {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      background: none;
      border: 1px solid transparent;
      border-radius: 6px;
      cursor: pointer;
      color: #cbd5e1;
      transition: all 0.15s;
      flex-shrink: 0;
    }
    .card-delete:hover { color: #ef4444; border-color: #fca5a5; background: #fef2f2; }
    .card-delete mat-icon { font-size: 16px; width: 16px; height: 16px; }

    /* ── Drop slot placeholder (shown where the card will land) ── */
    .drop-slot {
      background: linear-gradient(135deg, #eff6ff, #dbeafe);
      border: 2px dashed #3b82f6;
      border-radius: 10px;
      min-height: 58px;
      display: flex;
      align-items: center;
      justify-content: center;
      animation: pulse-slot 1s ease-in-out infinite alternate;
    }
    .drop-slot-label {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 0.75rem;
      font-weight: 600;
      color: #3b82f6;
      letter-spacing: 0.3px;
    }
    .drop-slot-label mat-icon { font-size: 14px; width: 14px; height: 14px; }

    @keyframes pulse-slot {
      from { border-color: #3b82f6; background: #eff6ff; }
      to   { border-color: #1d4ed8; background: #dbeafe; }
    }

    /* ── Floating card preview (follows cursor while dragging) ── */
    .canvas-card-preview {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 16px;
      background: #fff;
      border: 2px solid #3b82f6;
      border-radius: 10px;
      box-shadow: 0 12px 40px rgba(59, 130, 246, 0.25), 0 4px 16px rgba(0,0,0,0.12);
      min-width: 220px;
      pointer-events: none;
      transform: rotate(-1.5deg) scale(1.03);
    }
    .preview-grip { font-size: 18px; width: 18px; height: 18px; color: #3b82f6; }
    .preview-type-badge {
      font-size: 0.65rem;
      font-weight: 700;
      text-transform: uppercase;
      padding: 2px 8px;
      background: #dbeafe;
      color: #1e40af;
      border-radius: 10px;
      white-space: nowrap;
    }
    .preview-label {
      font-size: 0.85rem;
      font-weight: 600;
      color: #1e293b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 160px;
    }

    .empty-canvas {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 80px 40px;
      border: 2px dashed #cbd5e1;
      border-radius: 12px;
      background: #fff;
    }
    .empty-icon {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: #f1f5f9;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 16px;
    }
    .empty-icon mat-icon { font-size: 28px; width: 28px; height: 28px; color: #94a3b8; }
    .empty-title { font-size: 0.9rem; font-weight: 600; color: #475569; margin: 0 0 4px; }
    .empty-sub { font-size: 0.8rem; color: #94a3b8; margin: 0; }

    /* ── Properties Panel ─────────────────────────────── */
    .properties-panel {
      width: 320px;
      min-width: 320px;
      border-left: 1px solid #e2e8f0;
      background: #fff;
      /* Must be hidden — NOT auto. The inner component owns its scroll. */
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    /* ── Preview Mode ─────────────────────────────────── */
    .preview-panel {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background: #e2e8f0;
    }

    .preview-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 20px;
      background: #1e293b;
      border-bottom: 1px solid #0f172a;
      flex-shrink: 0;
    }
    .preview-info { display: flex; align-items: center; gap: 10px; }
    .preview-icon { font-size: 18px; width: 18px; height: 18px; color: #3b82f6; }
    .preview-title { font-size: 0.85rem; font-weight: 600; color: #e2e8f0; }
    .preview-layout-badge {
      font-size: 0.65rem; font-weight: 700; text-transform: uppercase;
      padding: 2px 8px; background: #1e3a5f; color: #60a5fa;
      border-radius: 8px; letter-spacing: 0.3px;
    }
    .preview-field-count { font-size: 0.75rem; color: #64748b; }

    .preview-device-toggle {
      display: flex;
      background: #0f172a;
      border-radius: 8px;
      padding: 3px;
      gap: 2px;
    }
    .device-btn {
      display: flex; align-items: center; justify-content: center;
      width: 32px; height: 32px;
      background: transparent; border: none; border-radius: 6px;
      color: #475569; cursor: pointer; transition: all 0.15s;
    }
    .device-btn mat-icon { font-size: 17px; width: 17px; height: 17px; }
    .device-btn:hover { color: #94a3b8; background: #1e293b; }
    .device-btn.active { background: #1e40af; color: #fff; }

    .preview-stage {
      flex: 1;
      overflow-y: auto;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: 32px 24px;
      min-height: 0;
    }

    .preview-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 80px 40px;
      color: #94a3b8;
      text-align: center;
    }
    .preview-empty mat-icon { font-size: 48px; width: 48px; height: 48px; color: #cbd5e1; }
    .preview-empty p { font-size: 0.9rem; color: #64748b; margin: 0; max-width: 280px; }

    .preview-device-frame {
      background: #fff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 8px 40px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.1);
      transition: width 0.3s ease;
      width: 100%;
    }
    .preview-device-frame[data-device="desktop"] { max-width: 860px; }
    .preview-device-frame[data-device="tablet"]  { max-width: 768px; }
    .preview-device-frame[data-device="mobile"]  { max-width: 390px; }

    .browser-chrome {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 16px;
      background: #f1f5f9;
      border-bottom: 1px solid #e2e8f0;
    }
    .chrome-dots { display: flex; gap: 5px; }
    .dot { width: 10px; height: 10px; border-radius: 50%; display: block; }
    .dot-red    { background: #ef4444; }
    .dot-yellow { background: #f59e0b; }
    .dot-green  { background: #10b981; }
    .chrome-url {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 6px;
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 0.75rem;
      color: #64748b;
    }
    .url-lock { font-size: 12px; width: 12px; height: 12px; color: #10b981; }

    .preview-content {
      padding: 24px 32px;
      min-height: 300px;
    }
    .preview-form-header {
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 2px solid #f1f5f9;
    }
    .preview-form-header h2 {
      margin: 0;
      font-size: 1.3rem;
      font-weight: 700;
      color: #0f172a;
    }

    /* ── Settings Mode ────────────────────────────────── */
    .settings-panel {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .settings-header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 14px 24px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      font-size: 0.875rem;
      font-weight: 600;
      color: #475569;
      flex-shrink: 0;
    }
    .settings-header mat-icon { font-size: 18px; width: 18px; height: 18px; color: #3b82f6; }
    .settings-body {
      flex: 1;
      overflow-y: auto;
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 24px;
      max-width: 640px;
    }
    .settings-section {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .settings-section h4 {
      margin: 0 0 4px;
      font-size: 0.8rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #475569;
    }
    .settings-section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .setting-row {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .setting-row label {
      font-size: 0.78rem;
      font-weight: 600;
      color: #64748b;
    }
    .settings-input {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 10px;
      font-size: 0.85rem;
      color: #1e293b;
      outline: none;
      transition: border-color 0.15s;
      width: 100%;
      box-sizing: border-box;
    }
    .settings-input:focus { border-color: #3b82f6; background: #fff; }
    .settings-select {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 10px;
      font-size: 0.85rem;
      color: #1e293b;
      outline: none;
      width: 100%;
    }
    .setting-checkbox {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.85rem;
      color: #475569;
      cursor: pointer;
    }

    .headers-list { display: flex; flex-direction: column; gap: 8px; }
    .header-row { display: grid; grid-template-columns: 1fr 1fr auto; gap: 8px; align-items: center; }

    .add-header-btn {
      display: flex;
      align-items: center;
      gap: 4px;
      background: none;
      border: 1px dashed #cbd5e1;
      border-radius: 6px;
      color: #64748b;
      font-size: 0.78rem;
      padding: 4px 10px;
      cursor: pointer;
      transition: all 0.15s;
    }
    .add-header-btn:hover { border-color: #3b82f6; color: #3b82f6; }
    .add-header-btn mat-icon { font-size: 14px; width: 14px; height: 14px; }

    .icon-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      background: transparent;
      transition: all 0.15s;
    }
    .icon-btn.warn { color: #94a3b8; }
    .icon-btn.warn:hover { color: #ef4444; background: #fef2f2; }
    .icon-btn mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .empty-note { font-size: 0.8rem; color: #94a3b8; margin: 0; font-style: italic; }

    .save-settings-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      background: #1e40af;
      border: none;
      border-radius: 8px;
      color: #fff;
      font-size: 0.875rem;
      font-weight: 600;
      cursor: pointer;
      align-self: flex-start;
      transition: background 0.15s;
    }
    .save-settings-btn:hover { background: #1d4ed8; }
    .save-settings-btn mat-icon { font-size: 16px; width: 16px; height: 16px; }

    /* ── Toast ────────────────────────────────────────── */
    .toast-overlay {
      position: fixed;
      bottom: 24px;
      right: 24px;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 20px;
      border-radius: 10px;
      font-size: 0.875rem;
      font-weight: 500;
      z-index: 9999;
      animation: slideUp 0.25s ease;
      box-shadow: 0 8px 24px rgba(0,0,0,0.15);
    }
    .toast-success { background: #065f46; color: #fff; }
    .toast-info    { background: #1e40af; color: #fff; }
    .toast-overlay mat-icon { font-size: 18px; width: 18px; height: 18px; }

    @keyframes slideUp {
      from { transform: translateY(16px); opacity: 0; }
      to   { transform: translateY(0);    opacity: 1; }
    }
  `]
})
export class FormBuilderComponent implements OnInit, OnDestroy {
  @Output() saveSchema = new EventEmitter<FormSchema>();
  @Input() initialSchema: FormSchema | null = null;

  private readonly fb = inject(FormBuilder);
  private readonly destroy$ = new Subject<void>();

  readonly fields = signal<FormField[]>([]);
  readonly selectedFieldId = signal<string | null>(null);
  readonly showPreview = signal(false);
  readonly activeTab = signal<'preview' | 'settings'>('preview');
  readonly previewDevice = signal<'desktop' | 'tablet' | 'mobile'>('desktop');
  readonly toastMsg = signal<string | null>(null);
  readonly toastType = signal<'success' | 'info'>('success');

  metaForm!: FormGroup;
  submitConfigForm!: FormGroup;

  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  get selectedField(): () => FormField | null {
    return () => this.fields().find(f => f.id === this.selectedFieldId()) ?? null;
  }

  readonly previewSchema = signal<FormSchema | null>(null);

  ngOnInit(): void {
    this.metaForm = this.fb.group({
      name:   ['Untitled Form', Validators.required],
      slug:   ['untitled-form', [Validators.required, Validators.pattern('^[a-z0-9-]+$')]],
      layout: ['single-page', Validators.required]
    });

    this.submitConfigForm = this.fb.group({
      apiEndpoint:      [''],
      method:           ['POST'],
      label:            ['Submit'],
      successMessage:   ['Form submitted successfully!'],
      redirectUrl:      [''],
      resetAfterSubmit: [false],
      includeFormId:    [false],
      headers: this.fb.array([])
    });

    if (this.initialSchema) {
      this.loadSchema(this.initialSchema);
    }

    // Update preview schema whenever meta or fields change
    this.metaForm.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.refreshPreviewSchema());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  get headersArray(): FormArray {
    return this.submitConfigForm.get('headers') as FormArray;
  }

  addHeader(): void {
    this.headersArray.push(this.fb.group({ key: [''], value: [''] }));
  }

  removeHeader(i: number): void {
    this.headersArray.removeAt(i);
  }

  private loadSchema(schema: FormSchema): void {
    this.metaForm.patchValue({
      name: (schema as any).name ?? 'Untitled Form',
      slug: schema.id ?? 'untitled-form',
      layout: schema.layout ?? 'single-page'
    });
    this.fields.set(schema.fields ?? []);

    if (schema.submitConfig) {
      const sc = schema.submitConfig;
      this.submitConfigForm.patchValue({
        apiEndpoint: sc.apiEndpoint ?? '',
        method: sc.method ?? 'POST',
        label: sc.label ?? 'Submit',
        successMessage: sc.successMessage ?? 'Form submitted successfully!',
        redirectUrl: sc.redirectUrl ?? '',
        resetAfterSubmit: sc.resetAfterSubmit ?? false,
        includeFormId: sc.includeFormId ?? false,
      });
      (sc.headers ?? []).forEach(h => {
        this.headersArray.push(this.fb.group({ key: [h.key], value: [h.value] }));
      });
    }
  }

  private refreshPreviewSchema(): void {
    this.previewSchema.set(this.buildSchema());
  }

  onAddField(type: FieldType): void {
    const field = createDefaultField(type);
    this.fields.update(f => [...f, field]);
    this.selectedFieldId.set(field.id);
    this.refreshPreviewSchema();
  }

  onDrop(event: CdkDragDrop<FormField[]>): void {
    if (event.previousContainer.id === 'palette-list') {
      // New field dragged from palette
      const item = event.item.data as { type: FieldType };
      if (item?.type) {
        const field = createDefaultField(item.type);
        this.fields.update(fs => {
          const copy = [...fs];
          copy.splice(event.currentIndex, 0, field);
          return copy;
        });
        this.selectedFieldId.set(field.id);
        this.refreshPreviewSchema();
      }
    } else {
      // Reorder within canvas
      this.fields.update(fs => {
        const copy = [...fs];
        moveItemInArray(copy, event.previousIndex, event.currentIndex);
        return copy.map((f, i) => ({ ...f, layout: { ...f.layout, order: i } }));
      });
      this.refreshPreviewSchema();
    }
  }

  selectField(id: string): void {
    this.selectedFieldId.set(id);
  }

  onFieldUpdated(updated: FormField): void {
    this.fields.update(fs => fs.map(f => f.id === this.selectedFieldId() ? updated : f));
    this.selectedFieldId.set(updated.id);
    this.refreshPreviewSchema();
  }

  removeField(id: string): void {
    this.fields.update(fs => fs.filter(f => f.id !== id));
    if (this.selectedFieldId() === id) this.selectedFieldId.set(null);
    this.refreshPreviewSchema();
  }

  clearCanvas(): void {
    this.fields.set([]);
    this.selectedFieldId.set(null);
    this.refreshPreviewSchema();
  }

  setMode(mode: 'edit' | 'preview' | 'settings'): void {
    if (mode === 'edit') {
      this.showPreview.set(false);
    } else {
      this.showPreview.set(true);
      this.activeTab.set(mode as 'preview' | 'settings');
      if (mode === 'preview') this.refreshPreviewSchema();
    }
  }

  onSave(): void {
    this.saveSchema.emit(this.buildSchema());
  }

  buildSchema(): FormSchema {
    const meta = this.metaForm.value;
    const sc = this.submitConfigForm.value;
    const headers = (sc.headers ?? []).filter((h: any) => h.key);

    return {
      id: meta.slug,
      version: '1.0',
      layout: meta.layout as LayoutType,
      name: meta.name,
      fields: this.fields(),
      submitConfig: {
        label: sc.label || 'Submit',
        successMessage: sc.successMessage || 'Form submitted successfully!',
        apiEndpoint: sc.apiEndpoint || undefined,
        method: sc.method,
        redirectUrl: sc.redirectUrl || undefined,
        headers: headers.length ? headers : undefined,
        resetAfterSubmit: sc.resetAfterSubmit || undefined,
        includeFormId: sc.includeFormId || undefined,
      }
    };
  }

  // ── Export ──────────────────────────────────────────────────────────────

  exportJson(): void {
    const schema = this.buildSchema();
    const blob = new Blob([JSON.stringify(schema, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${schema.id ?? 'form'}-schema.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast('JSON downloaded', 'success');
  }

  copyShareUrl(): void {
    const schema = this.buildSchema();
    const encoded = btoa(JSON.stringify(schema));
    const url = `${window.location.origin}/forms/preview?schema=${encoded}`;
    navigator.clipboard.writeText(url).then(() => this.showToast('Share URL copied to clipboard', 'success'));
  }

  copyEmbedCode(): void {
    const schema = this.buildSchema();
    const slug = schema.id ?? 'your-form-slug';
    const code = `<iframe
  src="${window.location.origin}/embed/${slug}"
  width="100%"
  height="600"
  frameborder="0"
  title="${schema.name ?? 'Form'}"
></iframe>`;
    navigator.clipboard.writeText(code).then(() => this.showToast('Embed code copied', 'success'));
  }

  copyAngularCode(): void {
    const schema = this.buildSchema();
    const schemaJson = JSON.stringify(schema, null, 2);
    const code = `// Install: import FormEngineModule in your Angular app
// Place this in your component:
import { FormRendererComponent } from '@form-engine/angular';
import { FormSchema } from '@form-engine/models';

const formSchema: FormSchema = ${schemaJson};

// Template:
// <app-form-renderer [formSchema]="formSchema" (formSubmitted)="onSubmit($event)" />`;
    navigator.clipboard.writeText(code).then(() => this.showToast('Angular snippet copied', 'info'));
  }

  private showToast(msg: string, type: 'success' | 'info'): void {
    this.toastMsg.set(msg);
    this.toastType.set(type);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastMsg.set(null), 3000);
  }
}
