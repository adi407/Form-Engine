import {
  Component, ChangeDetectionStrategy, signal, OnInit, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  FormBuilder, FormGroup, Validators, ReactiveFormsModule
} from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';

const UNLOCK_KEY = 'fe_xdemo_unlocked';
const DEMO_PIN = '02121974';

@Component({
  selector: 'app-x-demo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule
  ],
  template: `
    <div class="demo-wrapper">
      <mat-card class="demo-card">
        @if (!unlocked()) {
          <mat-card-header>
            <mat-card-title>Restricted</mat-card-title>
            <mat-card-subtitle>Enter PIN to view demo credentials</mat-card-subtitle>
          </mat-card-header>

          <mat-card-content>
            <form [formGroup]="pinForm" (ngSubmit)="submitPin()" class="pin-form">
              <mat-form-field appearance="outline">
                <mat-label>PIN</mat-label>
                <input matInput [type]="showPin() ? 'text' : 'password'"
                       formControlName="pin" inputmode="numeric" autocomplete="off">
                <button mat-icon-button matSuffix type="button"
                        (click)="showPin.set(!showPin())">
                  <mat-icon>{{ showPin() ? 'visibility_off' : 'visibility' }}</mat-icon>
                </button>
              </mat-form-field>

              @if (pinError()) {
                <div class="error-banner">{{ pinError() }}</div>
              }

              <button mat-raised-button color="primary" type="submit" class="submit-btn">
                Unlock
              </button>
            </form>
          </mat-card-content>
        } @else {
          <mat-card-header>
            <mat-card-title>Demo access</mat-card-title>
            <mat-card-subtitle>Internal reference — not for production login screen</mat-card-subtitle>
          </mat-card-header>

          <mat-card-content>
            <dl class="creds">
              <div class="cred-row">
                <dt>Email</dt>
                <dd><code>admin&#64;formengine.local</code></dd>
              </div>
              <div class="cred-row">
                <dt>Password</dt>
                <dd><code>Admin&#64;1234</code></dd>
              </div>
            </dl>
          </mat-card-content>

          <mat-card-actions>
            <a mat-raised-button color="primary" routerLink="/login">Go to login</a>
            <button mat-button type="button" (click)="lock()">Lock</button>
          </mat-card-actions>
        }
      </mat-card>
    </div>
  `,
  styles: [`
    .demo-wrapper {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: var(--ios-bg);
      padding: 20px;
    }

    .demo-card {
      width: 100%;
      max-width: 420px;
      padding: 24px !important;
      border-radius: var(--ios-radius) !important;
      border: 0.5px solid var(--ios-separator) !important;
      box-shadow: var(--ios-shadow) !important;
    }

    mat-card-subtitle {
      color: var(--ios-tertiary) !important;
    }

    .pin-form {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 16px;
    }

    .submit-btn {
      height: 48px;
      border-radius: var(--ios-radius-pill) !important;
      background: var(--ios-blue) !important;
    }

    .error-banner {
      padding: 10px 14px;
      background: rgba(255, 59, 48, 0.1);
      border: 1px solid rgba(255, 59, 48, 0.3);
      border-radius: var(--ios-radius-sm);
      color: var(--ios-red);
      font-size: 0.875rem;
    }

    .creds {
      margin: 16px 0 0;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .cred-row {
      display: grid;
      grid-template-columns: 88px 1fr;
      gap: 12px;
      align-items: baseline;
    }

    dt {
      font-size: 0.8125rem;
      font-weight: 600;
      color: var(--ios-secondary);
    }

    dd {
      margin: 0;
    }

    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.875rem;
      padding: 6px 10px;
      border-radius: var(--ios-radius-sm);
      background: var(--ios-fill);
      color: var(--ios-label);
      word-break: break-all;
    }

    mat-card-actions {
      padding: 0 16px 16px !important;
      display: flex;
      gap: 8px;
    }

    a[mat-raised-button] {
      border-radius: var(--ios-radius-pill) !important;
    }
  `]
})
export class XDemoComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  readonly unlocked = signal(false);
  readonly showPin = signal(false);
  readonly pinError = signal<string | null>(null);

  pinForm!: FormGroup;

  ngOnInit(): void {
    this.unlocked.set(sessionStorage.getItem(UNLOCK_KEY) === '1');
    this.pinForm = this.fb.group({
      pin: ['', Validators.required]
    });
  }

  submitPin(): void {
    if (this.pinForm.invalid) {
      this.pinForm.markAllAsTouched();
      return;
    }

    const pin = this.pinForm.value.pin as string;
    if (pin === DEMO_PIN) {
      sessionStorage.setItem(UNLOCK_KEY, '1');
      this.pinError.set(null);
      this.unlocked.set(true);
      return;
    }

    this.pinError.set('Incorrect PIN. Try again.');
    this.pinForm.patchValue({ pin: '' });
  }

  lock(): void {
    sessionStorage.removeItem(UNLOCK_KEY);
    this.unlocked.set(false);
    this.pinForm.reset();
    this.pinError.set(null);
  }
}
