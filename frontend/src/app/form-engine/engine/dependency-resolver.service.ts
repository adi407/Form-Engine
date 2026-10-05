import { Injectable, inject, effect, Injector } from '@angular/core';
import {
  FormField, DependsOnRule, DependencyOperator,
  DependencyEffect, DependencyLogic
} from './form-schema.models';
import { FormStateService } from './form-state.service';
import { SchemaParserService } from './schema-parser.service';

@Injectable()
export class DependencyResolverService {
  private readonly formState   = inject(FormStateService);
  private readonly schemaParser = inject(SchemaParserService);
  private readonly injector    = inject(Injector);

  private sortedFields: FormField[] = [];

  initialize(fields: FormField[]): void {
    this.sortedFields = this.schemaParser.topologicalSort(fields);
    this.setupReactiveEvaluation();
  }

  private setupReactiveEvaluation(): void {
    effect(() => {
      const values = this.formState.values();
      this.evaluateAll(values);
    }, { injector: this.injector, allowSignalWrites: true });
  }

  private evaluateAll(values: Record<string, unknown>): void {
    for (const field of this.sortedFields) {
      this.evaluateField(field, values);
    }
  }

  private evaluateField(field: FormField, values: Record<string, unknown>): void {
    // dependsOn rules — each applied individually
    for (const rule of field.dependsOn ?? []) {
      const satisfied = this.evaluateRule(rule, values[rule.field]);
      this.applyEffect(field.id, rule.effect, satisfied, rule.value);
    }

    // hidden shorthand: DependsOnRule[] — hide when group is satisfied
    if (Array.isArray(field.hidden)) {
      const hide = this.evaluateRuleGroup(field.hidden as DependsOnRule[], values);
      this.writeVisible(field.id, !hide);
    }

    // disabled shorthand: DependsOnRule[] — disable when group is satisfied
    if (Array.isArray(field.disabled)) {
      const disable = this.evaluateRuleGroup(field.disabled as DependsOnRule[], values);
      this.writeDisabled(field.id, disable);
    }

    // visibleWhenGroups — outer OR, inner AND.
    // No resetField: avoids cascading effect re-runs that freeze the UI.
    if (Array.isArray(field.visibleWhenGroups) && field.visibleWhenGroups.length > 0) {
      const visible = field.visibleWhenGroups.some(
        group => this.evaluateRuleGroup(group, values)
      );
      this.writeVisible(field.id, visible);
    }
  }

  // Idempotent helpers — only write the signal when the value actually changes.
  // Prevents a cascade of unnecessary _fieldStates / _visibilityMap mutations
  // that would otherwise re-trigger the effect and freeze the browser on preview load.
  private writeVisible(fieldId: string, visible: boolean): void {
    if (this.formState.getFieldState(fieldId)?.visible !== visible) {
      this.formState.setVisible(fieldId, visible);
    }
  }

  private writeDisabled(fieldId: string, disabled: boolean): void {
    if (this.formState.getFieldState(fieldId)?.disabled !== disabled) {
      this.formState.setDisabled(fieldId, disabled);
    }
  }

  // Evaluates an array of rules with the group's declared logic (AND default, OR optional)
  private evaluateRuleGroup(
    rules: DependsOnRule[],
    values: Record<string, unknown>
  ): boolean {
    if (rules.length === 0) return false;
    const logic: DependencyLogic = rules[0].logic ?? 'AND';
    const results = rules.map(r => this.evaluateRule(r, values[r.field]));
    return logic === 'OR' ? results.some(Boolean) : results.every(Boolean);
  }

  private evaluateRule(rule: DependsOnRule, parentValue: unknown): boolean {
    return this.testOperator(rule.operator, parentValue, rule.value);
  }

  /**
   * Normalize any scalar to string for loose comparison.
   * Null / undefined → '' so "is empty" checks remain exact.
   */
  private norm(v: unknown): string {
    if (v === null || v === undefined) return '';
    return String(v).trim();
  }

  /**
   * Parse a condition value that may be:
   *   - already an array  → use as-is
   *   - a comma-separated string "1,2,3" → split to ["1","2","3"]
   *   - anything else → wrap in array for membership tests
   */
  private toArray(v: unknown): string[] {
    if (Array.isArray(v)) return v.map(x => this.norm(x));
    if (typeof v === 'string') return v.split(',').map(s => s.trim()).filter(Boolean);
    return [this.norm(v)];
  }

  private testOperator(
    operator: DependencyOperator,
    actual: unknown,
    expected: unknown
  ): boolean {
    // Normalised string representations for loose-type comparisons.
    // This lets number values (from select fields) match string values
    // stored by the condition builder — e.g. 1 == "1".
    const a = this.norm(actual);
    const e = this.norm(expected);

    switch (operator) {
      case 'equals':
        return a === e;

      case 'not_equals':
        return a !== e;

      case 'contains':
        // string contains substring  OR  array contains element
        if (Array.isArray(actual)) return actual.map(x => this.norm(x)).includes(e);
        return a.toLowerCase().includes(e.toLowerCase());

      case 'greater_than':
        return Number(actual) > Number(expected);

      case 'less_than':
        return Number(actual) < Number(expected);

      case 'in':
        // expected may be "1,2,3" or an array — normalise to string array then compare
        return this.toArray(expected).includes(a);

      case 'not_in':
        return !this.toArray(expected).includes(a);

      case 'is_empty':
        return actual === null || actual === undefined || actual === '' ||
               (Array.isArray(actual) && actual.length === 0);

      case 'is_not_empty':
        return actual !== null && actual !== undefined && actual !== '' &&
               !(Array.isArray(actual) && actual.length === 0);

      default:
        return false;
    }
  }

  private applyEffect(
    fieldId: string,
    eff: DependencyEffect,
    satisfied: boolean,
    value?: unknown
  ): void {
    const state = this.formState.getFieldState(fieldId);
    if (!state) return;

    switch (eff) {
      case 'show':    this.writeVisible(fieldId, satisfied);  break;
      case 'hide':    this.writeVisible(fieldId, !satisfied); break;
      case 'enable':  this.writeDisabled(fieldId, !satisfied); break;
      case 'disable': this.writeDisabled(fieldId,  satisfied); break;
      case 'require':
        if (state.required !== satisfied) this.formState.setRequired(fieldId, satisfied);
        break;
      case 'readonly':
        if (state.readonly !== satisfied) this.formState.setReadonly(fieldId, satisfied);
        break;
      case 'set_value':
        if (satisfied) this.formState.setValue(fieldId, value);
        break;
    }
  }
}
