import { Injectable, inject } from '@angular/core';
import { FormGroup, AbstractControl } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { FormField, FieldError } from './form-schema.models';
import { FormStateService } from './form-state.service';
import { buildSyncValidators, buildAsyncValidator, crossFieldValidator } from '../validators/field-validators';

@Injectable()
export class ValidationService {
  private readonly http = inject(HttpClient);
  private readonly formState = inject(FormStateService);

  private fields: FormField[] = [];
  private formGroup!: FormGroup;

  initialize(fields: FormField[], formGroup: FormGroup): void {
    this.fields = fields;
    this.formGroup = formGroup;
  }

  applyValidatorsToControl(field: FormField, control: AbstractControl): void {
    const syncValidators = buildSyncValidators(field.validations);
    control.setValidators(syncValidators);

    if (field.validations?.custom) {
      const asyncValidator = buildAsyncValidator(
        field.validations.custom,
        this.http,
        () => this.formState.values() as Record<string, unknown>
      );
      control.setAsyncValidators([asyncValidator]);
    }

    if (field.validations?.crossField) {
      const crossField = field.validations.crossField;
      const crossValidator = crossFieldValidator(
        crossField,
        () => this.formState.getValue(crossField.targetField)
      );
      control.addValidators([crossValidator]);
    }

    control.updateValueAndValidity({ emitEvent: false });
  }

  validateField(fieldId: string): FieldError | null {
    const control = this.formGroup.get(fieldId);
    if (!control) return null;

    control.markAsTouched();
    control.updateValueAndValidity();

    if (control.errors) {
      const [type, message] = Object.entries(control.errors)[0];
      const err: FieldError = {
        fieldId,
        message: typeof message === 'string' ? message : String(message),
        type
      };
      this.formState.setFieldError(fieldId, err);
      return err;
    }

    this.formState.setFieldError(fieldId, null);
    return null;
  }

  validateAll(): boolean {
    let isValid = true;
    const visibleIds = this.formState.getVisibleFields();

    for (const fieldId of visibleIds) {
      const error = this.validateField(fieldId);
      if (error) isValid = false;
    }

    return isValid;
  }

  validateStep(fieldIds: string[]): boolean {
    let isValid = true;
    for (const fieldId of fieldIds) {
      const control = this.formGroup.get(fieldId);
      if (!control) continue;

      const state = this.formState.getFieldState(fieldId);
      if (!state?.visible) continue;

      const error = this.validateField(fieldId);
      if (error) isValid = false;
    }
    return isValid;
  }

  clearAllErrors(): void {
    for (const field of this.fields) {
      this.formState.setFieldError(field.id, null);
    }
  }
}
