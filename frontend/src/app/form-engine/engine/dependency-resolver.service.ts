import { Injectable, inject, effect, Injector } from '@angular/core';
import {
  FormField, DependsOnRule, DependencyOperator,
  DependencyEffect, DependencyLogic
} from './form-schema.models';
import { FormStateService } from './form-state.service';
import { SchemaParserService } from './schema-parser.service';

@Injectable()
export class DependencyResolverService {
  private readonly formState = inject(FormStateService);
  private readonly schemaParser = inject(SchemaParserService);
  private readonly injector = inject(Injector);

  private sortedFields: FormField[] = [];
  private allFields: FormField[] = [];

  initialize(fields: FormField[]): void {
    this.allFields = this.schemaParser.flattenFields(fields);
    this.sortedFields = this.schemaParser.topologicalSort(fields);
    this.setupReactiveEvaluation();
  }

  private setupReactiveEvaluation(): void {
    effect(() => {
      // Reading values signal makes this reactive to ANY value change
      const values = this.formState.values();
      this.evaluateAll(values);
    }, { injector: this.injector });
  }

  private evaluateAll(values: Record<string, unknown>): void {
    for (const field of this.sortedFields) {
      this.evaluateField(field, values);
    }
  }

  private evaluateField(field: FormField, values: Record<string, unknown>): void {
    const rules = field.dependsOn ?? [];

    for (const rule of rules) {
      const parentValue = values[rule.field];
      const satisfied = this.evaluateRule(rule, parentValue);
      this.applyEffect(field.id, rule.effect, satisfied, rule.value);
    }

    // Handle hidden shorthand (boolean | DependsOnRule[])
    if (Array.isArray(field.hidden)) {
      const allSatisfied = this.evaluateRuleGroup(
        field.hidden as DependsOnRule[], values);
      this.formState.setVisible(field.id, !allSatisfied);
    }

    // Handle disabled shorthand (boolean | DependsOnRule[])
    if (Array.isArray(field.disabled)) {
      const allSatisfied = this.evaluateRuleGroup(
        field.disabled as DependsOnRule[], values);
      this.formState.setDisabled(field.id, allSatisfied);
    }
  }

  private evaluateRuleGroup(
    rules: DependsOnRule[],
    values: Record<string, unknown>
  ): boolean {
    if (rules.length === 0) return false;

    const logic: DependencyLogic = rules[0].logic ?? 'AND';
    const results = rules.map(r => this.evaluateRule(r, values[r.field]));

    return logic === 'OR'
      ? results.some(Boolean)
      : results.every(Boolean);
  }

  private evaluateRule(rule: DependsOnRule, parentValue: unknown): boolean {
    return this.testOperator(rule.operator, parentValue, rule.value);
  }

  private testOperator(
    operator: DependencyOperator,
    actual: unknown,
    expected: unknown
  ): boolean {
    switch (operator) {
      case 'equals':
        return actual === expected;
      case 'not_equals':
        return actual !== expected;
      case 'contains':
        if (typeof actual === 'string' && typeof expected === 'string') {
          return actual.includes(expected);
        }
        if (Array.isArray(actual)) {
          return actual.includes(expected);
        }
        return false;
      case 'greater_than':
        return Number(actual) > Number(expected);
      case 'less_than':
        return Number(actual) < Number(expected);
      case 'in':
        return Array.isArray(expected) && expected.includes(actual);
      case 'not_in':
        return Array.isArray(expected) && !expected.includes(actual);
      case 'is_empty':
        return actual === null || actual === undefined || actual === '';
      case 'is_not_empty':
        return actual !== null && actual !== undefined && actual !== '';
      default:
        return false;
    }
  }

  private applyEffect(
    fieldId: string,
    effect: DependencyEffect,
    satisfied: boolean,
    value?: unknown
  ): void {
    const currentState = this.formState.getFieldState(fieldId);
    if (!currentState) return;

    switch (effect) {
      case 'show':
        if (currentState.visible !== satisfied) {
          this.formState.setVisible(fieldId, satisfied);
          if (!satisfied) this.formState.resetField(fieldId);
        }
        break;
      case 'hide':
        if (currentState.visible === satisfied) {
          this.formState.setVisible(fieldId, !satisfied);
          if (satisfied) this.formState.resetField(fieldId);
        }
        break;
      case 'enable':
        this.formState.setDisabled(fieldId, !satisfied);
        break;
      case 'disable':
        this.formState.setDisabled(fieldId, satisfied);
        break;
      case 'require':
        this.formState.setRequired(fieldId, satisfied);
        break;
      case 'set_value':
        if (satisfied) {
          this.formState.setValue(fieldId, value);
        }
        break;
    }
  }
}
