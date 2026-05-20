import {
  AbstractControl, AsyncValidatorFn, ValidationErrors, ValidatorFn
} from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import {
  Observable, of, debounceTime, distinctUntilChanged,
  switchMap, map, catchError, first
} from 'rxjs';
import { FieldValidations, CustomValidation, CrossFieldValidation } from '../engine/form-schema.models';

// ── Sync validators factory ───────────────────────────────────────────────

export function buildSyncValidators(validations?: FieldValidations): ValidatorFn[] {
  if (!validations) return [];
  const validators: ValidatorFn[] = [];

  if (validations.required) validators.push(requiredValidator());
  if (validations.minLength != null) validators.push(minLengthValidator(validations.minLength));
  if (validations.maxLength != null) validators.push(maxLengthValidator(validations.maxLength));
  if (validations.min != null) validators.push(minValidator(validations.min));
  if (validations.max != null) validators.push(maxValidator(validations.max));
  if (validations.pattern) validators.push(patternValidator(validations.pattern));
  if (validations.email) validators.push(emailValidator());
  if (validations.url) validators.push(urlValidator());

  return validators;
}

function requiredValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    if (val === null || val === undefined || val === '') {
      return { required: 'This field is required' };
    }
    if (Array.isArray(val) && val.length === 0) {
      return { required: 'At least one option must be selected' };
    }
    return null;
  };
}

function minLengthValidator(min: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    if (!val) return null;
    return String(val).length < min
      ? { minLength: `Minimum ${min} characters required` }
      : null;
  };
}

function maxLengthValidator(max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    if (!val) return null;
    return String(val).length > max
      ? { maxLength: `Maximum ${max} characters allowed` }
      : null;
  };
}

function minValidator(min: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = Number(control.value);
    if (isNaN(val)) return null;
    return val < min ? { min: `Minimum value is ${min}` } : null;
  };
}

function maxValidator(max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = Number(control.value);
    if (isNaN(val)) return null;
    return val > max ? { max: `Maximum value is ${max}` } : null;
  };
}

function patternValidator(pattern: string): ValidatorFn {
  const regex = new RegExp(pattern);
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    if (!val) return null;
    return regex.test(String(val)) ? null : { pattern: 'Invalid format' };
  };
}

function emailValidator(): ValidatorFn {
  const emailRegex = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    if (!val) return null;
    return emailRegex.test(String(val)) ? null : { email: 'Invalid email address' };
  };
}

function urlValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    if (!val) return null;
    try {
      new URL(String(val));
      return null;
    } catch {
      return { url: 'Invalid URL' };
    }
  };
}

// ── Cross-field validator ─────────────────────────────────────────────────

export function crossFieldValidator(
  config: CrossFieldValidation,
  getTargetValue: () => unknown
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    const target = getTargetValue();

    let isValid = true;
    switch (config.type) {
      case 'match':
        isValid = val === target;
        break;
      case 'not_match':
        isValid = val !== target;
        break;
      case 'greater_than':
        isValid = Number(val) > Number(target);
        break;
      case 'less_than':
        isValid = Number(val) < Number(target);
        break;
    }

    return isValid ? null : { crossField: config.errorMessage };
  };
}

// ── Async validator factory ───────────────────────────────────────────────

export function buildAsyncValidator(
  config: CustomValidation,
  http: HttpClient,
  getFormValues: () => Record<string, unknown>
): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const val = control.value;
    if (!val) return of(null);

    return of(val).pipe(
      debounceTime(config.debounceMs ?? 400),
      distinctUntilChanged(),
      switchMap(value =>
        http.post<{ valid: boolean; message?: string }>(config.url, {
          value,
          formValues: getFormValues()
        }).pipe(
          map(res => res.valid ? null : { custom: config.errorMessage }),
          catchError(() => of(null))
        )
      ),
      first()
    );
  };
}
