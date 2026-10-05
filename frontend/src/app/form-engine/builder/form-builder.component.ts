import {
  Component, OnInit, OnDestroy, ChangeDetectionStrategy,
  signal, computed, inject, Output, EventEmitter, Input, ViewChild, ElementRef,
  HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CdkDragDrop, DragDropModule, moveItemInArray, CdkDrag, CdkDropList
} from '@angular/cdk/drag-drop';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { Subject, takeUntil } from 'rxjs';

import { FormField, FormSchema, FieldType, LayoutType, SubmitConfig, WizardStep, CHOICE_FIELD_TYPES } from '../engine/form-schema.models';
import { BuilderFieldPaletteComponent, QUICK_ADD_ITEMS } from './builder-field-palette.component';
import { BuilderPropertiesPanelComponent } from './builder-properties-panel.component';
import { BuilderCanvasCellComponent } from './builder-canvas-cell.component';
import { FormRendererComponent } from '../layout/form-renderer.component';

let fieldCounter = 0;

const PALETTE_COLLAPSED_KEY = 'form-engine.palette-collapsed';
const LAYOUT_OPTIONS: { value: LayoutType; label: string }[] = [
  { value: 'single-page', label: 'Single' },
  { value: 'wizard',      label: 'Wizard' },
  { value: 'tabs',        label: 'Tabs' },
  { value: 'accordion',   label: 'Panels' },
];

function slugify(name: string): string {
  return name.toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'untitled-form';
}

