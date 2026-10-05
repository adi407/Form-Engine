import {
  Directive, Input, OnInit, OnDestroy, inject,
  computed, effect, Injector, ChangeDetectorRef
} from '@angular/core';
import { FormGroup, AbstractControl } from '@angular/forms';
import { Subject } from 'rxjs';

import { FormField, FieldState } from '../engine/form-schema.models';
import { FormStateService } from '../engine/form-state.service';

@Directive()
export abstract class BaseFieldComponent implements OnInit, OnDestroy {
  @Input({ required: true }) field!: FormField;
  @Input({ required: true }) formGroup!: FormGroup;

  protected readonly formState = inject(FormStateService);
  protected readonly destroy$  = new Subject<void>();
  protected readonly cdr       = inject(ChangeDetectorRef);
  private   readonly injector  = inject(Injector);

  get control(): AbstractControl {
    return this.formGroup.get(this.field.id)!;
  }

  get fieldState(): FieldState | undefined {
    return this.formState.getFieldState(this.field.id);
  }

  get isVisible():  boolean { return this.fieldState?.visible  ?? true;  }
  get isDisabled(): boolean { return this.fieldState?.disabled ?? false; }
  get isReadonly(): boolean { return this.fieldState?.readonly ?? false; }
  get isRequired(): boolean {
    return this.fieldState?.required ?? (this.field.validations?.required ?? false);
  }
  get isLoading():     boolean       { return this.fieldState?.loading        ?? false; }
  get errorMessage():  string | null { return this.fieldState?.error?.message ?? null;  }
  get isTouched():     boolean       { return this.formState.touched()[this.field.id]   ?? false; }

  ngOnInit(): void {
    // Per-field computed — only re-fires when THIS field's state slice changes,
    // not when any other field changes (avoids O(N) effect cascade).
    const fieldState$ = computed(() => this.formState.fieldStates()[this.field.id]);

    effect(() => {
      const state = fieldState$();
      this.cdr.markForCheck();

      // Sync FormControl disabled state the Angular-recommended way
      // (avoids "disabled attribute with reactive form directive" warning).
      if (state && this.control) {
        state.disabled || state.readonly
          ? this.control.disable({ emitEvent: false })
          : this.control.enable({ emitEvent: false });
      }
    }, { injector: this.injector });

    this.onInit();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  protected onInit(): void {}

  protected onValueChange(value: unknown): void {
    this.formState.setValue(this.field.id, value);
    this.formState.setTouched(this.field.id, true);
  }
}
