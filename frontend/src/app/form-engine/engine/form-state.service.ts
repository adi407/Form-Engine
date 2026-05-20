import { Injectable, signal, computed } from '@angular/core';
import { FormField, FieldState, FieldError, FieldOption, FormSchema } from './form-schema.models';

@Injectable()
export class FormStateService {

  // ── Core signals ─────────────────────────────────────────────────────────
  private readonly _values = signal<Record<string, unknown>>({});
  private readonly _fieldStates = signal<Record<string, FieldState>>({});
  private readonly _touched = signal<Record<string, boolean>>({});
  private readonly _dirty = signal<Record<string, boolean>>({});
  private readonly _isSubmitting = signal(false);
  private readonly _currentStep = signal(0);

  // ── Public read-only signals ──────────────────────────────────────────────
  readonly values = this._values.asReadonly();
  readonly fieldStates = this._fieldStates.asReadonly();
  readonly touched = this._touched.asReadonly();
  readonly dirty = this._dirty.asReadonly();
  readonly isSubmitting = this._isSubmitting.asReadonly();
  readonly currentStep = this._currentStep.asReadonly();

  // ── Computed derivations ──────────────────────────────────────────────────
  readonly visibleFieldIds = computed(() => {
    const states = this._fieldStates();
    return Object.entries(states)
      .filter(([, s]) => s.visible)
      .map(([id]) => id);
  });

  readonly hasErrors = computed(() => {
    const states = this._fieldStates();
    return Object.values(states).some(s => s.error !== null);
  });

  readonly isFormDirty = computed(() => {
    const dirty = this._dirty();
    return Object.values(dirty).some(Boolean);
  });

  // ── Initialization ────────────────────────────────────────────────────────
  initialize(fields: FormField[]): void {
    const values: Record<string, unknown> = {};
    const states: Record<string, FieldState> = {};
    const touched: Record<string, boolean> = {};
    const dirty: Record<string, boolean> = {};

    const initField = (field: FormField): void => {
      values[field.id] = field.defaultValue ?? null;
      touched[field.id] = false;
      dirty[field.id] = false;
      states[field.id] = {
        visible: field.hidden === true ? false : true,
        disabled: field.disabled === true ? true : false,
        required: field.validations?.required ?? false,
        loading: false,
        options: field.options ?? [],
        error: null
      };

      if (field.repeater?.fields) field.repeater.fields.forEach(initField);
      if (field.group?.fields) field.group.fields.forEach(initField);
    };

    fields.forEach(initField);

    this._values.set(values);
    this._fieldStates.set(states);
    this._touched.set(touched);
    this._dirty.set(dirty);
  }

  // ── Value operations ──────────────────────────────────────────────────────
  setValue(fieldId: string, value: unknown): void {
    this._values.update(prev => ({ ...prev, [fieldId]: value }));
    this._dirty.update(prev => ({ ...prev, [fieldId]: true }));
  }

  setValues(patch: Record<string, unknown>): void {
    this._values.update(prev => ({ ...prev, ...patch }));
  }

  resetField(fieldId: string): void {
    this._values.update(prev => ({ ...prev, [fieldId]: null }));
    this._dirty.update(prev => ({ ...prev, [fieldId]: false }));
    this._touched.update(prev => ({ ...prev, [fieldId]: false }));
    this.setFieldError(fieldId, null);
  }

  getValue(fieldId: string): unknown {
    return this._values()[fieldId];
  }

  // ── Touch tracking ────────────────────────────────────────────────────────
  setTouched(fieldId: string, value = true): void {
    this._touched.update(prev => ({ ...prev, [fieldId]: value }));
  }

  // ── Field state mutations ─────────────────────────────────────────────────
  setVisible(fieldId: string, visible: boolean): void {
    this._fieldStates.update(prev => ({
      ...prev,
      [fieldId]: { ...prev[fieldId], visible }
    }));
  }

  setDisabled(fieldId: string, disabled: boolean): void {
    this._fieldStates.update(prev => ({
      ...prev,
      [fieldId]: { ...prev[fieldId], disabled }
    }));
  }

  setRequired(fieldId: string, required: boolean): void {
    this._fieldStates.update(prev => ({
      ...prev,
      [fieldId]: { ...prev[fieldId], required }
    }));
  }

  setLoading(fieldId: string, loading: boolean): void {
    this._fieldStates.update(prev => ({
      ...prev,
      [fieldId]: { ...prev[fieldId], loading }
    }));
  }

  setOptions(fieldId: string, options: FieldOption[]): void {
    this._fieldStates.update(prev => ({
      ...prev,
      [fieldId]: { ...prev[fieldId], options }
    }));
  }

  setFieldError(fieldId: string, error: FieldError | null): void {
    this._fieldStates.update(prev => ({
      ...prev,
      [fieldId]: { ...prev[fieldId], error }
    }));
  }

  // ── Convenience getters ───────────────────────────────────────────────────
  getFieldState(fieldId: string): FieldState | undefined {
    return this._fieldStates()[fieldId];
  }

  getFieldError(fieldId: string): FieldError | null {
    return this._fieldStates()[fieldId]?.error ?? null;
  }

  getVisibleFields(): string[] {
    return this.visibleFieldIds();
  }

  // ── Submit / step state ───────────────────────────────────────────────────
  setSubmitting(value: boolean): void {
    this._isSubmitting.set(value);
  }

  setCurrentStep(step: number): void {
    this._currentStep.set(step);
  }

  // ── Bulk operations ───────────────────────────────────────────────────────
  markAllTouched(fieldIds: string[]): void {
    const patch: Record<string, boolean> = {};
    fieldIds.forEach(id => (patch[id] = true));
    this._touched.update(prev => ({ ...prev, ...patch }));
  }

  reset(): void {
    this._values.set({});
    this._fieldStates.set({});
    this._touched.set({});
    this._dirty.set({});
    this._isSubmitting.set(false);
    this._currentStep.set(0);
  }
}
