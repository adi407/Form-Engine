import {
  Component, OnInit, ChangeDetectionStrategy, signal, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';

import { FormBuilderComponent } from '../../form-engine/builder/form-builder.component';
import { FormsApiService, FormDetail, FormSummary } from '../../core/api/forms-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../shared/toast.service';
import { FormSchema } from '../../form-engine/engine/form-schema.models';

@Component({
  selector: 'app-builder-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterModule,
    MatIconModule, MatMenuModule,
    MatProgressSpinnerModule, MatTooltipModule,
    FormBuilderComponent
  ],
  template: `
    <div class="app-shell">

      <!-- ── Dark Sidebar ──────────────────────────────────── -->
      <nav class="sidebar">
        <div class="sidebar-brand">
          <div class="brand-logo">
            <mat-icon>bolt</mat-icon>
          </div>
          <span class="brand-name">FormEngine</span>
        </div>

        <div class="sidebar-nav">
          <button
            class="nav-item"
            [class.active]="showList() && !editingFormId()"
            (click)="goList()"
          >
            <mat-icon>grid_view</mat-icon>
            <span>My Forms</span>
          </button>

          <button
            class="nav-item"
            [class.active]="!showList() && !editingFormId()"
            (click)="newForm()"
          >
            <mat-icon>add_circle_outline</mat-icon>
            <span>New Form</span>
          </button>

          @if (editingFormId()) {
            <div class="nav-divider"></div>
            <div class="nav-item editing-badge">
              <mat-icon>edit</mat-icon>
              <span>Editing</span>
            </div>
          }
        </div>

        <div class="sidebar-footer">
          <button class="nav-item user-item" [matMenuTriggerFor]="userMenu">
            <div class="avatar">{{ userInitial() }}</div>
            <div class="user-details">
              <span class="user-name">{{ emailUsername() }}</span>
              <span class="user-role">{{ auth.profile()?.role }}</span>
            </div>
            <mat-icon class="chevron">expand_less</mat-icon>
          </button>
          <mat-menu #userMenu="matMenu" yPosition="above">
            <div class="menu-email">{{ auth.profile()?.email }}</div>
            <button mat-menu-item [routerLink]="['/responses']">
              <mat-icon>list_alt</mat-icon> All Responses
            </button>
            <button mat-menu-item (click)="auth.logout()">
              <mat-icon>logout</mat-icon> Sign Out
            </button>
          </mat-menu>
        </div>
      </nav>

      <!-- ── Main Content ──────────────────────────────────── -->
      <main class="main-content">

        @if (loading()) {
          <div class="loading-center">
            <div class="spinner-wrap">
              <mat-spinner diameter="36" />
            </div>
          </div>

        } @else if (editingFormId()) {
          <!-- Edit existing form -->
          <app-form-builder
            [initialSchema]="editingSchema()"
            (saveSchema)="onUpdateSchema($event)"
          />

        } @else if (!showList()) {
          <!-- Create new form -->
          <app-form-builder (saveSchema)="onSaveSchema($event)" />

        } @else {
          <!-- Forms list -->
          <div class="list-page">
            <div class="list-header">
              <div class="list-title-group">
                <h1>My Forms</h1>
                <span class="form-count">{{ forms().length }} form{{ forms().length !== 1 ? 's' : '' }}</span>
              </div>
              <button class="create-btn" (click)="newForm()">
                <mat-icon>add</mat-icon>
                New Form
              </button>
            </div>

            @if (forms().length === 0) {
              <div class="empty-forms">
                <div class="empty-forms-icon">
                  <mat-icon>dynamic_form</mat-icon>
                </div>
                <h3>No forms yet</h3>
                <p>Create your first form to get started</p>
                <button class="create-btn" (click)="newForm()">
                  <mat-icon>add</mat-icon> Create Form
                </button>
              </div>
            }

            <div class="forms-grid">
              @for (form of forms(); track form.id) {
                <div class="form-card" (click)="editForm(form.id)">
                  <div class="form-card-top">
                    <div class="form-status-dot" [attr.data-status]="form.status.toLowerCase()"></div>
                    <span class="form-status-label">{{ form.status }}</span>
                    <span class="form-slug">{{ form.slug }}</span>
                  </div>
                  <h3 class="form-card-name">{{ form.name }}</h3>
                  <p class="form-card-desc">{{ form.description ?? 'No description' }}</p>
                  <div class="form-card-meta">
                    <span class="meta-date">
                      <mat-icon>schedule</mat-icon>
                      {{ form.updatedAt | date:'MMM d, y' }}
                    </span>
                  </div>
                  <div class="form-card-actions" (click)="$event.stopPropagation()">
                    <button class="action-btn" (click)="editForm(form.id)" matTooltip="Edit form">
                      <mat-icon>edit</mat-icon>
                    </button>
                    <button class="action-btn" [routerLink]="['/responses', form.id]" matTooltip="View responses">
                      <mat-icon>list_alt</mat-icon>
                    </button>
                    @if (form.status === 'DRAFT') {
                      <button class="action-btn primary" (click)="publishForm(form.id)" matTooltip="Publish">
                        <mat-icon>publish</mat-icon>
                      </button>
                    }
                    <button class="action-btn danger" (click)="deleteForm(form.id)" matTooltip="Delete">
                      <mat-icon>delete</mat-icon>
                    </button>
                  </div>
                </div>
              }
            </div>
          </div>
        }

      </main>
    </div>
  `,
  styles: [`
    /* ── Shell ────────────────────────────────────────────── */
    :host {
      display: block;
      height: 100vh;
      overflow: hidden;
    }

    .app-shell {
      display: flex;
      height: 100%;
      background: #f1f5f9;
    }

    /* ── Sidebar ──────────────────────────────────────────── */
    .sidebar {
      width: 220px;
      min-width: 220px;
      background: #0f172a;
      display: flex;
      flex-direction: column;
      height: 100%;
      flex-shrink: 0;
    }

    .sidebar-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 20px 16px 16px;
      border-bottom: 1px solid #1e293b;
      flex-shrink: 0;
    }
    .brand-logo {
      width: 32px;
      height: 32px;
      background: linear-gradient(135deg, #3b82f6, #1d4ed8);
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .brand-logo mat-icon { font-size: 18px; width: 18px; height: 18px; color: #fff; }
    .brand-name {
      font-size: 0.95rem;
      font-weight: 700;
      color: #f1f5f9;
      letter-spacing: -0.3px;
    }

    .sidebar-nav {
      flex: 1;
      padding: 12px 8px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      overflow-y: auto;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 12px;
      background: none;
      border: none;
      border-radius: 8px;
      color: #64748b;
      font-size: 0.85rem;
      font-weight: 500;
      cursor: pointer;
      text-align: left;
      width: 100%;
      transition: all 0.15s;
    }
    .nav-item mat-icon { font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
    .nav-item:hover { background: #1e293b; color: #94a3b8; }
    .nav-item.active { background: #1e3a5f; color: #60a5fa; }
    .nav-item.active mat-icon { color: #3b82f6; }

    .nav-divider {
      height: 1px;
      background: #1e293b;
      margin: 8px 4px;
    }

    .editing-badge {
      color: #34d399;
      cursor: default;
      font-size: 0.78rem;
    }
    .editing-badge mat-icon { color: #34d399; }
    .editing-badge:hover { background: none; color: #34d399; }

    .sidebar-footer {
      padding: 8px;
      border-top: 1px solid #1e293b;
      flex-shrink: 0;
    }

    .user-item {
      gap: 8px;
      padding: 8px 10px;
    }

    .avatar {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: linear-gradient(135deg, #3b82f6, #8b5cf6);
      color: #fff;
      font-size: 0.7rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      text-transform: uppercase;
    }

    .user-details {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .user-name {
      font-size: 0.78rem;
      font-weight: 600;
      color: #94a3b8;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .user-role {
      font-size: 0.65rem;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }

    .chevron { font-size: 16px; width: 16px; height: 16px; color: #475569; }

    .menu-email {
      padding: 8px 16px 4px;
      font-size: 0.78rem;
      color: #757575;
    }

    /* ── Main Content ─────────────────────────────────────── */
    .main-content {
      flex: 1;
      min-height: 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .loading-center {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    /* ── Forms List ───────────────────────────────────────── */
    .list-page {
      flex: 1;
      overflow-y: auto;
      padding: 32px;
    }

    .list-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 28px;
    }

    .list-title-group { display: flex; align-items: baseline; gap: 12px; }
    .list-title-group h1 { margin: 0; font-size: 1.5rem; font-weight: 700; color: #0f172a; }

    .form-count {
      font-size: 0.8rem;
      font-weight: 600;
      color: #94a3b8;
      background: #f1f5f9;
      padding: 2px 8px;
      border-radius: 10px;
    }

    .create-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 9px 18px;
      background: #1e40af;
      border: none;
      border-radius: 8px;
      color: #fff;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s;
    }
    .create-btn:hover { background: #1d4ed8; }
    .create-btn mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .empty-forms {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 80px 40px;
      text-align: center;
    }
    .empty-forms-icon {
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 20px;
    }
    .empty-forms-icon mat-icon { font-size: 36px; width: 36px; height: 36px; color: #94a3b8; }
    .empty-forms h3 { font-size: 1.1rem; color: #334155; margin: 0 0 8px; }
    .empty-forms p { color: #94a3b8; font-size: 0.875rem; margin: 0 0 20px; }

    .forms-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 16px;
    }

    .form-card {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 20px;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .form-card:hover {
      border-color: #93c5fd;
      box-shadow: 0 4px 20px rgba(59,130,246,0.12);
      transform: translateY(-1px);
    }

    .form-card-top {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .form-status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .form-status-dot[data-status="draft"]     { background: #f59e0b; }
    .form-status-dot[data-status="published"] { background: #10b981; }
    .form-status-dot[data-status="archived"]  { background: #94a3b8; }

    .form-status-label {
      font-size: 0.68rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #64748b;
    }

    .form-slug {
      margin-left: auto;
      font-size: 0.7rem;
      font-family: monospace;
      color: #94a3b8;
      background: #f8fafc;
      padding: 2px 6px;
      border-radius: 4px;
    }

    .form-card-name {
      font-size: 1rem;
      font-weight: 700;
      color: #0f172a;
      margin: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .form-card-desc {
      font-size: 0.82rem;
      color: #64748b;
      margin: 0;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .form-card-meta {
      display: flex;
      align-items: center;
      margin-top: 4px;
    }
    .meta-date {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 0.72rem;
      color: #94a3b8;
    }
    .meta-date mat-icon { font-size: 13px; width: 13px; height: 13px; }

    .form-card-actions {
      display: flex;
      gap: 6px;
      align-items: center;
      padding-top: 8px;
      border-top: 1px solid #f1f5f9;
      margin-top: 4px;
    }

    .action-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 7px;
      color: #64748b;
      cursor: pointer;
      transition: all 0.15s;
    }
    .action-btn mat-icon { font-size: 15px; width: 15px; height: 15px; }
    .action-btn:hover { background: #e2e8f0; color: #334155; }
    .action-btn.primary { background: #dbeafe; border-color: #bfdbfe; color: #1e40af; }
    .action-btn.primary:hover { background: #bfdbfe; }
    .action-btn.danger { background: #fff; border-color: #fca5a5; color: #ef4444; }
    .action-btn.danger:hover { background: #fef2f2; }
  `]
})
export class BuilderPageComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(FormsApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly loading = signal(false);
  readonly forms = signal<FormSummary[]>([]);
  readonly editingFormId = signal<string | null>(null);
  readonly editingSchema = signal<FormSchema | null>(null);
  readonly showList = signal(true);

  userInitial(): string {
    const email = this.auth.profile()?.email ?? '';
    return (email.charAt(0) || 'U').toUpperCase();
  }

  emailUsername(): string {
    const email = this.auth.profile()?.email ?? '';
    const parts = email.split('@');
    return parts[0] ?? email;
  }

  ngOnInit(): void {
    this.auth.loadProfile().subscribe();
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.editingFormId.set(id);
      this.showList.set(false);
      this.loadFormForEditing(id);
    } else {
      this.loadForms();
    }
  }

  private loadForms(): void {
    this.loading.set(true);
    this.api.listForms().subscribe({
      next: res => {
        this.forms.set(res.content);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  private loadFormForEditing(id: string): void {
    this.loading.set(true);
    this.api.getForm(id).subscribe({
      next: form => {
        this.editingSchema.set(form.schema as unknown as FormSchema);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Failed to load form');
      }
    });
  }

  goList(): void {
    this.router.navigate(['/builder']);
    this.showList.set(true);
    this.editingFormId.set(null);
    this.editingSchema.set(null);
    this.loadForms();
  }

  newForm(): void {
    this.showList.set(false);
    this.editingFormId.set(null);
    this.editingSchema.set(null);
  }

  editForm(id: string): void {
    this.router.navigate(['/builder', id]);
  }

  publishForm(id: string): void {
    this.api.updateFormStatus(id, 'PUBLISHED').subscribe({
      next: () => {
        this.toast.success('Form published');
        this.loadForms();
      },
      error: () => this.toast.error('Failed to publish form')
    });
  }

  deleteForm(id: string): void {
    if (!confirm('Delete this form? This cannot be undone.')) return;
    this.api.deleteForm(id).subscribe({
      next: () => {
        this.toast.success('Form deleted');
        this.loadForms();
      },
      error: () => this.toast.error('Failed to delete form')
    });
  }

  onSaveSchema(schema: FormSchema): void {
    const payload = {
      name: schema.name ?? (schema as any).name ?? 'Untitled Form',
      slug: schema.id ?? 'untitled',
      schema: schema as unknown as Record<string, unknown>
    };

    this.api.createForm(payload).subscribe({
      next: (form) => {
        this.toast.success('Form saved!');
        this.router.navigate(['/builder', form.id]);
      },
      error: () => this.toast.error('Failed to save form')
    });
  }

  onUpdateSchema(schema: FormSchema): void {
    const id = this.editingFormId();
    if (!id) { this.onSaveSchema(schema); return; }

    const payload = {
      name: schema.name ?? (schema as any).name ?? 'Untitled Form',
      schema: schema as unknown as Record<string, unknown>
    };

    this.api.updateForm(id, payload).subscribe({
      next: () => this.toast.success('Form updated!'),
      error: () => this.toast.error('Failed to update form')
    });
  }
}
