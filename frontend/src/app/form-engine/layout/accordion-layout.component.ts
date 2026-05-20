import {
  Component, Input, ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup } from '@angular/forms';
import { MatExpansionModule } from '@angular/material/expansion';

import { FormSchema, FormField, WizardStep } from '../engine/form-schema.models';
import { GridLayoutComponent } from './grid-layout.component';

@Component({
  selector: 'app-accordion-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatExpansionModule, GridLayoutComponent],
  template: `
    <mat-accordion multi>
      @for (step of steps; track step.id; let first = $first) {
        <mat-expansion-panel [expanded]="first">
          <mat-expansion-panel-header>
            <mat-panel-title>{{ step.title }}</mat-panel-title>
          </mat-expansion-panel-header>

          <app-grid-layout
            [fields]="getStepFields(step)"
            [formGroup]="formGroup"
          />
        </mat-expansion-panel>
      }
    </mat-accordion>

    <div class="submit-row">
      <button mat-raised-button color="primary" type="submit">
        {{ schema.submitConfig?.label ?? 'Submit' }}
      </button>
    </div>
  `,
  styles: [`.submit-row { display: flex; justify-content: flex-end; padding: 24px 0; }`]
})
export class AccordionLayoutComponent {
  @Input({ required: true }) schema!: FormSchema;
  @Input({ required: true }) formGroup!: FormGroup;

  get steps(): WizardStep[] {
    return this.schema.steps ?? [{ id: 'default', title: 'Form', fields: this.schema.fields.map(f => f.id) }];
  }

  getStepFields(step: WizardStep): FormField[] {
    const fieldMap = new Map(this.schema.fields.map(f => [f.id, f]));
    return step.fields.map(id => fieldMap.get(id)).filter((f): f is FormField => !!f);
  }
}
