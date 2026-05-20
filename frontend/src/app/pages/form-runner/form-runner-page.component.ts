import {
  Component, OnInit, ChangeDetectionStrategy, signal, inject, Input
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';

import { FormRendererComponent } from '../../form-engine/layout/form-renderer.component';
import { FormsApiService, FormDetail } from '../../core/api/forms-api.service';
import { FormSchema } from '../../form-engine/engine/form-schema.models';
import { ToastService } from '../../shared/toast.service';

@Component({
  selector: 'app-form-runner-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterModule,
    MatProgressSpinnerModule, MatButtonModule, MatIconModule, MatCardModule,
    FormRendererComponent
  ],
  template: `
    <div class="runner-page">
      @if (loading()) {
        <div class="center-spinner">
          <mat-spinner diameter="48" />
          <p>Loading form…</p>
        </div>
      } @else if (error()) {
        <div class="error-state">
          <mat-icon>error_outline</mat-icon>
          <h2>Form Not Found</h2>
          <p>{{ error() }}</p>
          <button mat-raised-button routerLink="/">Go Home</button>
        </div>
      } @else if (submitted()) {
        <mat-card class="success-card">
          <mat-icon class="success-icon">check_circle</mat-icon>
          <h2>{{ successMessage() }}</h2>
          <p>Thank you for your submission!</p>
          <button mat-raised-button color="primary" (click)="resetForm()">
            Submit Another Response
          </button>
        </mat-card>
      } @else if (formDetail()) {
        <div class="runner-container">
          <div class="form-header">
            <h1>{{ formDetail()!.name }}</h1>
            @if (formDetail()!.description) {
              <p class="form-description">{{ formDetail()!.description }}</p>
            }
          </div>

          <mat-card class="form-card">
            <mat-card-content>
              <app-form-renderer
                [formSchema]="schema()"
                (formSubmitted)="onSubmitted($event)"
                (formError)="onError($event)"
              />
            </mat-card-content>
          </mat-card>
        </div>
      }
    </div>
  `,
  styles: [`
    .runner-page {
      min-height: 100vh;
      background: #f5f5f5;
      display: flex;
      justify-content: center;
      padding: 32px 16px;
    }

    .center-spinner {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      padding-top: 100px;
      color: #757575;
    }

    .error-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      padding-top: 100px;
      color: #757575;
    }
    .error-state mat-icon { font-size: 64px; width: 64px; height: 64px; color: #f44336; }

    .runner-container {
      width: 100%;
      max-width: 800px;
    }

    .form-header { margin-bottom: 24px; }
    .form-header h1 { margin: 0; color: #212121; }
    .form-description { color: #757575; margin: 8px 0 0; }

    .form-card { border-radius: 12px; }

    .success-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      padding: 48px;
      text-align: center;
      max-width: 480px;
      margin: 64px auto;
      border-radius: 12px;
    }
    .success-icon {
      font-size: 72px;
      width: 72px;
      height: 72px;
      color: #4caf50;
    }
  `]
})
export class FormRunnerPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(FormsApiService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly formDetail = signal<FormDetail | null>(null);
  readonly submitted = signal(false);
  readonly successMessage = signal('Form submitted successfully!');

  schema(): FormSchema | null {
    const detail = this.formDetail();
    if (!detail) return null;
    return detail.schema as unknown as FormSchema;
  }

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug');
    if (!slug) {
      this.error.set('No form slug provided');
      this.loading.set(false);
      return;
    }

    this.api.getFormBySlug(slug).subscribe({
      next: (form) => {
        this.formDetail.set(form);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.error ?? 'Form not found or not published');
        this.loading.set(false);
      }
    });
  }

  onSubmitted(values: Record<string, unknown>): void {
    const msg = this.schema()?.submitConfig?.successMessage ?? 'Form submitted successfully!';
    this.successMessage.set(msg);
    this.submitted.set(true);
  }

  onError(err: unknown): void {
    this.toast.error('Submission failed. Please try again.');
  }

  resetForm(): void {
    this.submitted.set(false);
  }
}
