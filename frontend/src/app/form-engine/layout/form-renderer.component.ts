import {
  Component, Input, Output, EventEmitter, OnInit, OnDestroy, OnChanges, SimpleChanges,
  ChangeDetectionStrategy, inject, signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { HttpClient } from '@angular/common/http';

import { FormSchema, FormField } from '../engine/form-schema.models';
import { FormStateService } from '../engine/form-state.service';
import { DependencyResolverService } from '../engine/dependency-resolver.service';
import { ValidationService } from '../engine/validation.service';
import { OptionsResolverService } from '../engine/options-resolver.service';
import { SchemaParserService } from '../engine/schema-parser.service';
import { buildSyncValidators, buildAsyncValidator } from '../validators/field-validators';
import { GridLayoutComponent } from './grid-layout.component';
import { WizardLayoutComponent } from './wizard-layout.component';
import { TabsLayoutComponent } from './tabs-layout.component';
import { AccordionLayoutComponent } from './accordion-layout.component';
import { ToastService } from '../../shared/toast.service';

@Component({
  selector: 'app-form-renderer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatButtonModule, MatProgressSpinnerModule, MatIconModule,
    GridLayoutComponent, WizardLayoutComponent,
    TabsLayoutComponent, AccordionLayoutComponent
  ],
  providers: [
    FormStateService,
    DependencyResolverService,
    ValidationService,
    OptionsResolverService
  ],
  template: `
    @if (loading()) {
      <div class="loading-center">
        <mat-spinner diameter="48" />
      </div>
    } @else if (schema()) {
      <form [formGroup]="formGroup" (ngSubmit)="submit()" novalidate>
        @switch (schema()!.layout) {
          @case ('wizard') {
            <app-wizard-layout
              [schema]="schema()!"
              [formGroup]="formGroup"
              [submitLabel]="schema()!.submitConfig?.label ?? 'Submit'"
              (stepChanged)="stepChanged.emit($event)"
            />
          }
          @case ('tabs') {
            <app-tabs-layout [schema]="schema()!" [formGroup]="formGroup" />
          }
          @case ('accordion') {
            <app-accordion-layout [schema]="schema()!" [formGroup]="formGroup" />
          }
          @default {
            <app-grid-layout [fields]="schema()!.fields" [formGroup]="formGroup" />
            <div class="submit-row">
              <button mat-raised-button color="primary" type="submit"
                      [disabled]="formState.isSubmitting()">
                @if (formState.isSubmitting()) {
                  <mat-spinner diameter="20" />
                } @else {
                  {{ schema()!.submitConfig?.label ?? 'Submit' }}
                }
              </button>
            </div>
          }
        }
      </form>
    }
  `,
  styles: [`
    .loading-center {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 48px;
    }
    .submit-row {
      display: flex;
      justify-content: flex-end;
      padding: 24px 0;
      gap: 8px;
    }
  `]
})
export class FormRendererComponent implements OnInit, OnChanges, OnDestroy {
  @Input() formSchema: FormSchema | null = null;
  @Output() formSubmitted = new EventEmitter<Record<string, unknown>>();
  @Output() formError = new EventEmitter<unknown>();
  @Output() stepChanged = new EventEmitter<number>();

  readonly formState = inject(FormStateService);
  private readonly depResolver = inject(DependencyResolverService);
  private readonly validationService = inject(ValidationService);
  private readonly schemaParser = inject(SchemaParserService);
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly schema = signal<FormSchema | null>(null);
  readonly loading = signal(false);
  formGroup!: FormGroup;

  ngOnInit(): void {
    if (this.formSchema) {
      this.initializeEngine(this.formSchema);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['formSchema'] && !changes['formSchema'].firstChange && this.formSchema) {
      this.initializeEngine(this.formSchema);
    }
  }

  ngOnDestroy(): void {
    this.formState.reset();
  }

  private initializeEngine(schema: FormSchema): void {
    this.loading.set(true);

    try {
      const parsed = this.schemaParser.parse(schema as unknown as Record<string, unknown>);
      const allFields = this.schemaParser.flattenFields(parsed.fields);

      this.formGroup = this.buildFormGroup(allFields);
      this.formState.initialize(allFields);
      this.depResolver.initialize(parsed.fields);
      this.validationService.initialize(allFields, this.formGroup);

      allFields.forEach(field => {
        const control = this.formGroup.get(field.id);
        if (control) {
          this.validationService.applyValidatorsToControl(field, control);
        }
      });

      this.schema.set(parsed);
    } catch (err) {
      this.toast.error('Failed to load form schema');
      this.formError.emit(err);
    } finally {
      this.loading.set(false);
    }
  }

  private buildFormGroup(fields: FormField[]): FormGroup {
    // divider and instruction are display-only — they need no FormControl
    const NO_CONTROL_TYPES = new Set(['divider', 'instruction']);
    const controls: Record<string, FormControl> = {};
    fields
      .filter(f => !NO_CONTROL_TYPES.has(f.type))
      .forEach(f => { controls[f.id] = new FormControl(f.defaultValue ?? null); });
    return this.fb.group(controls);
  }

  submit(): void {
    const visibleIds = this.formState.getVisibleFields();
    this.formState.markAllTouched(visibleIds);

    if (!this.validationService.validateAll()) {
      this.toast.error('Please fix validation errors before submitting');
      return;
    }

    this.formState.setSubmitting(true);

    const values = this.formState.values() as Record<string, unknown>;
    const endpoint = this.schema()?.submitConfig?.apiEndpoint;

    if (!endpoint) {
      this.formSubmitted.emit(values);
      this.formState.setSubmitting(false);
      return;
    }

    this.http.post(endpoint, { data: values }).subscribe({
      next: () => {
        this.formState.setSubmitting(false);
        const msg = this.schema()?.submitConfig?.successMessage ?? 'Form submitted successfully!';
        this.toast.success(msg);
        this.formSubmitted.emit(values);
      },
      error: (err) => {
        this.formState.setSubmitting(false);
        this.toast.error('Submission failed. Please try again.');
        this.formError.emit(err);
      }
    });
  }
}
