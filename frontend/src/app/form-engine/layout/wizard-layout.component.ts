import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, inject, signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup } from '@angular/forms';
import { MatStepperModule } from '@angular/material/stepper';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { FormSchema, FormField, WizardStep } from '../engine/form-schema.models';
import { FormStateService } from '../engine/form-state.service';
import { ValidationService } from '../engine/validation.service';
import { GridLayoutComponent } from './grid-layout.component';

@Component({
  selector: 'app-wizard-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatStepperModule, MatButtonModule, MatIconModule,
    GridLayoutComponent
  ],
  template: `
    <mat-stepper [linear]="true" #stepper>
      @for (step of steps; track step.id; let i = $index) {
        <mat-step [label]="step.title" [completed]="i < currentStep()">
          <div class="step-content">
            <app-grid-layout
              [fields]="getStepFields(step)"
              [formGroup]="formGroup"
            />
          </div>
          <div class="step-actions">
            @if (i > 0) {
              <button mat-button matStepperPrevious type="button"
                      (click)="onBack(i)">
                Back
              </button>
            }
            @if (i < steps.length - 1) {
              <button mat-raised-button color="primary" type="button"
                      (click)="onNext(step, i)">
                Next
              </button>
            } @else {
              <button mat-raised-button color="primary" type="submit">
                {{ submitLabel }}
              </button>
            }
          </div>
        </mat-step>
      }
    </mat-stepper>
  `,
  styles: [`
    .step-content { padding: 24px 0; }
    .step-actions { display: flex; gap: 8px; justify-content: flex-end; padding: 16px 0; }
  `]
})
export class WizardLayoutComponent {
  @Input({ required: true }) schema!: FormSchema;
  @Input({ required: true }) formGroup!: FormGroup;
  @Input() submitLabel = 'Submit';
  @Output() stepChanged = new EventEmitter<number>();

  private readonly formState = inject(FormStateService);
  private readonly validationService = inject(ValidationService);

  readonly currentStep = this.formState.currentStep;

  get steps(): WizardStep[] {
    return this.schema.steps ?? [];
  }

  getStepFields(step: WizardStep): FormField[] {
    const fieldMap = new Map(this.schema.fields.map(f => [f.id, f]));
    return step.fields
      .map(id => fieldMap.get(id))
      .filter((f): f is FormField => !!f);
  }

  onNext(step: WizardStep, index: number): void {
    const fieldIds = step.fields;
    if (this.validationService.validateStep(fieldIds)) {
      this.formState.setCurrentStep(index + 1);
      this.stepChanged.emit(index + 1);
    }
  }

  onBack(index: number): void {
    this.formState.setCurrentStep(index - 1);
    this.stepChanged.emit(index - 1);
  }
}
