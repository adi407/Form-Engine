import { Injectable } from '@angular/core';
import {
  FormSchema, FormField, DependsOnRule
} from './form-schema.models';

export interface DependencyNode {
  fieldId: string;
  dependsOn: string[];
}

@Injectable({ providedIn: 'root' })
export class SchemaParserService {

  parse(rawSchema: Record<string, unknown>): FormSchema {
    const schema = rawSchema as unknown as FormSchema;

    if (!schema.fields || !Array.isArray(schema.fields)) {
      throw new Error('Schema must contain a "fields" array');
    }

    const fields = this.flattenFields(schema.fields);
    this.validateNoDuplicateIds(fields);
    this.detectCircularDependencies(fields);

    return {
      ...schema,
      fields: schema.fields
    };
  }

  buildDependencyGraph(fields: FormField[]): Map<string, DependencyNode> {
    const graph = new Map<string, DependencyNode>();
    const allFields = this.flattenFields(fields);

    for (const field of allFields) {
      const deps = this.extractDependencies(field);
      graph.set(field.id, { fieldId: field.id, dependsOn: deps });
    }

    return graph;
  }

  topologicalSort(fields: FormField[]): FormField[] {
    const graph = this.buildDependencyGraph(fields);
    const allFields = this.flattenFields(fields);
    const fieldMap = new Map<string, FormField>(allFields.map(f => [f.id, f]));

    const visited = new Set<string>();
    const sorted: FormField[] = [];

    const visit = (fieldId: string): void => {
      if (visited.has(fieldId)) return;
      visited.add(fieldId);

      const node = graph.get(fieldId);
      if (node) {
        for (const dep of node.dependsOn) {
          visit(dep);
        }
      }

      const field = fieldMap.get(fieldId);
      if (field) sorted.push(field);
    };

    for (const field of allFields) {
      visit(field.id);
    }

    return sorted;
  }

  flattenFields(fields: FormField[]): FormField[] {
    const result: FormField[] = [];

    const traverse = (fs: FormField[]): void => {
      for (const f of fs) {
        result.push(f);
        if (f.repeater?.fields) traverse(f.repeater.fields);
        if (f.group?.fields) traverse(f.group.fields);
      }
    };

    traverse(fields);
    return result;
  }

  private extractDependencies(field: FormField): string[] {
    const rules: DependsOnRule[] = [];

    if (Array.isArray(field.dependsOn)) rules.push(...field.dependsOn);
    if (Array.isArray(field.hidden)) rules.push(...(field.hidden as DependsOnRule[]));
    if (Array.isArray(field.disabled)) rules.push(...(field.disabled as DependsOnRule[]));
    if (Array.isArray(field.visibleWhenGroups)) {
      field.visibleWhenGroups.forEach(group => rules.push(...group));
    }

    return [...new Set(rules.map(r => r.field))];
  }

  private validateNoDuplicateIds(fields: FormField[]): void {
    const seen = new Set<string>();
    for (const field of fields) {
      if (seen.has(field.id)) {
        throw new Error(`Duplicate field id: "${field.id}"`);
      }
      seen.add(field.id);
    }
  }

  private detectCircularDependencies(fields: FormField[]): void {
    const graph = this.buildDependencyGraph(fields);
    const WHITE = 0, GRAY = 1, BLACK = 2;
    const color = new Map<string, number>();

    for (const id of graph.keys()) color.set(id, WHITE);

    const dfs = (id: string, path: string[]): void => {
      color.set(id, GRAY);
      const node = graph.get(id);

      if (node) {
        for (const dep of node.dependsOn) {
          if (color.get(dep) === GRAY) {
            throw new Error(
              `Circular dependency detected: ${[...path, dep].join(' → ')}`
            );
          }
          if (color.get(dep) === WHITE) {
            dfs(dep, [...path, dep]);
          }
        }
      }

      color.set(id, BLACK);
    };

    for (const id of graph.keys()) {
      if (color.get(id) === WHITE) dfs(id, [id]);
    }
  }
}
