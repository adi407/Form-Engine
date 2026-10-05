import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, shareReplay } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';

import { FormField, FieldOption, OptionsSource } from './form-schema.models';
import { FormStateService } from './form-state.service';

@Injectable()
export class OptionsResolverService {
  private readonly http = inject(HttpClient);
  private readonly formState = inject(FormStateService);

  // Cache keyed by "fieldId::parentValue"
  private readonly cache = new Map<string, FieldOption[]>();
  private readonly inFlight = new Map<string, Observable<FieldOption[]>>();

  resolveOptions(field: FormField, parentValue?: unknown): Observable<FieldOption[]> {
    if (!field.optionsSource) {
      return of(field.options ?? []);
    }

    const source = field.optionsSource;

    switch (source.type) {
      case 'static':
        return of(field.options ?? []);
      case 'api':
        return this.fetchFromApi(field, source, parentValue);
      case 'dependent':
        return this.fetchFromApi(field, source, parentValue);
      default:
        return of([]);
    }
  }

  private fetchFromApi(
    field: FormField,
    source: OptionsSource,
    parentValue?: unknown
  ): Observable<FieldOption[]> {
    const cacheKey = `${field.id}::${parentValue ?? '__none__'}`;

    const cached = this.cache.get(cacheKey);
    if (cached) {
      return of(cached);
    }

    const existing = this.inFlight.get(cacheKey);
    if (existing) return existing;

    const url = this.interpolateUrl(source.url ?? '', parentValue);

    // Guard: if URL still contains unresolved {{placeholders}}, the parent
    // hasn't been selected yet — return empty rather than hitting the server
    // with a literal "{{actId}}" path segment.
    if (url.includes('{{')) {
      return of([]);
    }

    this.formState.setLoading(field.id, true);

    const request$ = this.http.get<unknown[]>(url).pipe(
      map(data => this.mapOptions(data, source.labelKey ?? 'label', source.valueKey ?? 'value')),
      tap(options => {
        this.cache.set(cacheKey, options);
        this.inFlight.delete(cacheKey);
        this.formState.setOptions(field.id, options);
        this.formState.setLoading(field.id, false);
      }),
      catchError(() => {
        this.inFlight.delete(cacheKey);
        this.formState.setLoading(field.id, false);
        return of([]);
      }),
      shareReplay(1)
    );

    this.inFlight.set(cacheKey, request$);
    return request$;
  }

  private interpolateUrl(url: string, parentValue?: unknown): string {
    if (!parentValue) return url;
    return url.replace(/\{\{[^}]+\}\}/g, String(parentValue));
  }

  private mapOptions(
    data: unknown[],
    labelKey: string,
    valueKey: string
  ): FieldOption[] {
    return data
      .filter(item => typeof item === 'object' && item !== null)
      .map(item => {
        const record = item as Record<string, unknown>;
        return {
          label: String(record[labelKey] ?? ''),
          value: record[valueKey] as string | number | boolean
        };
      });
  }

  invalidateCache(fieldId: string): void {
    for (const key of this.cache.keys()) {
      if (key.startsWith(`${fieldId}::`)) {
        this.cache.delete(key);
      }
    }
  }

  clearAll(): void {
    this.cache.clear();
    this.inFlight.clear();
  }
}
