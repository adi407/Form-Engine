import {
  Component, Input, ChangeDetectionStrategy, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup } from '@angular/forms';

import { FormField, FieldLayout } from '../engine/form-schema.models';
import { FormStateService } from '../engine/form-state.service';
import { FieldRendererComponent } from './field-renderer.component';

@Component({
  selector: 'app-grid-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FieldRendererComponent],
  template: `
    <div class="form-grid">
      @for (field of visibleFields; track field.id) {
        <div class="grid-cell" [style.grid-column]="columnSpan(field.layout?.column)">
          <app-field-renderer [field]="field" [formGroup]="formGroup" />
        </div>
      }
    </div>
  `,
  styles: [`
    .form-grid {
      display: grid;
      grid-template-columns: repeat(12, 1fr);
      gap: 16px;
      align-items: start;
    }

    /* grid-column is set inline via [style.grid-column] */
    .grid-cell { min-width: 0; }

    /* On tablet: collapse 25% cells to 50% */
    @media (max-width: 900px) {
      .grid-cell[style*="span 3"]  { grid-column: span 6 !important; }
    }

    /* On mobile: everything full-width */
    @media (max-width: 600px) {
      .grid-cell { grid-column: span 12 !important; }
    }
  `]
})
export class GridLayoutComponent {
  @Input({ required: true }) fields!: FormField[];
  @Input({ required: true }) formGroup!: FormGroup;

  private readonly formState = inject(FormStateService);

  get visibleFields(): FormField[] {
    const visibleIds = new Set(this.formState.visibleFieldIds());
    return this.fields
      .filter(f => visibleIds.has(f.id) || f.type === 'hidden')
      .sort((a, b) => (a.layout?.order ?? 0) - (b.layout?.order ?? 0));
  }

  columnSpan(col: FieldLayout['column'] | undefined): string {
    switch (col) {
      case 1:      return 'span 3';   // 25%
      case 2:      return 'span 6';   // 50%
      case 3:      return 'span 9';   // 75%
      case 'full': return 'span 12';  // 100%
      default:     return 'span 12';
    }
  }
}
