import {
  Component, Input, ChangeDetectionStrategy, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';

import { FormSchema, FormField, WizardStep } from '../engine/form-schema.models';
import { FormStateService } from '../engine/form-state.service';
import { GridLayoutComponent } from './grid-layout.component';

@Component({
  selector: 'app-tabs-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatTabsModule, GridLayoutComponent],
  template: `
    <mat-tab-group animationDuration="300ms">
      @for (step of steps; track step.id) {
        <mat-tab [label]="step.title">
          <div class="tab-content">
            <app-grid-layout
              [fields]="getStepFields(step)"
              [formGroup]="formGroup"
            />
          </div>
        </mat-tab>
      }
    </mat-tab-group>

    <div class="submit-row">
      <button mat-raised-button color="primary" type="submit">
        {{ schema.submitConfig?.label ?? 'Submit' }}
      </button>
    </div>
  `,
  styles: [`
    .tab-content { padding: 24px 0; }
    .submit-row  { display: flex; justify-content: flex-end; padding: 16px 0; }
  `]
})
export class TabsLayoutComponent {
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
