import {
  Component, Output, EventEmitter, ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { FieldType } from '../engine/form-schema.models';

interface PaletteItem {
  type: FieldType;
  label: string;
  icon: string;
  category: string;
}

const PALETTE_ITEMS: PaletteItem[] = [
  // Basic
  { type: 'text',           label: 'Text',           icon: 'text_fields',          category: 'Basic' },
  { type: 'email',          label: 'Email',          icon: 'email',                category: 'Basic' },
  { type: 'password',       label: 'Password',       icon: 'lock',                 category: 'Basic' },
  { type: 'number',         label: 'Number',         icon: 'pin',                  category: 'Basic' },
  { type: 'phone',          label: 'Phone',          icon: 'phone',                category: 'Basic' },
  { type: 'textarea',       label: 'Textarea',       icon: 'notes',                category: 'Basic' },
  // Choice
  { type: 'select',         label: 'Select',         icon: 'arrow_drop_down_circle', category: 'Choice' },
  { type: 'multi-select',   label: 'Multi-Select',   icon: 'checklist',            category: 'Choice' },
  { type: 'radio',          label: 'Radio',          icon: 'radio_button_checked', category: 'Choice' },
  { type: 'checkbox',       label: 'Checkbox',       icon: 'check_box',            category: 'Choice' },
  { type: 'checkbox-group', label: 'Checkbox Group', icon: 'playlist_add_check',   category: 'Choice' },
  { type: 'toggle',         label: 'Toggle',         icon: 'toggle_on',            category: 'Choice' },
  // Date & Time
  { type: 'date',           label: 'Date',           icon: 'calendar_today',       category: 'Date & Time' },
  { type: 'time',           label: 'Time',           icon: 'schedule',             category: 'Date & Time' },
  { type: 'date-time',      label: 'Date & Time',    icon: 'event',                category: 'Date & Time' },
  { type: 'date-range',     label: 'Date Range',     icon: 'date_range',           category: 'Date & Time' },
  // Upload
  { type: 'file',           label: 'File Upload',    icon: 'upload_file',          category: 'Upload' },
  { type: 'image',          label: 'Image Upload',   icon: 'image',                category: 'Upload' },
  { type: 'signature',      label: 'Signature',      icon: 'draw',                 category: 'Upload' },
  // Advanced
  { type: 'slider',         label: 'Slider',         icon: 'tune',                 category: 'Advanced' },
  { type: 'rating',         label: 'Rating',         icon: 'star',                 category: 'Advanced' },
  { type: 'otp',            label: 'OTP Code',       icon: 'dialpad',              category: 'Advanced' },
  { type: 'rich-text',      label: 'Rich Text',      icon: 'format_color_text',    category: 'Advanced' },
  { type: 'color-picker',   label: 'Color Picker',   icon: 'palette',              category: 'Advanced' },
  { type: 'calculated',     label: 'Calculated',     icon: 'calculate',            category: 'Advanced' },
  { type: 'address',        label: 'Address',        icon: 'home',                 category: 'Advanced' },
  { type: 'map',            label: 'Map Pin',        icon: 'location_on',          category: 'Advanced' },
  // Layout
  { type: 'repeater',       label: 'Repeater',       icon: 'repeat',               category: 'Layout' },
  { type: 'group',          label: 'Field Group',    icon: 'folder',               category: 'Layout' },
  { type: 'instruction',    label: 'Instruction',    icon: 'info',                 category: 'Layout' },
  { type: 'divider',        label: 'Divider',        icon: 'horizontal_rule',      category: 'Layout' },
  { type: 'hidden',         label: 'Hidden',         icon: 'visibility_off',       category: 'Layout' },
];

@Component({
  selector: 'app-builder-field-palette',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatTooltipModule, DragDropModule],
  template: `
    <div class="palette-header">
      <mat-icon class="palette-icon">widgets</mat-icon>
      <span>Field Types</span>
    </div>
    <div
      class="palette-scroll"
      cdkDropList
      id="palette-list"
      [cdkDropListSortingDisabled]="true"
      [cdkDropListConnectedTo]="['canvas-list']"
    >
      @for (category of categories; track category) {
        <div class="category-section">
          <div class="category-label">{{ category }}</div>
          <div class="palette-grid">
            @for (item of getByCategory(category); track item.type) {
              <div
                class="palette-item"
                cdkDrag
                [cdkDragData]="item"
                [matTooltip]="item.label"
                matTooltipPosition="right"
                (click)="addField.emit(item.type)"
              >
                <div *cdkDragPreview class="drag-preview">
                  <mat-icon>{{ item.icon }}</mat-icon>
                  <span>{{ item.label }}</span>
                </div>
                <div *cdkDragPlaceholder class="drag-placeholder-inline"></div>
                <mat-icon>{{ item.icon }}</mat-icon>
                <span>{{ item.label }}</span>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      background: #1e293b;
      overflow: hidden;
    }

    .palette-header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 14px 16px 10px;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #94a3b8;
      border-bottom: 1px solid #334155;
      flex-shrink: 0;
    }

    .palette-icon { font-size: 16px; width: 16px; height: 16px; color: #64748b; }

    .palette-scroll {
      flex: 1;
      overflow-y: auto;
      padding: 12px;
      scrollbar-width: thin;
      scrollbar-color: #334155 transparent;
    }
    .palette-scroll::-webkit-scrollbar { width: 4px; }
    .palette-scroll::-webkit-scrollbar-track { background: transparent; }
    .palette-scroll::-webkit-scrollbar-thumb { background: #334155; border-radius: 2px; }

    .category-section { margin-bottom: 16px; }

    .category-label {
      font-size: 0.65rem;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      padding: 4px 2px;
      margin-bottom: 6px;
    }

    .palette-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 4px;
    }

    .palette-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      padding: 8px 4px;
      border: 1px solid #334155;
      border-radius: 6px;
      cursor: grab;
      background: #0f172a;
      color: #94a3b8;
      font-size: 0.65rem;
      text-align: center;
      transition: all 0.15s;
      user-select: none;
    }
    .palette-item:hover {
      border-color: #3b82f6;
      background: #1e3a5f;
      color: #60a5fa;
      transform: translateY(-1px);
    }
    .palette-item mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .palette-item.cdk-drag-animating { transition: transform 250ms cubic-bezier(0,0,.2,1); }
    .palette-item.cdk-drag-placeholder { opacity: 0; }

    .drag-preview {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      background: #1e40af;
      color: #fff;
      border-radius: 6px;
      font-size: 0.8rem;
      font-weight: 500;
      box-shadow: 0 8px 24px rgba(0,0,0,0.3);
    }
    .drag-preview mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .drag-placeholder-inline {
      display: none;
    }
  `]
})
export class BuilderFieldPaletteComponent {
  @Output() addField = new EventEmitter<FieldType>();

  readonly items = PALETTE_ITEMS;

  get categories(): string[] {
    return [...new Set(PALETTE_ITEMS.map(i => i.category))];
  }

  getByCategory(category: string): PaletteItem[] {
    return PALETTE_ITEMS.filter(i => i.category === category);
  }
}