interface DemoTemplate {
  label: string;
  schema: FormSchema;
  icon: string;
}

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

  if (CHOICE_FIELD_TYPES.has(type)) {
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
    MatIconModule, MatTooltipModule, MatMenuModule,
    ScrollingModule,
    BuilderFieldPaletteComponent, BuilderPropertiesPanelComponent,
    BuilderCanvasCellComponent, FormRendererComponent
  ],
  template: `
    <div class="builder-shell">

      <!-- ══ UNIFIED TOOLBAR ════════════════════════════════════════════════ -->
      <div class="builder-toolbar">
        <div class="toolbar-row">
          <button type="button" class="identity-toggle" (click)="toggleIdentityExpanded()">
            <mat-icon>{{ identityExpanded() ? 'expand_less' : 'expand_more' }}</mat-icon>
            <span class="identity-summary">{{ metaForm.value.name || 'Untitled Form' }}</span>
            <span class="field-count-inline">{{ fields().length }} fields</span>
          </button>

          <div class="toolbar-actions">
            <button class="topbar-btn" [matMenuTriggerFor]="exportMenu" matTooltip="Export">
              <mat-icon>ios_share</mat-icon>
              <span class="btn-label">Export</span>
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

            <button class="topbar-btn icon-only" (click)="undo()" [disabled]="!canUndo()" matTooltip="Undo">
              <mat-icon>undo</mat-icon>
            </button>
            <button class="topbar-btn icon-only" (click)="redo()" [disabled]="!canRedo()" matTooltip="Redo">
              <mat-icon>redo</mat-icon>
            </button>

            <button class="topbar-btn" [class.topbar-btn-active]="showSettingsPanel()"
                    (click)="toggleSettings()" matTooltip="Settings">
              <mat-icon>settings</mat-icon>
              <span class="btn-label">Settings</span>
            </button>
            <button class="topbar-btn" [class.topbar-btn-active]="showPreviewOverlay()"
                    (click)="togglePreview()" matTooltip="Preview">
              <mat-icon>preview</mat-icon>
              <span class="btn-label">Preview</span>
            </button>

            <button class="topbar-btn save-btn" [class.has-unsaved]="isDirty()"
                    (click)="onSave()" [disabled]="metaForm.invalid" matTooltip="Save form">
              @if (isDirty()) { <span class="unsaved-dot"></span> }
              <mat-icon>save</mat-icon>
              <span class="btn-label">{{ initialSchema ? 'Update' : 'Save' }}</span>
            </button>
          </div>
        </div>

        @if (identityExpanded()) {
          <div class="form-identity-bar" [formGroup]="metaForm">
            <div class="identity-field">
              <label class="identity-label" for="formDisplayName">Display Name</label>
              <span class="identity-hint">Title shown to people filling out the form</span>
              <input id="formDisplayName" class="identity-input" formControlName="name"
                     placeholder="e.g. NCLT Case Filing" />
            </div>

            <div class="identity-field slug-field">
              <label class="identity-label" for="formSlug">URL Slug</label>
              <span class="identity-hint">Used in the public link below</span>
              <input id="formSlug" class="identity-input slug" formControlName="slug"
                     placeholder="nclt-case-filing" (input)="onSlugManualEdit()" />
              <div class="slug-preview-row">
                <code class="slug-preview">{{ liveFormUrl() }}</code>
                <button type="button" class="copy-link-btn" (click)="copyLiveUrl()"
                        matTooltip="Copy link">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
            </div>

            <div class="identity-field layout-field">
              <label class="identity-label">Layout</label>
              <span class="identity-hint">How the form is structured</span>
              <div class="layout-segmented">
                @for (opt of layoutOptions; track opt.value) {
                  <button type="button" class="seg-btn"
                          [class.active]="metaForm.value.layout === opt.value"
                          (click)="setLayout(opt.value)">
                    {{ opt.label }}
                  </button>
                }
              </div>
            </div>
          </div>
        }
      </div>

      <input #importFileInput type="file" accept=".json" style="display:none"
        (change)="onImportFile($event)" />

      <!-- ══ BUILDER BODY — always 3 columns ═══════════════════════════════ -->
      <div class="builder-body">

        <!-- LEFT: Field Palette (collapsible) -->
        <aside class="palette-panel" [class.collapsed]="paletteCollapsed()" [class.floating-open]="paletteFloatingOpen()">
          <div class="palette-toolbar">
            @if (!paletteCollapsed()) {
              <span class="palette-title">Field Types</span>
            }
            <button class="palette-toggle" (click)="togglePalette()"
                    [matTooltip]="paletteCollapsed() ? 'Show field types' : 'Hide field types'">
              <mat-icon>{{ paletteCollapsed() ? 'chevron_right' : 'chevron_left' }}</mat-icon>
            </button>
          </div>
          @if (!paletteCollapsed()) {
            <app-builder-field-palette (addField)="onAddField($event)" />
          } @else {
            <button class="palette-expand-btn" (click)="togglePalette()" matTooltip="Show field types">
              <mat-icon>widgets</mat-icon>
            </button>
          }
        </aside>

        @if (paletteFloatingOpen()) {
          <div class="palette-backdrop" (click)="closeFloatingPalette()"></div>
        }

        <!-- CENTER: Canvas -->
        <main class="canvas-panel" cdkScrollable>
          <div class="canvas-inner">
            @if (fields().length > 0) {
              <div class="quick-add-row">
                <span class="quick-add-label">Quick add</span>
                @for (item of quickAddItems; track item.type) {
                  <button type="button" class="quick-add-chip" (click)="onAddField(item.type)">
                    <mat-icon>{{ item.icon }}</mat-icon>
                    {{ item.label }}
                  </button>
                }
              </div>
            }

            <div class="canvas-topbar">
              @if (fields().length === 0) {
                <button class="mobile-palette-btn" (click)="openFloatingPalette()" matTooltip="Field types">
                  <mat-icon>widgets</mat-icon>
                </button>
              }
              @if (fields().length > 0) {
                <button class="clear-btn" (click)="clearCanvas()" matTooltip="Clear all fields">
                  <mat-icon>clear_all</mat-icon> Clear all
                </button>
              }
            </div>

            <!-- ══ STEPS / TABS / PANELS STRIP ═════════════════════════════ -->
            @if (usesSteps()) {
              <div class="steps-strip">
                @for (step of wizardSteps(); track step.id; let si = $index) {
                  <div class="step-chip" [class.active]="activeStepId() === step.id"
                       (click)="selectStep(step.id)">
                    <span class="step-num">{{ si + 1 }}</span>
                    <input class="step-title-input" [value]="step.title"
                           (click)="$event.stopPropagation()"
                           (keydown.enter)="$any($event.target).blur()"
                           (change)="renameStep(step.id, $any($event.target).value)" />
                    <span class="step-count" [matTooltip]="step.fields.length + ' field(s)'">{{ step.fields.length }}</span>
                    <button class="step-mini" (click)="moveStep(step.id, -1); $event.stopPropagation()"
                            [disabled]="si === 0" matTooltip="Move left">
                      <mat-icon>chevron_left</mat-icon>
                    </button>
                    <button class="step-mini" (click)="moveStep(step.id, 1); $event.stopPropagation()"
                            [disabled]="si === wizardSteps().length - 1" matTooltip="Move right">
                      <mat-icon>chevron_right</mat-icon>
                    </button>
                    <button class="step-mini danger" (click)="deleteStep(step.id); $event.stopPropagation()"
                            [matTooltip]="'Delete ' + stepKindLabel().toLowerCase()">
                      <mat-icon>close</mat-icon>
                    </button>
                  </div>
                }
                <button class="add-step-btn" (click)="addStep()" [matTooltip]="'Add a new ' + stepKindLabel().toLowerCase()">
                  <mat-icon>add</mat-icon> Add {{ stepKindLabel() }}
                </button>
              </div>
            }

            <div
              class="canvas-drop-zone"
              [class.has-fields]="canvasFields().length > 0"
              cdkDropList
              id="canvas-list"
              [cdkDropListData]="canvasFields()"
              [cdkDropListConnectedTo]="['palette-list']"
              (cdkDropListDropped)="onDrop($event)"
            >
              @for (field of canvasFields(); track field.id; let i = $index) {
                <div
                  class="canvas-cell-host"
                  [style.gridColumn]="'span ' + getColSpan(field)"
                  cdkDrag
                  [cdkDragData]="field"
                  cdkDragBoundary=".canvas-drop-zone"
                >
                  <!-- Floating ghost shown while dragging -->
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

                  <!-- Live rendered field cell -->
                  <app-builder-canvas-cell
                    [field]="field"
                    [index]="i + 1"
                    [selected]="selectedFieldId() === field.id"
                    [saved]="savedFieldId() === field.id"
                    [steps]="usesSteps() ? wizardSteps() : []"
                    [stepId]="activeStepId()"
                    (select)="selectField(field.id)"
                    (delete)="removeField(field.id)"
                    (duplicate)="duplicateField(field.id)"
                    (moveToStep)="moveFieldToStep(field.id, $event)"
                  />
                </div>
              }

              @if (canvasFields().length === 0) {
                <div class="empty-canvas-starter">
                  <div class="starter-card">
                    <mat-icon class="starter-icon">dynamic_form</mat-icon>
                    @if (usesSteps()) {
                      <h3>This {{ stepKindLabel().toLowerCase() }} is empty</h3>
                      <p>Add fields to "{{ activeStep()?.title }}" to get started</p>
                    } @else {
                      <h3>Start building your form</h3>
                      <p>Choose how you'd like to begin</p>
                    }
                    <div class="starter-actions">
                      <button type="button" class="starter-btn primary" (click)="onAddField('text')">
                        <mat-icon>add</mat-icon> Add a field
                      </button>
                      @if (templates.length) {
                        <button type="button" class="starter-btn" (click)="templatesRequested.emit()">
                          <mat-icon>auto_awesome</mat-icon> Browse templates
                        </button>
                      }
                      <button type="button" class="starter-btn" (click)="triggerImport()">
                        <mat-icon>upload_file</mat-icon> Import JSON
                      </button>
                    </div>
                    <div class="starter-quick">
                      <span class="starter-quick-label">Popular:</span>
                      @for (item of quickAddItems; track item.type) {
                        <button type="button" class="starter-chip" (click)="onAddField(item.type)">
                          {{ item.label }}
                        </button>
                      }
                    </div>
                  </div>
                </div>
              }
            </div>
          </div>
        </main>

        <!-- RIGHT: Properties Drawer (slides in when field selected) -->
        <aside class="properties-drawer" [class.open]="drawerOpen()">
          <div class="drawer-header">
            <div class="drawer-field-info">
              @if (selectedField()) {
                <span class="drawer-type-badge">{{ selectedField()!.type }}</span>
                <span class="drawer-field-name">{{ selectedField()!.label }}</span>
              }
            </div>
            <button class="drawer-close" (click)="closeDrawer()" matTooltip="Close panel">
              <mat-icon>chevron_right</mat-icon>
            </button>
          </div>

          <div class="drawer-body">
            @if (selectedField()) {
              <app-builder-properties-panel
                [field]="selectedField()"
                [allFields]="fields()"
                (fieldUpdated)="onFieldUpdated($event)"
                (remove)="onDrawerRemove($event)"
              />
            } @else {
              <div class="drawer-empty">
                <mat-icon>touch_app</mat-icon>
                <p>Select a field from the canvas to edit its properties</p>
              </div>
            }
          </div>
        </aside>

      </div><!-- /builder-body -->

      <!-- ══ PREVIEW OVERLAY (full-screen) ════════════════════════════════ -->
      @if (showPreviewOverlay()) {
        <div class="preview-overlay">
          <div class="preview-overlay-bar">
            <div class="preview-overlay-info">
              <mat-icon class="po-icon">preview</mat-icon>
              <span class="po-title">Live Preview</span>
              <span class="po-layout">{{ metaForm.value.layout }}</span>
              <span class="po-count">{{ fields().length }} fields</span>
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
            <button class="po-close" (click)="togglePreview()" matTooltip="Back to Editor">
              <mat-icon>close</mat-icon>
              <span>Close Preview</span>
            </button>
          </div>

          <div class="preview-stage">
            @if (fields().length === 0) {
              <div class="preview-empty">
                <mat-icon>dynamic_form</mat-icon>
                <p>Add fields in the editor to see a live preview here</p>
              </div>
            } @else {
              <div class="preview-device-frame" [attr.data-device]="previewDevice()">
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
      }

      <!-- ══ SETTINGS SIDE PANEL ═══════════════════════════════════════════ -->
      <div class="settings-side-panel" [class.open]="showSettingsPanel()">
        <div class="settings-panel-header">
          <mat-icon>settings</mat-icon>
          <span>Form Settings</span>
          <button class="settings-close" (click)="toggleSettings()">
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <div class="settings-panel-body" [formGroup]="submitConfigForm">
          <div class="settings-section">
            <h4>Submission API</h4>
            <div class="setting-row">
              <label>Endpoint URL</label>
              <input class="settings-input" formControlName="apiEndpoint"
                     placeholder="https://api.example.com/submit" />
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
              <input class="settings-input" formControlName="successMessage"
                     placeholder="Form submitted successfully!" />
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
                <p class="empty-note">No custom headers.</p>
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

          <button class="save-settings-btn" type="button" (click)="onSave(); toggleSettings()">
            <mat-icon>save</mat-icon> Save Form
          </button>
        </div>
      </div>

      <!-- Settings backdrop -->
      @if (showSettingsPanel()) {
        <div class="side-panel-backdrop" (click)="toggleSettings()"></div>
      }

      <!-- ══ MOBILE STICKY TOOLBAR ════════════════════════════════════════ -->
      <div class="mobile-toolbar">
        <button class="mob-btn" (click)="openFloatingPalette()">
          <mat-icon>widgets</mat-icon>
          <span>Fields</span>
        </button>
        <button class="mob-btn" (click)="togglePreview()">
          <mat-icon>preview</mat-icon>
          <span>Preview</span>
        </button>
        <button class="mob-btn save-mob" [class.has-unsaved]="isDirty()" (click)="onSave()">
          @if (isDirty()) { <span class="unsaved-dot"></span> }
          <mat-icon>save</mat-icon>
          <span>Save</span>
        </button>
      </div>

      <!-- ══ TOAST ══════════════════════════════════════════════════════════ -->
      @if (toastMsg()) {
        <div class="toast-overlay" [class]="'toast-' + toastType()">
          <mat-icon>{{ toastType() === 'success' ? 'check_circle' : 'info' }}</mat-icon>
          {{ toastMsg() }}
        </div>
      }

    </div><!-- /builder-shell -->
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }

    .builder-shell {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      position: relative;
    }

    /* ══ UNIFIED TOOLBAR ══════════════════════════════════════════════════ */
    .builder-toolbar {
      background: var(--ios-nav-blur);
      backdrop-filter: saturate(180%) blur(20px);
      -webkit-backdrop-filter: saturate(180%) blur(20px);
      border-bottom: 0.5px solid var(--ios-separator);
      flex-shrink: 0;
    }

    .toolbar-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 16px;
      gap: 12px;
    }

    .identity-toggle {
      display: flex;
      align-items: center;
      gap: 8px;
      background: var(--ios-fill);
      border: none;
      border-radius: var(--ios-radius-pill);
      padding: 7px 12px;
      cursor: pointer;
      font-family: var(--ios-font);
      color: var(--ios-label);
      transition: background 0.15s, transform 0.1s;
      min-width: 0;
      flex: 1;
      max-width: 420px;
    }
    .identity-toggle:active { transform: scale(0.98); }
    .identity-toggle mat-icon { font-size: 18px; width: 18px; height: 18px; color: var(--ios-blue); }
    .identity-summary {
      font-size: 0.9rem;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .field-count-inline {
      font-size: 0.72rem;
      color: var(--ios-tertiary);
      background: var(--ios-bg);
      padding: 2px 8px;
      border-radius: var(--ios-radius-pill);
      flex-shrink: 0;
    }

    .toolbar-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .topbar-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      background: var(--ios-fill);
      border: none;
      border-radius: var(--ios-radius-pill);
      color: var(--ios-secondary);
      font-size: 0.8rem;
      font-weight: 500;
      padding: 6px 12px;
      cursor: pointer;
      transition: all 0.15s;
      font-family: var(--ios-font);
      position: relative;
    }
    .topbar-btn:active { transform: scale(0.97); }
    .topbar-btn:hover { background: rgba(120, 120, 128, 0.2); color: var(--ios-label); }
    .topbar-btn:disabled { opacity: 0.35; cursor: not-allowed; pointer-events: none; }
    .topbar-btn mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .topbar-btn-active { background: rgba(0, 122, 255, 0.15) !important; color: var(--ios-blue) !important; }
    .topbar-btn.icon-only { padding: 6px 8px; }

    .unsaved-dot {
      position: absolute;
      top: 4px;
      right: 4px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--ios-orange);
      border: 1.5px solid #fff;
    }
    .save-btn.has-unsaved { box-shadow: 0 0 0 2px rgba(255, 149, 0, 0.35); }

    .save-btn {
      background: var(--ios-blue);
      color: #fff;
      font-weight: 600;
    }
    .save-btn:hover { background: var(--ios-blue-pressed); }
    .save-btn:disabled { background: var(--ios-fill); color: var(--ios-tertiary); cursor: not-allowed; }

    /* ══ FORM IDENTITY (collapsible) ══════════════════════════════════════ */
    .form-identity-bar {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      padding: 0 16px 14px;
      flex-wrap: wrap;
      animation: slideDown 0.2s ease;
    }
    @keyframes slideDown {
      from { opacity: 0; transform: translateY(-6px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    .identity-field {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      flex: 1 1 220px;
      max-width: 340px;
    }
    .slug-field { flex: 1 1 280px; max-width: 400px; }
    .layout-field { flex: 1 1 100%; max-width: 100%; }

    .identity-label {
      font-size: 0.72rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: var(--ios-tertiary);
    }

    .identity-hint {
      font-size: 0.72rem;
      color: var(--ios-quaternary);
      margin-bottom: 4px;
    }

    .identity-input {
      padding: 9px 12px;
      border: 1px solid var(--ios-separator);
      border-radius: var(--ios-radius-sm);
      font-family: var(--ios-font);
      font-size: 0.9rem;
      color: var(--ios-label);
      background: var(--ios-bg);
      outline: none;
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .identity-input:focus {
      border-color: var(--ios-blue);
      box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.12);
    }
    .identity-input.slug {
      font-family: ui-monospace, monospace;
      font-size: 0.84rem;
    }

    .slug-preview-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 6px;
    }
    .slug-preview {
      flex: 1;
      font-size: 0.72rem;
      color: var(--ios-blue);
      background: rgba(0, 122, 255, 0.08);
      padding: 6px 10px;
      border-radius: 8px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .copy-link-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 30px;
      height: 30px;
      border: none;
      border-radius: 8px;
      background: var(--ios-fill);
      color: var(--ios-blue);
      cursor: pointer;
    }
    .copy-link-btn mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .layout-segmented {
      display: inline-flex;
      background: var(--ios-fill);
      border-radius: var(--ios-radius-sm);
      padding: 3px;
      gap: 2px;
    }
    .seg-btn {
      border: none;
      background: transparent;
      padding: 7px 14px;
      border-radius: 8px;
      font-family: var(--ios-font);
      font-size: 0.82rem;
      font-weight: 500;
      color: var(--ios-secondary);
      cursor: pointer;
      transition: all 0.15s;
    }
    .seg-btn:active { transform: scale(0.97); }
    .seg-btn.active {
      background: var(--ios-bg-elevated);
      color: var(--ios-blue);
      font-weight: 600;
      box-shadow: 0 1px 3px rgba(0,0,0,0.08);
    }

    @media (max-width: 1280px) {
      .btn-label { display: none; }
      .topbar-btn { padding: 6px 8px; }
    }
    @media (max-width: 768px) {
      .identity-field { max-width: 100%; flex: 1 1 100%; }
    }

    /* ══ BUILDER BODY — 3-column ══════════════════════════════════════════ */
    .builder-body {
      display: flex;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }

    /* ══ LEFT: Palette (collapsible) ══════════════════════════════════════ */
    .palette-panel {
      width: 200px;
      min-width: 200px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      border-right: 0.5px solid var(--ios-separator);
      flex-shrink: 0;
      background: var(--ios-bg-elevated);
      transition: width 0.2s ease, min-width 0.2s ease;
    }
    .palette-panel.collapsed {
      width: 44px;
      min-width: 44px;
    }

    .palette-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 8px 4px;
      border-bottom: 0.5px solid var(--ios-separator);
      flex-shrink: 0;
    }

    .palette-title {
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--ios-tertiary);
      padding-left: 4px;
    }

    .palette-toggle {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border: none;
      border-radius: 8px;
      background: var(--ios-fill);
      color: var(--ios-secondary);
      cursor: pointer;
      transition: background 0.15s;
    }
    .palette-toggle:hover { background: rgba(120, 120, 128, 0.22); }
    .palette-toggle mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .palette-expand-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      margin: 8px auto;
      border: none;
      border-radius: 10px;
      background: var(--ios-fill);
      color: var(--ios-blue);
      cursor: pointer;
    }
    .palette-expand-btn mat-icon { font-size: 20px; width: 20px; height: 20px; }

    .palette-backdrop {
      display: none;
    }

    /* ══ CENTER: Canvas ═══════════════════════════════════════════════════ */
    .canvas-panel {
      flex: 1;
      background: var(--ios-bg);
      overflow-y: auto;
      min-width: 0;
      padding-bottom: 8px;
    }

    .canvas-inner {
      max-width: 860px;
      margin: 0 auto;
      padding: 16px 20px 48px;
    }

    .quick-add-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 12px;
      padding: 10px 12px;
      background: var(--ios-bg-elevated);
      border-radius: var(--ios-radius);
      box-shadow: var(--ios-shadow);
    }
    .quick-add-label {
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--ios-tertiary);
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .quick-add-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 6px 10px;
      border: none;
      border-radius: var(--ios-radius-pill);
      background: var(--ios-fill);
      color: var(--ios-secondary);
      font-size: 0.78rem;
      font-family: var(--ios-font);
      cursor: pointer;
      transition: all 0.15s;
    }
    .quick-add-chip:active { transform: scale(0.97); }
    .quick-add-chip:hover { background: rgba(0, 122, 255, 0.12); color: var(--ios-blue); }
    .quick-add-chip mat-icon { font-size: 14px; width: 14px; height: 14px; }

    .canvas-topbar {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
      margin-bottom: 12px;
      min-height: 32px;
    }

    .mobile-palette-btn {
      display: none;
      align-items: center;
      gap: 6px;
      padding: 8px 12px;
      border: none;
      border-radius: var(--ios-radius-pill);
      background: var(--ios-fill);
      color: var(--ios-blue);
      font-family: var(--ios-font);
      cursor: pointer;
    }
    .clear-btn {
      display: flex;
      align-items: center;
      gap: 4px;
      background: none;
      border: 1px solid transparent;
      color: #94a3b8;
      cursor: pointer;
      padding: 4px 8px;
      border-radius: 6px;
      font-size: 0.75rem;
      transition: all 0.15s;
    }
    .clear-btn:hover { color: #ef4444; border-color: #fca5a5; background: #fef2f2; }
    .clear-btn mat-icon { font-size: 15px; width: 15px; height: 15px; }

    /* ── Wizard steps strip ──────────────────────────────────────────── */
    .steps-strip {
      display: flex;
      align-items: stretch;
      gap: 8px;
      flex-wrap: wrap;
      padding: 10px 12px;
      margin-bottom: 14px;
      background: var(--ios-bg-elevated);
      border: 0.5px solid var(--ios-separator);
      border-radius: var(--ios-radius);
      box-shadow: var(--ios-shadow);
    }
    .step-chip {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 4px 6px 4px 8px;
      border: 1.5px solid #e2e8f0;
      border-radius: 8px;
      background: #f8fafc;
      cursor: pointer;
      transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;
    }
    .step-chip:hover { border-color: #93c5fd; }
    .step-chip.active {
      border-color: #3b82f6;
      background: #eff6ff;
      box-shadow: 0 0 0 2px rgba(59,130,246,0.12);
    }
    .step-num {
      display: flex; align-items: center; justify-content: center;
      width: 18px; height: 18px; flex-shrink: 0;
      font-size: 0.66rem; font-weight: 800;
      color: #fff; background: #94a3b8; border-radius: 50%;
    }
    .step-chip.active .step-num { background: #3b82f6; }
    .step-title-input {
      width: 110px;
      border: none;
      background: transparent;
      font-size: 0.8rem;
      font-weight: 600;
      color: #1e293b;
      outline: none;
      padding: 2px 2px;
      border-radius: 4px;
    }
    .step-title-input:focus { background: #fff; box-shadow: inset 0 0 0 1px #bfdbfe; }
    .step-count {
      font-size: 0.6rem; font-weight: 700;
      color: #64748b; background: #e2e8f0;
      padding: 1px 6px; border-radius: 10px; flex-shrink: 0;
    }
    .step-mini {
      display: flex; align-items: center; justify-content: center;
      width: 22px; height: 22px;
      border: none; background: none; border-radius: 5px;
      color: #94a3b8; cursor: pointer; transition: all 0.12s; flex-shrink: 0;
    }
    .step-mini:hover { background: #e2e8f0; color: #475569; }
    .step-mini:disabled { opacity: 0.3; cursor: default; pointer-events: none; }
    .step-mini.danger:hover { color: #ef4444; background: #fef2f2; }
    .step-mini mat-icon { font-size: 15px; width: 15px; height: 15px; }
    .add-step-btn {
      display: flex; align-items: center; gap: 4px;
      padding: 4px 12px;
      border: 1.5px dashed #cbd5e1; border-radius: 8px;
      background: none; color: #64748b;
      font-size: 0.78rem; font-weight: 600; cursor: pointer;
      transition: all 0.15s;
    }
    .add-step-btn:hover { border-color: #3b82f6; color: #3b82f6; background: #eff6ff; }
    .add-step-btn mat-icon { font-size: 15px; width: 15px; height: 15px; }

    .canvas-drop-zone {
      display: grid;
      grid-template-columns: repeat(12, 1fr);
      gap: 10px;
      min-height: 280px;
      align-items: start;
    }
    .canvas-drop-zone:not(.has-fields) {
      display: block;
      min-height: auto;
    }

    .canvas-cell-host {
      position: relative;
      will-change: transform;
      display: block;
    }
    .canvas-drop-zone.has-fields .canvas-cell-host {
      background: var(--ios-bg-elevated);
      border-radius: var(--ios-radius);
      box-shadow: var(--ios-shadow);
      overflow: hidden;
    }
    .canvas-cell-host.cdk-drag-placeholder { opacity: 0 !important; }
    .cdk-drop-list-dragging .canvas-cell-host:not(.cdk-drag-placeholder) {
      transition: transform 220ms cubic-bezier(0.2, 0, 0, 1);
    }
    .canvas-cell-host.cdk-drag-animating {
      transition: transform 260ms cubic-bezier(0.2, 0, 0, 1);
    }

    /* DnD ghost / placeholder */
    .drop-slot {
      background: linear-gradient(135deg, #eff6ff, #dbeafe);
      border: 2px dashed #3b82f6;
      border-radius: 10px;
      min-height: 54px;
      display: flex;
      align-items: center;
      justify-content: center;
      animation: pulse-slot 1s ease-in-out infinite alternate;
    }
    .drop-slot-label {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 0.73rem;
      font-weight: 600;
      color: #3b82f6;
    }
    .drop-slot-label mat-icon { font-size: 13px; width: 13px; height: 13px; }
    @keyframes pulse-slot {
      from { border-color: #3b82f6; background: #eff6ff; }
      to   { border-color: #1d4ed8; background: #dbeafe; }
    }

    .canvas-card-preview {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 16px;
      background: #fff;
      border: 2px solid #3b82f6;
      border-radius: 10px;
      box-shadow: 0 12px 40px rgba(59,130,246,0.25), 0 4px 16px rgba(0,0,0,0.12);
      min-width: 220px;
      pointer-events: none;
      transform: rotate(-1.5deg) scale(1.03);
    }
    .preview-grip   { font-size: 18px; width: 18px; height: 18px; color: #3b82f6; }
    .preview-type-badge {
      font-size: 0.62rem; font-weight: 700; text-transform: uppercase;
      padding: 2px 8px; background: #dbeafe; color: #1e40af; border-radius: 10px;
    }
    .preview-label {
      font-size: 0.83rem; font-weight: 600; color: #1e293b;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 160px;
    }

    /* Empty canvas starter */
    .empty-canvas-starter {
      display: flex;
      justify-content: center;
      padding: 24px 0 40px;
    }
    .starter-card {
      width: 100%;
      max-width: 480px;
      text-align: center;
      padding: 32px 28px;
      background: var(--ios-bg-elevated);
      border-radius: var(--ios-radius);
      box-shadow: var(--ios-shadow);
    }
    .starter-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
      color: var(--ios-blue);
      margin-bottom: 12px;
    }
    .starter-card h3 {
      margin: 0 0 6px;
      font-size: 1.15rem;
      font-weight: 600;
      color: var(--ios-label);
    }
    .starter-card p {
      margin: 0 0 20px;
      font-size: 0.88rem;
      color: var(--ios-tertiary);
    }
    .starter-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 20px;
    }
    .starter-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 12px 16px;
      border: none;
      border-radius: var(--ios-radius-sm);
      background: var(--ios-fill);
      color: var(--ios-label);
      font-family: var(--ios-font);
      font-size: 0.9rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.15s;
    }
    .starter-btn:active { transform: scale(0.98); }
    .starter-btn.primary {
      background: var(--ios-blue);
      color: #fff;
      font-weight: 600;
    }
    .starter-btn mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .starter-quick {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding-top: 16px;
      border-top: 0.5px solid var(--ios-separator);
    }
    .starter-quick-label {
      font-size: 0.72rem;
      color: var(--ios-tertiary);
      font-weight: 600;
      width: 100%;
      margin-bottom: 4px;
    }
    .starter-chip {
      padding: 6px 12px;
      border: none;
      border-radius: var(--ios-radius-pill);
      background: var(--ios-fill);
      color: var(--ios-secondary);
      font-size: 0.78rem;
      font-family: var(--ios-font);
      cursor: pointer;
    }
    .starter-chip:active { transform: scale(0.97); }
    .starter-chip:hover { background: rgba(0, 122, 255, 0.12); color: var(--ios-blue); }

    /* Mobile sticky toolbar */
    .mobile-toolbar {
      display: none;
      position: sticky;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 8px 12px calc(8px + env(safe-area-inset-bottom));
      background: var(--ios-nav-blur);
      backdrop-filter: saturate(180%) blur(20px);
      -webkit-backdrop-filter: saturate(180%) blur(20px);
      border-top: 0.5px solid var(--ios-separator);
      justify-content: space-around;
      gap: 8px;
      z-index: 40;
    }
    .mob-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      border: none;
      background: none;
      color: var(--ios-secondary);
      font-family: var(--ios-font);
      font-size: 0.65rem;
      cursor: pointer;
      padding: 4px 12px;
      position: relative;
    }
    .mob-btn mat-icon { font-size: 22px; width: 22px; height: 22px; }
    .save-mob { color: var(--ios-blue); font-weight: 600; }

    @media (max-width: 768px) {
      .mobile-toolbar { display: flex; }
      .mobile-palette-btn { display: inline-flex; margin-right: auto; }
      .palette-panel {
        position: fixed;
        left: 0;
        top: 0;
        bottom: 0;
        z-index: 200;
        width: 260px !important;
        min-width: 260px !important;
        transform: translateX(-100%);
        transition: transform 0.25s ease;
        box-shadow: 4px 0 24px rgba(0,0,0,0.15);
      }
      .palette-panel.floating-open,
      .palette-panel:not(.collapsed) {
        transform: translateX(0);
      }
      .palette-panel.collapsed:not(.floating-open) {
        transform: translateX(-100%);
        width: 0 !important;
        min-width: 0 !important;
      }
      .palette-backdrop {
        display: block;
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.35);
        z-index: 199;
      }
      .canvas-inner { padding-bottom: 72px; }
    }

    .filter-pill:active, .nav-pill:active, .create-btn:active {
      transform: scale(0.97);
    }

    /* ══ RIGHT: Properties Drawer ═════════════════════════════════════════ */
    .properties-drawer {
      width: 0;
      min-width: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      border-left: 1px solid transparent;
      background: #fff;
      transition: width 0.25s cubic-bezier(0.4, 0, 0.2, 1),
                  border-color 0.25s ease;
      flex-shrink: 0;
    }
    .properties-drawer.open {
      width: 360px;
      min-width: 360px;
      border-left-color: #e2e8f0;
    }

    .drawer-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 14px;
      border-bottom: 1px solid #f1f5f9;
      background: #f8fafc;
      flex-shrink: 0;
      gap: 8px;
      min-height: 52px;
    }
    .drawer-field-info {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      flex: 1;
    }
    .drawer-type-badge {
      font-size: 0.62rem;
      font-weight: 700;
      text-transform: uppercase;
      padding: 2px 7px;
      border-radius: 8px;
      background: #dbeafe;
      color: #1e40af;
      flex-shrink: 0;
      white-space: nowrap;
    }
    .drawer-field-name {
      font-size: 0.85rem;
      font-weight: 600;
      color: #1e293b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .drawer-close {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      background: none;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      cursor: pointer;
      color: #64748b;
      flex-shrink: 0;
      transition: all 0.15s;
    }
    .drawer-close:hover { background: #f1f5f9; border-color: #cbd5e1; color: #334155; }
    .drawer-close mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .drawer-body {
      flex: 1;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .drawer-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 48px 24px;
      color: #94a3b8;
      text-align: center;
    }
    .drawer-empty mat-icon { font-size: 36px; width: 36px; height: 36px; color: #cbd5e1; }
    .drawer-empty p { font-size: 0.83rem; margin: 0; max-width: 200px; line-height: 1.5; }

    /* ══ PREVIEW OVERLAY ══════════════════════════════════════════════════ */
    .preview-overlay {
      position: absolute;
      inset: 0;
      z-index: 50;
      display: flex;
      flex-direction: column;
      background: #e2e8f0;
      animation: fadeIn 0.2s ease;
    }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

    .preview-overlay-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 20px;
      background: #1e293b;
      border-bottom: 1px solid #0f172a;
      flex-shrink: 0;
      gap: 16px;
    }
    .preview-overlay-info { display: flex; align-items: center; gap: 10px; }
    .po-icon  { font-size: 18px; width: 18px; height: 18px; color: #3b82f6; }
    .po-title { font-size: 0.85rem; font-weight: 600; color: #e2e8f0; }
    .po-layout {
      font-size: 0.62rem; font-weight: 700; text-transform: uppercase;
      padding: 2px 8px; background: #1e3a5f; color: #60a5fa; border-radius: 8px;
    }
    .po-count { font-size: 0.75rem; color: #64748b; }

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

    .po-close {
      display: flex;
      align-items: center;
      gap: 6px;
      background: #334155;
      border: 1px solid #475569;
      border-radius: 7px;
      color: #e2e8f0;
      font-size: 0.8rem;
      font-weight: 500;
      padding: 6px 12px;
      cursor: pointer;
      transition: all 0.15s;
    }
    .po-close:hover { background: #475569; }
    .po-close mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .preview-stage {
      flex: 1;
      overflow-y: auto;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: 32px 24px;
    }

    .preview-empty {
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      gap: 12px; padding: 80px 40px;
      color: #94a3b8; text-align: center;
    }
    .preview-empty mat-icon { font-size: 48px; width: 48px; height: 48px; color: #cbd5e1; }
    .preview-empty p { font-size: 0.9rem; color: #64748b; margin: 0; max-width: 280px; }

    .preview-device-frame {
      background: #fff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 8px 40px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.1);
      transition: max-width 0.3s ease;
      width: 100%;
    }
    .preview-device-frame[data-device="desktop"] { max-width: 900px; }
    .preview-device-frame[data-device="tablet"]  { max-width: 768px; }
    .preview-device-frame[data-device="mobile"]  { max-width: 390px; }

    .browser-chrome {
      display: flex; align-items: center; gap: 12px;
      padding: 10px 16px;
      background: #f1f5f9;
      border-bottom: 1px solid #e2e8f0;
    }
    .chrome-dots { display: flex; gap: 5px; }
    .dot { width: 10px; height: 10px; border-radius: 50%; display: block; }
    .dot-red { background: #ef4444; } .dot-yellow { background: #f59e0b; } .dot-green { background: #10b981; }
    .chrome-url {
      flex: 1; display: flex; align-items: center; gap: 6px;
      background: #fff; border: 1px solid #e2e8f0; border-radius: 6px;
      padding: 4px 10px; font-size: 0.75rem; color: #64748b;
    }
    .url-lock { font-size: 12px; width: 12px; height: 12px; color: #10b981; }

    .preview-content { padding: 24px 32px; min-height: 300px; }
    .preview-form-header { margin-bottom: 20px; padding-bottom: 14px; border-bottom: 2px solid #f1f5f9; }
    .preview-form-header h2 { margin: 0; font-size: 1.3rem; font-weight: 700; color: #0f172a; }

    /* ══ SETTINGS SIDE PANEL ══════════════════════════════════════════════ */
    .settings-side-panel {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      width: 400px;
      background: #fff;
      border-left: 1px solid #e2e8f0;
      box-shadow: -8px 0 32px rgba(0,0,0,0.12);
      z-index: 60;
      display: flex;
      flex-direction: column;
      transform: translateX(100%);
      transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .settings-side-panel.open { transform: translateX(0); }

    .settings-panel-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 14px 18px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      flex-shrink: 0;
      font-size: 0.875rem;
      font-weight: 600;
      color: #475569;
    }
    .settings-panel-header mat-icon { font-size: 18px; width: 18px; height: 18px; color: #3b82f6; }
    .settings-close {
      margin-left: auto;
      display: flex; align-items: center; justify-content: center;
      width: 28px; height: 28px;
      background: none; border: 1px solid #e2e8f0; border-radius: 6px;
      cursor: pointer; color: #64748b; transition: all 0.15s;
    }
    .settings-close:hover { background: #f1f5f9; border-color: #cbd5e1; }
    .settings-close mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .settings-panel-body {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .settings-section { display: flex; flex-direction: column; gap: 10px; }
    .settings-section h4 {
      margin: 0 0 2px;
      font-size: 0.73rem; font-weight: 700;
      text-transform: uppercase; letter-spacing: 0.5px; color: #475569;
    }
    .settings-section-header { display: flex; align-items: center; justify-content: space-between; }
    .setting-row { display: flex; flex-direction: column; gap: 3px; }
    .setting-row label { font-size: 0.76rem; font-weight: 600; color: #64748b; }
    .settings-input {
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;
      padding: 7px 10px; font-size: 0.83rem; color: #1e293b;
      outline: none; transition: border-color 0.15s; width: 100%; box-sizing: border-box;
    }
    .settings-input:focus { border-color: #3b82f6; background: #fff; }
    .settings-select {
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;
      padding: 7px 10px; font-size: 0.83rem; color: #1e293b;
      outline: none; width: 100%;
    }
    .setting-checkbox {
      display: flex; align-items: center; gap: 8px;
      font-size: 0.83rem; color: #475569; cursor: pointer;
    }
    .headers-list { display: flex; flex-direction: column; gap: 6px; }
    .header-row { display: grid; grid-template-columns: 1fr 1fr auto; gap: 6px; align-items: center; }
    .add-header-btn {
      display: flex; align-items: center; gap: 4px;
      background: none; border: 1px dashed #cbd5e1; border-radius: 6px;
      color: #64748b; font-size: 0.75rem; padding: 4px 10px;
      cursor: pointer; transition: all 0.15s;
    }
    .add-header-btn:hover { border-color: #3b82f6; color: #3b82f6; }
    .add-header-btn mat-icon { font-size: 13px; width: 13px; height: 13px; }
    .icon-btn {
      display: flex; align-items: center; justify-content: center;
      width: 30px; height: 30px;
      border: none; border-radius: 6px; cursor: pointer;
      background: transparent; transition: all 0.15s;
    }
    .icon-btn.warn { color: #94a3b8; }
    .icon-btn.warn:hover { color: #ef4444; background: #fef2f2; }
    .icon-btn mat-icon { font-size: 15px; width: 15px; height: 15px; }
    .empty-note { font-size: 0.78rem; color: #94a3b8; margin: 0; font-style: italic; }
    .save-settings-btn {
      display: flex; align-items: center; gap: 8px;
      padding: 10px 20px; background: #1e40af;
      border: none; border-radius: 8px;
      color: #fff; font-size: 0.875rem; font-weight: 600;
      cursor: pointer; align-self: flex-start; transition: background 0.15s;
    }
    .save-settings-btn:hover { background: #1d4ed8; }
    .save-settings-btn mat-icon { font-size: 16px; width: 16px; height: 16px; }

    /* Settings backdrop */
    .side-panel-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(15, 23, 42, 0.35);
      z-index: 59;
      animation: fadeIn 0.2s ease;
    }

    /* ══ TOAST ════════════════════════════════════════════════════════════ */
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
      pointer-events: none;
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
  @Input() initialSchema: FormSchema | null = null;
  @Input() templates: DemoTemplate[] = [];
  @Output() saveSchema = new EventEmitter<FormSchema>();
  @Output() metaChanged = new EventEmitter<{ name: string; slug: string }>();
  @Output() templatesRequested = new EventEmitter<void>();
  @ViewChild('importFileInput') importFileInput!: ElementRef<HTMLInputElement>;
  @ViewChild(BuilderPropertiesPanelComponent) propsPanel?: BuilderPropertiesPanelComponent;

  readonly layoutOptions = LAYOUT_OPTIONS;
  readonly quickAddItems = QUICK_ADD_ITEMS;

  private readonly fb = inject(FormBuilder);
  private readonly destroy$ = new Subject<void>();

  readonly fields             = signal<FormField[]>([]);
  readonly selectedFieldId    = signal<string | null>(null);
  readonly showPreviewOverlay = signal(false);
  readonly paletteCollapsed   = signal(this.loadPaletteCollapsed());
  readonly paletteFloatingOpen = signal(false);
  readonly identityExpanded   = signal(true);
  readonly showSettingsPanel  = signal(false);
  readonly previewDevice      = signal<'desktop' | 'tablet' | 'mobile'>('desktop');
  readonly toastMsg           = signal<string | null>(null);
  readonly toastType          = signal<'success' | 'info'>('success');
  readonly savedFieldId       = signal<string | null>(null);
  readonly canUndo            = signal(false);
  readonly canRedo            = signal(false);

  // ── Wizard steps (visual step editor) ───────────────────────────────────
  readonly wizardSteps  = signal<WizardStep[]>([]);
  readonly layout       = signal<LayoutType>('single-page');
  readonly activeStepId = signal<string | null>(null);

  readonly isWizard   = computed(() => this.layout() === 'wizard');
  readonly usesSteps  = computed(() =>
    this.layout() === 'wizard' || this.layout() === 'tabs' || this.layout() === 'accordion');
  readonly activeStep = computed(() =>
    this.wizardSteps().find(s => s.id === this.activeStepId()) ?? null);

  /** Fields shown in the canvas: step layouts show only the active step's fields. */
  readonly canvasFields = computed<FormField[]>(() => {
    const all = this.fields();
    if (!this.usesSteps()) return all;
    const step = this.activeStep();
    if (!step) return [];
    const byId = new Map(all.map(f => [f.id, f]));
    return step.fields
      .map(id => byId.get(id))
      .filter((f): f is FormField => !!f);
  });

  // Drawer is open whenever a field is selected
  readonly drawerOpen = computed(() => this.selectedFieldId() !== null);

  // Currently-selected field (memoized; template calls selectedField() as before)
  readonly selectedField = computed(
    () => this.fields().find(f => f.id === this.selectedFieldId()) ?? null
  );

  // ── Undo / Redo history ─────────────────────────────────────────────────
  private _history: FormField[][] = [];
  private _historyPtr = -1;
  private _skipHistory = false;

  readonly previewSchema = signal<FormSchema | null>(null);

  private savedSnapshot = '';
  private slugManuallyEdited = false;

  readonly isDirty = computed(() => {
    if (!this.metaForm) return false;
    try {
      return JSON.stringify(this.buildSchema()) !== this.savedSnapshot;
    } catch {
      return false;
    }
  });

  liveFormUrl(): string {
    const slug = this.metaForm?.value?.slug?.trim() || 'your-slug';
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/forms/${slug}`;
  }

  metaForm!: FormGroup;
  submitConfigForm!: FormGroup;

  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private savedFlashTimer: ReturnType<typeof setTimeout> | null = null;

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
      const name = (this.initialSchema as any).name ?? this.initialSchema.id;
      if (name && name !== 'Untitled Form') {
        this.identityExpanded.set(false);
      }
    }
    this.layout.set(this.metaForm.value.layout as LayoutType);
    if (this.usesSteps()) this.ensureLayoutSteps();

    this.pushHistory(this.fields());
    this.markSaved();

    this.metaForm.get('name')!.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(name => {
        if (!this.slugManuallyEdited) {
          this.metaForm.patchValue({ slug: slugify(name || '') }, { emitEvent: false });
        }
        this.emitMeta();
        this.refreshPreviewSchema();
      });

    this.metaForm.get('slug')!.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.emitMeta());

    this.metaForm.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(v => {
        this.layout.set(v.layout as LayoutType);
        if (this.usesSteps()) this.ensureLayoutSteps();
        this.refreshPreviewSchema();
      });
  }

  private emitMeta(): void {
    this.metaChanged.emit({
      name: this.metaForm.value.name ?? 'Untitled Form',
      slug: this.metaForm.value.slug ?? 'untitled-form',
    });
  }

  private markSaved(): void {
    this.savedSnapshot = JSON.stringify(this.buildSchema());
  }

  private loadPaletteCollapsed(): boolean {
    try {
      return localStorage.getItem(PALETTE_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  }

  onSlugManualEdit(): void {
    this.slugManuallyEdited = true;
  }

  setLayout(layout: LayoutType): void {
    this.metaForm.patchValue({ layout });
  }

  toggleIdentityExpanded(): void {
    this.identityExpanded.update(v => !v);
  }

  openFloatingPalette(): void {
    this.paletteCollapsed.set(false);
    this.paletteFloatingOpen.set(true);
  }

  closeFloatingPalette(): void {
    this.paletteFloatingOpen.set(false);
  }

  copyLiveUrl(): void {
    navigator.clipboard.writeText(this.liveFormUrl()).then(
      () => this.showToast('Link copied!', 'success'),
      () => this.showToast('Could not copy link', 'info')
    );
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.toastTimer)      clearTimeout(this.toastTimer);
    if (this.savedFlashTimer) clearTimeout(this.savedFlashTimer);
  }

  get headersArray(): FormArray {
    return this.submitConfigForm.get('headers') as FormArray;
  }

  addHeader():          void { this.headersArray.push(this.fb.group({ key: [''], value: [''] })); }
  removeHeader(i: number): void { this.headersArray.removeAt(i); }

  togglePreview():  void { this.showPreviewOverlay.update(v => !v); if (this.showPreviewOverlay()) this.refreshPreviewSchema(); }
  toggleSettings(): void { this.showSettingsPanel.update(v => !v); }
  togglePalette(): void {
    this.paletteCollapsed.update(v => {
      const next = !v;
      try { localStorage.setItem(PALETTE_COLLAPSED_KEY, String(next)); } catch { /* ignore */ }
      return next;
    });
    if (!this.paletteCollapsed()) {
      this.paletteFloatingOpen.set(false);
    }
  }

  closeDrawer(): void {
    if (!this.confirmDiscardIfDirty()) return;
    this.selectedFieldId.set(null);
  }

  /** Returns false if the user has unsaved edits and chose to keep them. */
  private confirmDiscardIfDirty(): boolean {
    if (this.propsPanel?.isDirty()) {
      return confirm('You have unsaved changes in the properties panel. Discard them?');
    }
    return true;
  }

  // ── History / Undo / Redo ───────────────────────────────────────────────

  private pushHistory(fields: FormField[]): void {
    if (this._skipHistory) return;
    // Truncate anything forward of current pointer (kills redo branch)
    this._history = this._history.slice(0, this._historyPtr + 1);
    this._history.push(fields.map(f => ({ ...f }))); // shallow-clone each field
    if (this._history.length > 50) { this._history.shift(); } else { this._historyPtr++; }
    this.canUndo.set(this._historyPtr > 0);
    this.canRedo.set(false);
  }

  undo(): void {
    if (this._historyPtr <= 0) return;
    this._historyPtr--;
    this._skipHistory = true;
    this.fields.set(this._history[this._historyPtr].map(f => ({ ...f })));
    this._skipHistory = false;
    this.selectedFieldId.set(null);
    this.refreshPreviewSchema();
    this.canUndo.set(this._historyPtr > 0);
    this.canRedo.set(true);
    this.showToast('Undo', 'info');
  }

  redo(): void {
    if (this._historyPtr >= this._history.length - 1) return;
    this._historyPtr++;
    this._skipHistory = true;
    this.fields.set(this._history[this._historyPtr].map(f => ({ ...f })));
    this._skipHistory = false;
    this.selectedFieldId.set(null);
    this.refreshPreviewSchema();
    this.canUndo.set(true);
    this.canRedo.set(this._historyPtr < this._history.length - 1);
    this.showToast('Redo', 'info');
  }

  // ── Keyboard navigation ─────────────────────────────────────────────────

  private navigateFields(delta: -1 | 1): void {
    const fs = this.fields();
    if (!fs.length) return;
    const idx = fs.findIndex(f => f.id === this.selectedFieldId());
    const next = Math.max(0, Math.min(fs.length - 1, idx + delta));
    this.selectField(fs[next].id);
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    // Don't hijack keys while the full-screen preview is open
    if (this.showPreviewOverlay()) return;

    const el = e.target as HTMLElement;
    const tag = el.tagName?.toUpperCase();
    // mat-select / menu / dialog render their popups in a CDK overlay on <body>
    const inOverlay = !!el.closest?.('.cdk-overlay-container');
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' ||
      !!el.closest?.('mat-form-field') || inOverlay || el.isContentEditable;

    // Escape closes the drawer — but if a dropdown/overlay is open, let it close first
    if (e.key === 'Escape') {
      if (!inOverlay) this.closeDrawer();
      return;
    }

    // Ctrl/Cmd+S saves even while typing (and stops the browser's save dialog)
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      this.onSave();
      this.showToast('Schema saved ✓', 'success');
      return;
    }

    // Everything below must NOT fire while typing, so Ctrl+Z stays as native
    // text-undo inside panel inputs and Delete can't nuke a field from a dropdown.
    if (isTyping) return;

    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'z' && !e.shiftKey) { e.preventDefault(); this.undo(); return; }
      if (e.key === 'z' &&  e.shiftKey) { e.preventDefault(); this.redo(); return; }
      if (e.key === 'y')                { e.preventDefault(); this.redo(); return; }
    }

    if ((e.key === 'Delete' || e.key === 'Backspace') && this.selectedFieldId()) {
      e.preventDefault();
      this.removeField(this.selectedFieldId()!);
      return;
    }

    if (e.key === 'ArrowUp')   { e.preventDefault(); this.navigateFields(-1); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); this.navigateFields(1);  return; }
  }

  // ── Column span helper for CSS Grid canvas ──────────────────────────────

  getColSpan(field: FormField): number {
    switch (field.layout?.column) {
      case 1:      return 3;   // quarter  (3/12)
      case 2:      return 6;   // half     (6/12)
      case 3:      return 9;   // 3/4      (9/12)
      case 'full': return 12;  // full     (12/12)
      default:     return 12;
    }
  }

  // ── Step / tab / panel editor (wizard, tabs, accordion) ─────────────────

  stepKindLabel(): string {
    switch (this.layout()) {
      case 'tabs':      return 'Tab';
      case 'accordion': return 'Panel';
      default:          return 'Step';
    }
  }

  private minStepsMessage(): string {
    switch (this.layout()) {
      case 'tabs':      return 'A tabbed form needs at least one tab';
      case 'accordion': return 'An accordion form needs at least one panel';
      default:          return 'A wizard needs at least one step';
    }
  }

  private newStepId(): string {
    return 'step_' + Math.random().toString(36).slice(2, 8);
  }

  /** Ensure step-based layouts have at least one section and all fields are assigned. */
  private ensureLayoutSteps(): void {
    let steps = this.wizardSteps();
    if (steps.length === 0) {
      steps = [{
        id: this.newStepId(),
        title: `${this.stepKindLabel()} 1`,
        fields: this.fields().map(f => f.id)
      }];
      this.wizardSteps.set(steps);
    } else {
      const assigned = new Set(steps.flatMap(s => s.fields));
      const orphans = this.fields().map(f => f.id).filter(id => !assigned.has(id));
      if (orphans.length) {
        steps = steps.map((s, i) => i === 0 ? { ...s, fields: [...s.fields, ...orphans] } : s);
        this.wizardSteps.set(steps);
      }
    }
    if (!this.activeStepId() || !steps.some(s => s.id === this.activeStepId())) {
      this.activeStepId.set(steps[0].id);
    }
  }

  selectStep(id: string): void { this.activeStepId.set(id); }

  addStep(): void {
    const id = this.newStepId();
    const n  = this.wizardSteps().length + 1;
    this.wizardSteps.update(s => [...s, { id, title: `${this.stepKindLabel()} ${n}`, fields: [] }]);
    this.activeStepId.set(id);
    this.refreshPreviewSchema();
  }

  renameStep(id: string, title: string): void {
    const t = (title || '').trim() || 'Untitled Step';
    this.wizardSteps.update(s => s.map(st => st.id === id ? { ...st, title: t } : st));
    this.refreshPreviewSchema();
  }

  deleteStep(id: string): void {
    const steps = this.wizardSteps();
    if (steps.length <= 1) { this.showToast(this.minStepsMessage(), 'info'); return; }
    const victim    = steps.find(s => s.id === id);
    const remaining = steps.filter(s => s.id !== id);
    // Preserve the deleted step's fields by folding them into the first remaining step
    if (victim?.fields.length) {
      remaining[0] = { ...remaining[0], fields: [...remaining[0].fields, ...victim.fields] };
    }
    this.wizardSteps.set(remaining);
    if (this.activeStepId() === id) this.activeStepId.set(remaining[0].id);
    this.refreshPreviewSchema();
  }

  moveStep(id: string, dir: -1 | 1): void {
    this.wizardSteps.update(s => {
      const idx = s.findIndex(st => st.id === id);
      const ni  = idx + dir;
      if (idx < 0 || ni < 0 || ni >= s.length) return s;
      const copy = [...s];
      const [m] = copy.splice(idx, 1);
      copy.splice(ni, 0, m);
      return copy;
    });
    this.refreshPreviewSchema();
  }

  /** Move a field into a different step (removing it from any other). */
  moveFieldToStep(fieldId: string, targetStepId: string): void {
    this.wizardSteps.update(steps => steps.map(s => {
      if (s.id === targetStepId) {
        return s.fields.includes(fieldId) ? s : { ...s, fields: [...s.fields, fieldId] };
      }
      return { ...s, fields: s.fields.filter(f => f !== fieldId) };
    }));
    this.activeStepId.set(targetStepId);
    this.pushHistory(this.fields());
    this.refreshPreviewSchema();
    this.showToast('Field moved to step', 'success');
  }

  /** Insert a field id into the active step (at index, or appended). */
  private assignToActiveStep(fieldId: string, index?: number): void {
    const stepId = this.activeStepId();
    if (!stepId) return;
    this.wizardSteps.update(steps => steps.map(s => {
      if (s.id !== stepId) return s;
      const fields = [...s.fields];
      if (index == null || index < 0 || index > fields.length) fields.push(fieldId);
      else fields.splice(index, 0, fieldId);
      return { ...s, fields };
    }));
  }

  private loadSchema(schema: FormSchema): void {
    this.metaForm.patchValue({
      name:   (schema as any).name ?? 'Untitled Form',
      slug:   schema.id           ?? 'untitled-form',
      layout: schema.layout       ?? 'single-page'
    });
    this.layout.set(schema.layout ?? 'single-page');
    this.fields.set(schema.fields ?? []);
    this.wizardSteps.set(schema.steps ?? []);
    if (this.usesSteps()) this.ensureLayoutSteps();
    this.slugManuallyEdited = true;
    this.emitMeta();

    if (schema.submitConfig) {
      const sc = schema.submitConfig;
      this.submitConfigForm.patchValue({
        apiEndpoint:      sc.apiEndpoint      ?? '',
        method:           sc.method           ?? 'POST',
        label:            sc.label            ?? 'Submit',
        successMessage:   sc.successMessage   ?? 'Form submitted successfully!',
        redirectUrl:      sc.redirectUrl      ?? '',
        resetAfterSubmit: sc.resetAfterSubmit ?? false,
        includeFormId:    sc.includeFormId    ?? false,
      });
      (sc.headers ?? []).forEach(h =>
        this.headersArray.push(this.fb.group({ key: [h.key], value: [h.value] }))
      );
    }
  }

  private refreshPreviewSchema(): void {
    this.previewSchema.set(this.buildSchema());
  }

  onAddField(type: FieldType): void {
    const field = createDefaultField(type);
    this.fields.update(f => [...f, field]);
    if (this.usesSteps()) this.assignToActiveStep(field.id);
    this.pushHistory(this.fields());
    this.selectedFieldId.set(field.id);
    this.refreshPreviewSchema();
  }

  onDrop(event: CdkDragDrop<FormField[]>): void {
    if (event.previousContainer.id === 'palette-list') {
      const item = event.item.data as { type: FieldType };
      if (!item?.type) return;
      const field = createDefaultField(item.type);
      if (this.usesSteps()) {
        this.fields.update(fs => [...fs, field]);
        this.assignToActiveStep(field.id, event.currentIndex);
      } else {
        this.fields.update(fs => {
          const copy = [...fs];
          copy.splice(event.currentIndex, 0, field);
          return copy;
        });
      }
      this.pushHistory(this.fields());
      this.selectedFieldId.set(field.id);
      this.refreshPreviewSchema();
    } else if (this.usesSteps()) {
      // reorder within the active step
      this.wizardSteps.update(steps => steps.map(s => {
        if (s.id !== this.activeStepId()) return s;
        const f = [...s.fields];
        moveItemInArray(f, event.previousIndex, event.currentIndex);
        return { ...s, fields: f };
      }));
      this.pushHistory(this.fields());
      this.refreshPreviewSchema();
    } else {
      this.fields.update(fs => {
        const copy = [...fs];
        moveItemInArray(copy, event.previousIndex, event.currentIndex);
        return copy.map((f, i) => ({ ...f, layout: { ...f.layout, order: i } }));
      });
      this.pushHistory(this.fields());
      this.refreshPreviewSchema();
    }
  }

  selectField(id: string): void {
    const cur = this.selectedFieldId();
    // Guard against losing unsaved edits when switching to a *different* field
    if (cur && cur !== id && !this.confirmDiscardIfDirty()) return;
    this.selectedFieldId.set(id);
  }

  onFieldUpdated(updated: FormField): void {
    this.fields.update(fs => fs.map(f => f.id === this.selectedFieldId() ? updated : f));
    this.pushHistory(this.fields());
    this.selectedFieldId.set(updated.id);
    this.refreshPreviewSchema();

    if (this.savedFlashTimer) clearTimeout(this.savedFlashTimer);
    this.savedFieldId.set(updated.id);
    this.savedFlashTimer = setTimeout(() => this.savedFieldId.set(null), 1200);

    this.showToast(`✓ "${updated.label}" updated`, 'success');
  }

  onDrawerRemove(id: string): void {
    // removeField already clears the selection — no dirty prompt on delete
    this.removeField(id);
  }

  removeField(id: string): void {
    this.fields.update(fs => fs.filter(f => f.id !== id));
    this.wizardSteps.update(steps => steps.map(s => ({ ...s, fields: s.fields.filter(f => f !== id) })));
    this.pushHistory(this.fields());
    if (this.selectedFieldId() === id) this.selectedFieldId.set(null);
    this.refreshPreviewSchema();
  }

  clearCanvas(): void {
    this.fields.set([]);
    if (this.usesSteps()) {
      const id = this.newStepId();
      this.wizardSteps.set([{ id, title: `${this.stepKindLabel()} 1`, fields: [] }]);
      this.activeStepId.set(id);
    } else {
      this.wizardSteps.set([]);
      this.activeStepId.set(null);
    }
    this.pushHistory([]);
    this.selectedFieldId.set(null);
    this.refreshPreviewSchema();
  }

  duplicateField(id: string): void {
    const fs  = this.fields();
    const idx = fs.findIndex(f => f.id === id);
    if (idx === -1) return;

    const original = fs[idx];
    const clone: FormField = JSON.parse(JSON.stringify(original)); // FormField is JSON-safe
    clone.id    = this.uniqueFieldId(original.type);
    clone.label = `${original.label} (copy)`;

    this.fields.update(arr => {
      const copy = [...arr];
      copy.splice(idx + 1, 0, clone);                       // insert right after the original
      return this.usesSteps() ? copy : copy.map((f, i) => ({ ...f, layout: { ...f.layout, order: i } }));
    });
    if (this.usesSteps()) {
      this.wizardSteps.update(steps => steps.map(s => {
        const i = s.fields.indexOf(id);
        if (i === -1) return s;
        const f = [...s.fields];
        f.splice(i + 1, 0, clone.id);
        return { ...s, fields: f };
      }));
    }
    this.pushHistory(this.fields());
    this.selectedFieldId.set(clone.id);
    this.refreshPreviewSchema();
    this.showToast(`Duplicated "${original.label}"`, 'success');
  }

  /** Generate a field id that doesn't collide with any existing field. */
  private uniqueFieldId(type: FieldType): string {
    const existing = new Set(this.fields().map(f => f.id));
    let id: string;
    do { id = `${type}_${++fieldCounter}`; } while (existing.has(id));
    return id;
  }

  onSave(): void {
    this.saveSchema.emit(this.buildSchema());
    this.markSaved();
  }

  buildSchema(): FormSchema {
    const meta = this.metaForm.value;
    const sc   = this.submitConfigForm.value;
    const headers = (sc.headers ?? []).filter((h: any) => h.key);

    return {
      id:      meta.slug,
      version: '1.0',
      layout:  meta.layout as LayoutType,
      name:    meta.name,
      fields:  this.fields(),
      steps: this.usesSteps() && this.wizardSteps().length ? this.wizardSteps() : undefined,
      submitConfig: {
        label:            sc.label          || 'Submit',
        successMessage:   sc.successMessage || 'Form submitted successfully!',
        apiEndpoint:      sc.apiEndpoint    || undefined,
        method:           sc.method,
        redirectUrl:      sc.redirectUrl    || undefined,
        headers:          headers.length    ? headers : undefined,
        resetAfterSubmit: sc.resetAfterSubmit || undefined,
        includeFormId:    sc.includeFormId    || undefined,
      }
    };
  }

  // ── Import ──────────────────────────────────────────────────────────────

  triggerImport(): void {
    this.importFileInput.nativeElement.value = '';
    this.importFileInput.nativeElement.click();
  }

  onImportFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const schema: FormSchema = JSON.parse(e.target?.result as string);
        this.loadSchema(schema);
        this.slugManuallyEdited = true;
        this.pushHistory(this.fields());
        this.refreshPreviewSchema();
        this.markSaved();
        this.showToast(`Imported "${(schema as any).name ?? 'form'}" — ${schema.fields?.length ?? 0} fields`, 'success');
      } catch {
        this.showToast('Invalid JSON — could not import schema', 'info');
      }
    };
    reader.readAsText(file);
  }

  // ── Export ──────────────────────────────────────────────────────────────

  exportJson(): void {
    const schema = this.buildSchema();
    const blob   = new Blob([JSON.stringify(schema, null, 2)], { type: 'application/json' });
    const url    = URL.createObjectURL(blob);
    const a      = document.createElement('a');
    a.href = url; a.download = `${schema.id ?? 'form'}-schema.json`; a.click();
    URL.revokeObjectURL(url);
    this.showToast('JSON downloaded', 'success');
  }

  copyShareUrl(): void {
    const schema  = this.buildSchema();
    const encoded = btoa(JSON.stringify(schema));
    const url     = `${window.location.origin}/forms/preview?schema=${encoded}`;
    navigator.clipboard.writeText(url).then(() => this.showToast('Share URL copied', 'success'));
  }

  copyEmbedCode(): void {
    const schema = this.buildSchema();
    const slug   = schema.id ?? 'your-form-slug';
    const code   = `<iframe src="${window.location.origin}/embed/${slug}" width="100%" height="600" frameborder="0" title="${schema.name ?? 'Form'}"></iframe>`;
    navigator.clipboard.writeText(code).then(() => this.showToast('Embed code copied', 'success'));
  }

  copyAngularCode(): void {
    const schema     = this.buildSchema();
    const schemaJson = JSON.stringify(schema, null, 2);
    const code       = `// Import FormEngineModule in your Angular app\nimport { FormRendererComponent } from '@form-engine/angular';\nimport { FormSchema } from '@form-engine/models';\n\nconst formSchema: FormSchema = ${schemaJson};\n\n// Template:\n// <app-form-renderer [formSchema]="formSchema" (formSubmitted)="onSubmit($event)" />`;
    navigator.clipboard.writeText(code).then(() => this.showToast('Angular snippet copied', 'info'));
  }

  private showToast(msg: string, type: 'success' | 'info'): void {
    this.toastMsg.set(msg);
    this.toastType.set(type);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastMsg.set(null), 3000);
  }
}
