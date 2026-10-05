import {
  Component, Output, EventEmitter, ChangeDetectionStrategy, signal, computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { FieldType } from '../engine/form-schema.models';

export interface PaletteItem {
  type: FieldType;
  label: string;
  icon: string;
  category: string;
}

export const PALETTE_ITEMS: PaletteItem[] = [
  { type: 'text',           label: 'Text',           icon: 'text_fields',            category: 'Basic' },
  { type: 'email',          label: 'Email',          icon: 'email',                  category: 'Basic' },
  { type: 'password',       label: 'Password',       icon: 'lock',                   category: 'Basic' },
  { type: 'number',         label: 'Number',         icon: 'pin',                    category: 'Basic' },
  { type: 'phone',          label: 'Phone',          icon: 'phone',                  category: 'Basic' },
  { type: 'textarea',       label: 'Textarea',       icon: 'notes',                  category: 'Basic' },
  { type: 'select',         label: 'Select',         icon: 'arrow_drop_down_circle', category: 'Choice' },
  { type: 'multi-select',   label: 'Multi-Select',   icon: 'checklist',              category: 'Choice' },
  { type: 'radio',          label: 'Radio',          icon: 'radio_button_checked',   category: 'Choice' },
  { type: 'checkbox',       label: 'Checkbox',       icon: 'check_box',              category: 'Choice' },
  { type: 'checkbox-group', label: 'Checkbox Group', icon: 'playlist_add_check',     category: 'Choice' },
  { type: 'toggle',         label: 'Toggle',         icon: 'toggle_on',            category: 'Choice' },
  { type: 'date',           label: 'Date',           icon: 'calendar_today',         category: 'Date & Time' },
  { type: 'time',           label: 'Time',           icon: 'schedule',               category: 'Date & Time' },
  { type: 'date-time',      label: 'Date & Time',    icon: 'event',                  category: 'Date & Time' },
  { type: 'date-range',     label: 'Date Range',     icon: 'date_range',             category: 'Date & Time' },
  { type: 'file',           label: 'File Upload',    icon: 'upload_file',            category: 'Upload' },
  { type: 'image',          label: 'Image Upload',   icon: 'image',                  category: 'Upload' },
  { type: 'signature',      label: 'Signature',      icon: 'draw',                   category: 'Upload' },
  { type: 'slider',         label: 'Slider',         icon: 'tune',                   category: 'Advanced' },
  { type: 'rating',         label: 'Rating',         icon: 'star',                   category: 'Advanced' },
  { type: 'otp',            label: 'OTP Code',       icon: 'dialpad',                category: 'Advanced' },
  { type: 'rich-text',      label: 'Rich Text',      icon: 'format_color_text',      category: 'Advanced' },
  { type: 'color-picker',   label: 'Color Picker',   icon: 'palette',                category: 'Advanced' },
  { type: 'calculated',     label: 'Calculated',     icon: 'calculate',              category: 'Advanced' },
  { type: 'address',        label: 'Address',        icon: 'home',                   category: 'Advanced' },
  { type: 'map',            label: 'Map Pin',        icon: 'location_on',            category: 'Advanced' },
  { type: 'repeater',       label: 'Repeater',       icon: 'repeat',                 category: 'Layout' },
  { type: 'group',          label: 'Field Group',    icon: 'folder',                 category: 'Layout' },
  { type: 'instruction',    label: 'Instruction',    icon: 'info',                   category: 'Layout' },
  { type: 'divider',        label: 'Divider',        icon: 'horizontal_rule',        category: 'Layout' },
  { type: 'hidden',         label: 'Hidden',         icon: 'visibility_off',         category: 'Layout' },
];

export const QUICK_ADD_ITEMS: PaletteItem[] = [
  PALETTE_ITEMS.find(i => i.type === 'text')!,
  PALETTE_ITEMS.find(i => i.type === 'select')!,
  PALETTE_ITEMS.find(i => i.type === 'date')!,
  PALETTE_ITEMS.find(i => i.type === 'file')!,
  PALETTE_ITEMS.find(i => i.type === 'email')!,
  PALETTE_ITEMS.find(i => i.type === 'textarea')!,
];

@Component({
  selector: 'app-builder-field-palette',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, MatButtonModule, MatIconModule, MatTooltipModule, DragDropModule],
  template: `
    <div class="palette-search-wrap">
      <mat-icon class="search-icon">search</mat-icon>
      <input class="palette-search" type="search" placeholder="Search fields…"
             [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" />
      @if (searchQuery()) {
        <button class="search-clear" type="button" (click)="searchQuery.set('')">
          <mat-icon>close</mat-icon>
        </button>
      }
    </div>

    <div
      class="palette-scroll"
      cdkDropList
      id="palette-list"
      [cdkDropListSortingDisabled]="true"
      [cdkDropListConnectedTo]="['canvas-list']"
    >
      @if (filteredCategories().length === 0) {
        <p class="no-results">No fields match "{{ searchQuery() }}"</p>
      }
      @for (category of filteredCategories(); track category) {
        <div class="category-section">
          <div class="category-label">{{ category }}</div>
          <div class="palette-grid">
            @for (item of getFilteredByCategory(category); track item.type) {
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
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }

    .palette-search-wrap {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 10px;
      border-bottom: 0.5px solid var(--ios-separator);
      flex-shrink: 0;
    }
    .search-icon {
      font-size: 16px; width: 16px; height: 16px;
      color: var(--ios-tertiary); flex-shrink: 0;
    }
    .palette-search {
      flex: 1;
      border: none;
      background: var(--ios-fill);
      border-radius: 8px;
      padding: 7px 10px;
      font-family: var(--ios-font);
      font-size: 0.84rem;
      color: var(--ios-label);
      outline: none;
    }
    .palette-search:focus { box-shadow: 0 0 0 2px rgba(0, 122, 255, 0.2); }
    .search-clear {
      display: flex; align-items: center; justify-content: center;
      width: 24px; height: 24px;
      border: none; background: none;
      color: var(--ios-tertiary); cursor: pointer; border-radius: 50%;
    }
    .search-clear mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .palette-scroll {
      flex: 1;
      overflow-y: auto;
      padding: 10px;
    }

    .no-results {
      text-align: center;
      color: var(--ios-tertiary);
      font-size: 0.82rem;
      padding: 24px 8px;
      margin: 0;
    }

    .category-section { margin-bottom: 14px; }

    .category-label {
      font-size: 0.65rem;
      font-weight: 700;
      color: var(--ios-tertiary);
      text-transform: uppercase;
      letter-spacing: 0.6px;
      padding: 4px 2px;
      margin-bottom: 6px;
    }

    .palette-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 6px;
    }

    .palette-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      padding: 8px 4px;
      border: none;
      border-radius: var(--ios-radius-sm);
      cursor: grab;
      background: var(--ios-fill);
      color: var(--ios-secondary);
      font-size: 0.65rem;
      text-align: center;
      transition: all 0.15s;
      user-select: none;
      font-family: var(--ios-font);
    }
    .palette-item:active { transform: scale(0.97); }
    .palette-item:hover {
      background: rgba(0, 122, 255, 0.12);
      color: var(--ios-blue);
    }
    .palette-item mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .palette-item.cdk-drag-animating { transition: transform 250ms cubic-bezier(0,0,.2,1); }
    .palette-item.cdk-drag-placeholder { opacity: 0; }

    .drag-preview {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      background: var(--ios-blue);
      color: #fff;
      border-radius: var(--ios-radius-sm);
      font-size: 0.8rem;
      font-weight: 500;
      box-shadow: var(--ios-shadow);
    }
    .drag-preview mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .drag-placeholder-inline { display: none; }
  `]
})
export class BuilderFieldPaletteComponent {
  @Output() addField = new EventEmitter<FieldType>();

  readonly searchQuery = signal('');

  readonly filteredItems = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return PALETTE_ITEMS;
    return PALETTE_ITEMS.filter(i =>
      i.label.toLowerCase().includes(q) ||
      i.type.toLowerCase().includes(q) ||
      i.category.toLowerCase().includes(q)
    );
  });

  readonly filteredCategories = computed(() =>
    [...new Set(this.filteredItems().map(i => i.category))]
  );

  getFilteredByCategory(category: string): PaletteItem[] {
    return this.filteredItems().filter(i => i.category === category);
  }
}
