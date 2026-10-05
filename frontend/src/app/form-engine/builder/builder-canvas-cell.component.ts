import {
  Component, Input, Output, EventEmitter,
  OnInit, OnChanges, SimpleChanges,
  ChangeDetectionStrategy, inject, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import { FormField } from '../engine/form-schema.models';
import { FormStateService } from '../engine/form-state.service';
import { OptionsResolverService } from '../engine/options-resolver.service';
import { FieldRendererComponent } from '../layout/field-renderer.component';

/**
 * BuilderCanvasCellComponent — renders ONE real form field inside the builder canvas.
 *
 * • Provides its own isolated FormStateService + OptionsResolverService so each
 *   cell is self-contained (no cross-field dependency evaluation needed in canvas).
 * • The rendered field has pointer-events: none — the cell's overlay captures all
 *   mouse interaction and emits (select) / (delete) to the parent.
 * • The ⠿ drag-handle in the toolbar uses cdkDragHandle which automatically
 *   registers with the nearest cdkDrag ancestor (on the parent host div).
 */
@Component({
  selector: 'app-builder-canvas-cell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    FormStateService,
    OptionsResolverService,
  ],
  imports: [
    CommonModule, ReactiveFormsModule,
    CdkDragHandle, MatIconModule, MatTooltipModule,
    FieldRendererComponent,
  ],
  template: `
    <div class="cell" [class.selected]="selected" [class.saved]="saved" (click)="onCellClick()">

      <!-- ── Toolbar (slides in on hover / always visible when selected) ── -->
      <div class="cell-toolbar">
        <span class="drag-grip" cdkDragHandle title="Drag to reorder">
          <mat-icon>drag_indicator</mat-icon>
        </span>

        <span class="order-num" matTooltip="Field order">{{ index }}</span>
        <span class="type-chip" [attr.data-type]="field.type">{{ field.type }}</span>
        <span class="field-name" [matTooltip]="'ID: ' + field.id">{{ field.label }}</span>

        <span class="tb-spacer"></span>

        @if (field.validations?.required) {
          <span class="badge-req" matTooltip="Required">R</span>
        }
        @if (field.optionsSource?.type === 'api') {
          <span class="badge-src api" matTooltip="API-sourced">API</span>
        }
        @if (field.optionsSource?.type === 'dependent') {
          <span class="badge-src dep" matTooltip="Dependent dropdown">DEP</span>
        }
        @if (field.autoFill) {
          <span class="badge-src fill" matTooltip="Auto-fill enabled">
            <mat-icon>auto_fix_high</mat-icon>
          </span>
        }
        @if (field.visibleWhenGroups?.length || field.dependsOn?.length) {
          <span class="badge-src cond" matTooltip="Has conditions">
            <mat-icon>device_hub</mat-icon>
          </span>
        }

        @if (steps.length > 1) {
          <select class="step-move-select"
                  [value]="stepId"
                  (click)="$event.stopPropagation()"
                  (change)="onMoveToStep($event)"
                  matTooltip="Move this field to another step">
            @for (s of steps; track s.id) {
              <option [value]="s.id">{{ s.title }}</option>
            }
          </select>
        }

        <button class="tb-btn dup-btn"
                (click)="onDuplicate($event)"
                matTooltip="Duplicate field">
          <mat-icon>content_copy</mat-icon>
        </button>

        <button class="tb-btn delete-btn"
                (click)="onDelete($event)"
                matTooltip="Remove field">
          <mat-icon>delete_outline</mat-icon>
        </button>
      </div>

      <!-- ── Live form field (pointer-events: none via CSS) ── -->
      <div class="cell-field">
        @if (ready) {
          <app-field-renderer [field]="canvasField" [formGroup]="formGroup" />
        }
      </div>

    </div>
  `,
  styles: [`
    :host { display: block; }

    .cell {
      position: relative;
      background: #fff;
      border: 2px solid #e2e8f0;
      border-radius: 10px;
      transition: border-color 0.15s, box-shadow 0.15s;
      cursor: pointer;
      overflow: hidden;
    }

    .cell:hover {
      border-color: #93c5fd;
      box-shadow: 0 2px 10px rgba(59,130,246,0.12);
    }
    .cell:hover .cell-toolbar { opacity: 1; transform: translateY(0); }

    .cell.selected {
      border-color: #3b82f6;
      box-shadow: 0 0 0 3px rgba(59,130,246,0.15);
    }
    .cell.selected .cell-toolbar { opacity: 1; transform: translateY(0); }

    /* ── Toolbar ──────────────────────────────────────────── */
    .cell-toolbar {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 5px 8px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      opacity: 0;
      transform: translateY(-4px);
      transition: opacity 0.15s, transform 0.15s;
      min-height: 34px;
    }

    .drag-grip {
      display: flex;
      align-items: center;
      color: #94a3b8;
      cursor: grab;
      padding: 2px;
      border-radius: 3px;
      transition: color 0.12s;
      touch-action: none;
    }
    .drag-grip:hover { color: #475569; }
    .drag-grip:active { cursor: grabbing; }
    .drag-grip mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .order-num {
      display: flex;
      align-items: center;
      justify-content: center;
      min-width: 18px;
      height: 18px;
      padding: 0 4px;
      font-size: 0.62rem;
      font-weight: 700;
      color: #64748b;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      border-radius: 9px;
      flex-shrink: 0;
    }

    .type-chip {
      font-size: 0.6rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      padding: 2px 6px;
      border-radius: 8px;
      background: #dbeafe;
      color: #1e40af;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .field-name {
      font-size: 0.75rem;
      font-weight: 600;
      color: #334155;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 180px;
    }

    .tb-spacer { flex: 1; }

    /* Inline badges */
    .badge-req {
      font-size: 0.58rem; font-weight: 700;
      padding: 1px 5px; border-radius: 4px;
      background: #fef3c7; color: #92400e;
    }
    .badge-src {
      display: flex; align-items: center;
      font-size: 0.58rem; font-weight: 700;
      padding: 1px 5px; border-radius: 4px;
    }
    .badge-src mat-icon { font-size: 10px; width: 10px; height: 10px; }
    .badge-src.api  { background: #d1fae5; color: #065f46; }
    .badge-src.dep  { background: #ede9fe; color: #5b21b6; }
    .badge-src.fill { background: #fce7f3; color: #9d174d; }
    .badge-src.cond { background: #ede9fe; color: #5b21b6; }

    /* Delete button */
    .tb-btn {
      display: flex; align-items: center; justify-content: center;
      width: 24px; height: 24px;
      background: none; border: none; border-radius: 4px;
      cursor: pointer; transition: all 0.12s;
      flex-shrink: 0;
    }
    .dup-btn { color: #94a3b8; }
    .dup-btn:hover { color: #3b82f6; background: #eff6ff; }
    .delete-btn { color: #94a3b8; }
    .delete-btn:hover { color: #ef4444; background: #fef2f2; }
    .tb-btn mat-icon { font-size: 15px; width: 15px; height: 15px; }

    /* Move-to-step selector (wizard mode) */
    .step-move-select {
      max-width: 110px;
      height: 22px;
      font-size: 0.68rem;
      color: #475569;
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 5px;
      padding: 0 4px;
      cursor: pointer;
      outline: none;
      flex-shrink: 0;
    }
    .step-move-select:hover { border-color: #93c5fd; }

    /* ── Field area ───────────────────────────────────────── */
    .cell-field {
      padding: 10px 12px;
      pointer-events: none;   /* all interaction handled by .cell */
      user-select: none;
    }

    /* ── Saved flash (triggered by parent via [saved] input) ── */
    .cell.saved { animation: savedFlash 1.2s ease forwards; }
    @keyframes savedFlash {
      0%   { border-color: #16a34a; background: #dcfce7; box-shadow: 0 2px 12px rgba(22,163,74,0.25); }
      70%  { border-color: #16a34a; background: #dcfce7; }
      100% { border-color: #3b82f6; background: #eff6ff; }
    }

    /* ── CDK drag states (applied to host wrapper) ── */
    :host.cdk-drag-placeholder { opacity: 0 !important; }
  `]
})
export class BuilderCanvasCellComponent implements OnInit, OnChanges {
  @Input({ required: true }) field!: FormField;
  @Input() selected = false;
  @Input() saved    = false;
  @Input() index    = 1;       // 1-based position shown in the toolbar
  @Input() steps: { id: string; title: string }[] = [];  // wizard steps (empty when not wizard)
  @Input() stepId: string | null = null;                 // step this field currently belongs to
  @Output() select    = new EventEmitter<void>();
  @Output() delete    = new EventEmitter<void>();
  @Output() duplicate = new EventEmitter<void>();
  @Output() moveToStep = new EventEmitter<string>();

