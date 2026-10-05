import { Injectable, signal, computed } from '@angular/core';
import { FormField, FieldState, FieldError, FieldOption } from './form-schema.models';

@Injectable()
export class FormStateService {

  // ── Core signals ─────────────────────────────────────────────────────────
  private readonly _values       = signal<Record<string, unknown>>({});
  private readonly _fieldStates  = signal<Record<string, FieldState>>({});
  // Separate signal so visibleFieldIds only recomputes on actual visibility changes,
  // not on setReadonly / setDisabled / setOptions mutations.
  private readonly _visibilityMap = signal<Record<string, boolean>>({});
  private readonly _touched      = signal<Record<string, boolean>>({});
  private readonly _dirty        = signal<Record<string, boolean>>({});
  private readonly _isSubmitting = signal(false);
  private readonly _currentStep  = signal(0);

  // ── Public read-only signals ──────────────────────────────────────────────
  readonly values       = this._values.asReadonly();
  readonly fieldStates  = this._fieldStates.asReadonly();
  readonly touched      = this._touched.asReadonly();
  readonly dirty        = this._dirty.asReadonly();
  readonly isSubmitting = this._isSubmitting.asReadonly();
  readonly currentStep  = this._currentStep.asReadonly();

  // ── Computed derivations ──────────────────────────────────────────────────
  // Reads only _visibilityMap → does NOT recompute when disabled/readonly/options change
  readonly visibleFieldIds = computed(() =>
    Object.entries(this._visibilityMap())
      .filter(([, v]) => v)
      .map(([id]) => id)
  );

  readonly hasErrors = computed(() =>
    Object.values(this._fieldStates()).some(s => s.error !== null)
  );

  readonly isFormDirty = computed(() =>
    Object.values(this._dirty()).some(Boolean)
  );

  // ── Initialization ────────────────────────────────────────────────────────
  initialize(fields: FormField[]): void {
    const values:      Record<string, unknown>  = {};
    const states:      Record<string, FieldState> = {};
    const visibility:  Record<string, boolean>   = {};
    const touched:     Record<string, boolean>   = {};
    const dirty:       Record<string, boolean>   = {};

    const initField = (field: FormField): void => {
      values[field.id]     = field.defaultValue ?? null;
      touched[field.id]    = false;
      dirty[field.id]      = false;
      const visible        = field.hidden !== true;
      visibility[field.id] = visible;
      states[field.id] = {
        visible,
        disabled: field.disabled === true,
        readonly: field.readonly === true,
        required: field.validations?.required ?? false,
        loading:  false,
        options:  field.options ?? [],
        error:    null
      };
      if (field.repeater?.fields) field.repeater.fields.forEach(initField);
      if (field.group?.fields)    field.group.fields.forEach(initField);
    };

    fields.forEach(initField);

    this._values.set(values);
    this._fieldStates.set(states);
    this._visibilityMap.set(visibility);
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
    this.patchState(fieldId, { error: null });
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
    // Update both maps so all consumers stay in sync
    this._visibilityMap.update(prev => ({ ...prev, [fieldId]: visible }));
    this.patchState(fieldId, { visible });
  }

  setDisabled(fieldId: string, disabled: boolean): void {
    this.patchState(fieldId, { disabled });
  }

  setReadonly(fieldId: string, readonly: boolean): void {
    this.patchState(fieldId, { readonly });
  }

  setRequired(fieldId: string, required: boolean): void {
    this.patchState(fieldId, { required });
  }

  setLoading(fieldId: string, loading: boolean): void {
    this.patchState(fieldId, { loading });
  }

  setOptions(fieldId: string, options: FieldOption[]): void {
    this.patchState(fieldId, { options });
  }

  setFieldError(fieldId: string, error: FieldError | null): void {
    this.patchState(fieldId, { error });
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
    this._visibilityMap.set({});
    this._touched.set({});
    this._dirty.set({});
    this._isSubmitting.set(false);
    this._currentStep.set(0);
  }

  // ── Private helpers ───────────────────────────────────────────────────────
  private patchState(fieldId: string, patch: Partial<FieldState>): void {
    this._fieldStates.update(prev => ({
      ...prev,
      [fieldId]: { ...prev[fieldId], ...patch }
    }));
  }
}