  private readonly formState = inject(FormStateService);
  private readonly cdr       = inject(ChangeDetectorRef);

  formGroup!: FormGroup;
  canvasField!: FormField; // field with all conditions stripped — always visible
  ready = false;

  ngOnInit(): void {
    this.initForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Re-initialize when the field definition changes (e.g. user renamed it in the drawer)
    if (changes['field'] && !changes['field'].firstChange) {
      this.initForm();
      this.cdr.markForCheck();
    }
  }

  private initForm(): void {
    // Strip all conditional logic — in the canvas every field is always visible
    this.canvasField = {
      ...this.field,
      hidden:            false,
      disabled:          false,
      readonly:          false,
      visibleWhenGroups: undefined,
      dependsOn:         undefined,
    };

    // Single-field FormGroup — just enough to render the field component
    this.formGroup = new FormGroup({
      [this.field.id]: new FormControl(this.field.defaultValue ?? null),
    });

    // Initialize FormStateService for this isolated field
    this.formState.initialize([this.canvasField]);
    this.ready = true;
  }

  onCellClick(): void {
    this.select.emit();
  }

  onDelete(event: MouseEvent): void {
    event.stopPropagation(); // prevent (click) on host from also firing selectField
    this.delete.emit();
  }

  onDuplicate(event: MouseEvent): void {
    event.stopPropagation();
    this.duplicate.emit();
  }

  onMoveToStep(event: Event): void {
    const targetStepId = (event.target as HTMLSelectElement).value;
    if (targetStepId && targetStepId !== this.stepId) this.moveToStep.emit(targetStepId);
  }
}
