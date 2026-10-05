import {
  Component, OnInit, ChangeDetectionStrategy, signal, computed, inject, ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';

import { FormBuilderComponent } from '../../form-engine/builder/form-builder.component';
import { FormsApiService, FormDetail, FormSummary } from '../../core/api/forms-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../shared/toast.service';
import { FormSchema } from '../../form-engine/engine/form-schema.models';

// ── Demo schemas imported directly (no HTTP needed) ──────────────────────────
import caseFilingSchema    from '../../form-engine/demo-schemas/case-filing.schema.json';
import defendantSchema     from '../../form-engine/demo-schemas/defendant-details.schema.json';

type StatusFilter = 'ALL' | 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
type DateFilter = 'all' | 'today' | '7d' | '30d' | 'custom';

const STATUS_PILLS: { id: StatusFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'DRAFT', label: 'Draft' },
  { id: 'PUBLISHED', label: 'Live' },
  { id: 'ARCHIVED', label: 'Archived' },
];

const DATE_PRESETS: { id: DateFilter; label: string }[] = [
  { id: 'all', label: 'All time' },
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: 'custom', label: 'Custom' },
];

interface DemoForm { label: string; schema: FormSchema; icon: string; }

const DEMO_FORMS: DemoForm[] = [
  { label: 'Case Filing Form',  schema: caseFilingSchema  as unknown as FormSchema, icon: 'gavel'  },
  { label: 'Defendant Details', schema: defendantSchema   as unknown as FormSchema, icon: 'person' },
];

@Component({
  selector: 'app-builder-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterModule,
    MatIconModule, MatMenuModule,
    MatProgressSpinnerModule, MatTooltipModule,
    FormBuilderComponent,
  ],
  template: `
    <div class="app-shell">

      <!-- ── Top Header (replaces sidebar) ───────────────── -->
      <header class="app-header">
        <div class="header-left">
          <div class="brand" (click)="goList()">
            <div class="brand-icon">
              <mat-icon>bolt</mat-icon>
            </div>
            <span class="brand-text">FormEngine</span>
          </div>

          <nav class="header-nav">
            <button class="nav-pill" [class.active]="showList() && !editingFormId()" (click)="goList()">
              <mat-icon>grid_view</mat-icon>
              My Forms
            </button>
            <button class="nav-pill" [class.active]="!showList() && !editingFormId()" (click)="newForm()">
              <mat-icon>add</mat-icon>
              New Form
            </button>

            <button class="nav-pill" #templatesMenuBtn [matMenuTriggerFor]="demoMenu">
              <mat-icon>auto_awesome</mat-icon>
              Templates
              <mat-icon class="menu-chevron">expand_more</mat-icon>
            </button>
            <mat-menu #demoMenu="matMenu">
              @for (demo of demoForms; track demo.label) {
                <button mat-menu-item (click)="loadDemoForm(demo)">
                  <mat-icon>{{ demo.icon }}</mat-icon>
                  {{ demo.label }}
                </button>
              }
              <button mat-menu-item (click)="triggerImport()">
                <mat-icon>upload_file</mat-icon>
                Import JSON
              </button>
            </mat-menu>
          </nav>

          @if (!showList()) {
            <div class="builder-breadcrumb">
              <button class="back-btn" (click)="goList()" matTooltip="Back to My Forms">
                <mat-icon>arrow_back</mat-icon>
              </button>
              <button class="crumb-link" (click)="goList()">My Forms</button>
              <mat-icon class="crumb-sep">chevron_right</mat-icon>
              <span class="crumb-current">{{ builderFormName() }}</span>
            </div>
          }
        </div>

        <div class="header-right">
          <span class="user-email">{{ auth.profile()?.email }}</span>
          <button class="header-icon-btn" [matMenuTriggerFor]="userMenu" matTooltip="Account">
            <div class="avatar">{{ userInitial() }}</div>
          </button>
          <button class="logout-btn" (click)="auth.logout()" matTooltip="Sign out">
            <mat-icon>logout</mat-icon>
            <span>Logout</span>
          </button>
          <mat-menu #userMenu="matMenu">
            <div class="menu-email">{{ auth.profile()?.email }}</div>
            <div class="menu-role">{{ auth.profile()?.role }}</div>
          </mat-menu>
        </div>
      </header>

      <!-- ── Main Content ──────────────────────────────────── -->
      <main class="main-content">

        @if (loading()) {
          <div class="loading-center">
            <mat-spinner diameter="36" />
          </div>

        } @else if (editingFormId()) {
          <app-form-builder #formBuilder
            [initialSchema]="editingSchema()"
            [templates]="demoForms"
            (saveSchema)="onUpdateSchema($event)"
            (metaChanged)="onFormMetaChanged($event)"
            (templatesRequested)="openTemplatesMenu()"
          />

        } @else if (!showList()) {
          <app-form-builder #formBuilder
            [initialSchema]="editingSchema()"
            [templates]="demoForms"
            (saveSchema)="onSaveSchema($event)"
            (metaChanged)="onFormMetaChanged($event)"
            (templatesRequested)="openTemplatesMenu()"
          />

        } @else {
          <div class="list-page">
            <div class="list-header">
              <div class="list-title-group">
                <h1>My Forms</h1>
                <span class="form-count">{{ filteredForms().length }} of {{ forms().length }}</span>
              </div>
              <button class="create-btn" (click)="newForm()">
                <mat-icon>add</mat-icon>
                New Form
              </button>
            </div>

            <!-- Status filter pills -->
            <div class="filter-section">
              <span class="filter-label">Status</span>
              <div class="filter-pills">
                @for (pill of statusPills; track pill.id) {
                  <button class="filter-pill" [class.active]="statusFilter() === pill.id"
                          (click)="setStatusFilter(pill.id)">
                    {{ pill.label }}
                  </button>
                }
              </div>
            </div>

            <!-- Date filter -->
            <div class="filter-section">
              <span class="filter-label">Created</span>
              <div class="filter-pills">
                @for (preset of datePresets; track preset.id) {
                  <button class="filter-pill" [class.active]="dateFilter() === preset.id"
                          (click)="setDateFilter(preset.id)">
                    {{ preset.label }}
                  </button>
                }
              </div>
              @if (dateFilter() === 'custom') {
                <div class="custom-date-row">
                  <label class="date-label" for="createdAfter">On or after</label>
                  <input id="createdAfter" type="date" class="date-input"
                         [value]="customDateFrom()"
                         (change)="onCustomDateChange($event)" />
                  @if (customDateFrom()) {
                    <button class="clear-date-btn" (click)="clearCustomDate()">Clear</button>
                  }
                </div>
              }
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
            } @else if (filteredForms().length === 0) {
              <div class="empty-forms">
                <div class="empty-forms-icon">
                  <mat-icon>filter_list_off</mat-icon>
                </div>
                <h3>No forms match your filters</h3>
                <p>Try changing status or date filters</p>
                <button class="reset-filters-btn" (click)="resetFilters()">Reset filters</button>
              </div>
            } @else {
              <div class="forms-grid">
                @for (form of filteredForms(); track form.id) {
                  <div class="form-card" (click)="editForm(form.id)">
                    <div class="form-card-top">
                      <span class="status-badge" [attr.data-status]="form.status.toLowerCase()">
                        {{ statusLabel(form.status) }}
                      </span>
                      <span class="form-slug">{{ form.slug }}</span>
                    </div>
                    <h3 class="form-card-name">{{ form.name }}</h3>
                    <p class="form-card-desc">{{ form.description ?? 'No description' }}</p>
                    <div class="form-card-meta">
                      <span class="meta-date">
                        <mat-icon>calendar_today</mat-icon>
                        Created {{ form.createdAt | date:'MMM d, y' }}
                      </span>
                      <span class="meta-date">
                        <mat-icon>schedule</mat-icon>
                        Updated {{ form.updatedAt | date:'MMM d, y' }}
                      </span>
                    </div>
                    <div class="form-card-actions" (click)="$event.stopPropagation()">
                      <button class="action-btn" (click)="editForm(form.id)" matTooltip="Edit form">
                        <mat-icon>edit</mat-icon>
                      </button>
                      <button class="action-btn" [routerLink]="['/responses', form.id]" matTooltip="View responses">
                        <mat-icon>list_alt</mat-icon>
                      </button>
                      @if (form.status === 'PUBLISHED') {
                        <button class="action-btn" [routerLink]="['/forms', form.slug]" matTooltip="Open live form">
                          <mat-icon>open_in_new</mat-icon>
                        </button>
                      }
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
            }
          </div>
        }

      </main>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100vh;
      overflow: hidden;
    }

    .app-shell {
      display: flex;
      flex-direction: column;
      height: 100%;
      background: var(--ios-bg);
    }

    /* ── Header ─────────────────────────────────────────── */
    .app-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 20px;
      height: 52px;
      background: var(--ios-nav-blur);
      backdrop-filter: saturate(180%) blur(20px);
      -webkit-backdrop-filter: saturate(180%) blur(20px);
      border-bottom: 0.5px solid var(--ios-separator);
      flex-shrink: 0;
      gap: 16px;
      z-index: 100;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 20px;
      min-width: 0;
      flex: 1;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      flex-shrink: 0;
    }
    .brand-icon {
      width: 30px;
      height: 30px;
      background: linear-gradient(135deg, #007aff, #5856d6);
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .brand-icon mat-icon { font-size: 17px; width: 17px; height: 17px; color: #fff; }
    .brand-text {
      font-size: 1rem;
      font-weight: 700;
      color: var(--ios-label);
      letter-spacing: -0.3px;
    }

    .header-nav {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      min-width: 0;
    }

    .nav-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 7px 12px;
      background: transparent;
      border: none;
      border-radius: var(--ios-radius-pill);
      color: var(--ios-secondary);
      font-size: 0.86rem;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.15s, color 0.15s;
      font-family: var(--ios-font);
    }
    .nav-pill mat-icon { font-size: 17px; width: 17px; height: 17px; }
    .menu-chevron { font-size: 16px !important; width: 16px !important; height: 16px !important; margin-left: -2px; }
    .nav-pill:hover { background: var(--ios-fill); }
    .nav-pill:active { transform: scale(0.97); }
    .nav-pill.active { background: var(--ios-blue); color: #fff; font-weight: 600; }

    .editing-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 5px 10px;
      background: rgba(52, 199, 89, 0.12);
      color: var(--ios-green);
      border-radius: var(--ios-radius-pill);
      font-size: 0.78rem;
      font-weight: 600;
    }
    .editing-chip mat-icon { font-size: 14px; width: 14px; height: 14px; }

    .builder-breadcrumb {
      display: flex;
      align-items: center;
      gap: 4px;
      margin-left: 8px;
      min-width: 0;
    }
    .back-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border: none;
      border-radius: 50%;
      background: var(--ios-fill);
      color: var(--ios-blue);
      cursor: pointer;
    }
    .back-btn mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .crumb-link {
      border: none;
      background: none;
      color: var(--ios-blue);
      font-size: 0.84rem;
      font-family: var(--ios-font);
      cursor: pointer;
      padding: 4px 2px;
    }
    .crumb-sep {
      font-size: 16px;
      width: 16px;
      height: 16px;
      color: var(--ios-quaternary);
    }
    .crumb-current {
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--ios-label);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 200px;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }

    .user-email {
      font-size: 0.78rem;
      color: var(--ios-tertiary);
      max-width: 160px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .header-icon-btn {
      background: none;
      border: none;
      padding: 0;
      cursor: pointer;
    }

    .avatar {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: linear-gradient(135deg, #007aff, #5856d6);
      color: #fff;
      font-size: 0.72rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      text-transform: uppercase;
    }

    .logout-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 7px 12px;
      background: var(--ios-fill);
      border: none;
      border-radius: var(--ios-radius-pill);
      color: var(--ios-red);
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      font-family: var(--ios-font);
      transition: background 0.15s;
    }
    .logout-btn:hover { background: rgba(255, 59, 48, 0.12); }
    .logout-btn mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .menu-email {
      padding: 10px 16px 2px;
      font-size: 0.82rem;
      color: var(--ios-label);
      font-weight: 600;
    }
    .menu-role {
      padding: 0 16px 10px;
      font-size: 0.72rem;
      color: var(--ios-tertiary);
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }

    /* ── Main ───────────────────────────────────────────── */
    .main-content {
      flex: 1;
      min-height: 0;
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

    /* ── Forms List ─────────────────────────────────────── */
    .list-page {
      flex: 1;
      overflow-y: auto;
      padding: 24px 28px 40px;
    }

    .list-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
    }

    .list-title-group { display: flex; align-items: baseline; gap: 10px; }
    .list-title-group h1 {
      margin: 0;
      font-size: 1.75rem;
      font-weight: 700;
      color: var(--ios-label);
      letter-spacing: -0.5px;
    }

    .form-count {
      font-size: 0.82rem;
      font-weight: 500;
      color: var(--ios-tertiary);
    }

    .create-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 9px 18px;
      background: var(--ios-blue);
      border: none;
      border-radius: var(--ios-radius-pill);
      color: #fff;
      font-size: 0.88rem;
      font-weight: 600;
      cursor: pointer;
      font-family: var(--ios-font);
      transition: background 0.15s;
    }
    .create-btn:hover { background: var(--ios-blue-pressed); }
    .create-btn mat-icon { font-size: 18px; width: 18px; height: 18px; }

    /* ── Filters ────────────────────────────────────────── */
    .filter-section {
      margin-bottom: 16px;
    }

    .filter-label {
      display: block;
      font-size: 0.72rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--ios-tertiary);
      margin-bottom: 8px;
    }

    .filter-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .filter-pill {
      padding: 7px 14px;
      border: none;
      border-radius: var(--ios-radius-pill);
      background: var(--ios-fill);
      color: var(--ios-secondary);
      font-size: 0.86rem;
      font-weight: 500;
      cursor: pointer;
      font-family: var(--ios-font);
      transition: background 0.15s, color 0.15s;
    }
    .filter-pill:hover { background: rgba(120, 120, 128, 0.18); }
    .filter-pill:active { transform: scale(0.97); }
    .filter-pill.active {
      background: var(--ios-blue);
      color: #fff;
      font-weight: 600;
    }

    .custom-date-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 10px;
      padding: 12px 14px;
      background: var(--ios-bg-elevated);
      border-radius: var(--ios-radius);
      box-shadow: var(--ios-shadow);
    }

    .date-label {
      font-size: 0.84rem;
      color: var(--ios-secondary);
      font-weight: 500;
    }

    .date-input {
      padding: 8px 12px;
      border: 1px solid var(--ios-separator);
      border-radius: var(--ios-radius-sm);
      font-family: var(--ios-font);
      font-size: 0.88rem;
      color: var(--ios-label);
      background: var(--ios-bg);
    }
    .date-input:focus {
      outline: none;
      border-color: var(--ios-blue);
      box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.15);
    }

    .clear-date-btn {
      padding: 6px 12px;
      border: none;
      border-radius: var(--ios-radius-pill);
      background: var(--ios-fill);
      color: var(--ios-secondary);
      font-size: 0.8rem;
      cursor: pointer;
      font-family: var(--ios-font);
    }

    .reset-filters-btn {
      padding: 9px 18px;
      border: none;
      border-radius: var(--ios-radius-pill);
      background: var(--ios-fill);
      color: var(--ios-blue);
      font-size: 0.88rem;
      font-weight: 600;
      cursor: pointer;
      font-family: var(--ios-font);
    }

    .empty-forms {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 72px 40px;
      text-align: center;
    }
    .empty-forms-icon {
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: var(--ios-fill);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 20px;
    }
    .empty-forms-icon mat-icon { font-size: 36px; width: 36px; height: 36px; color: var(--ios-tertiary); }
    .empty-forms h3 { font-size: 1.15rem; color: var(--ios-label); margin: 0 0 8px; font-weight: 600; }
    .empty-forms p { color: var(--ios-tertiary); font-size: 0.9rem; margin: 0 0 20px; }

    .forms-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 14px;
    }

    .form-card {
      background: var(--ios-bg-elevated);
      border: 0.5px solid var(--ios-separator);
      border-radius: var(--ios-radius);
      padding: 18px;
      cursor: pointer;
      transition: transform 0.15s, box-shadow 0.15s;
      display: flex;
      flex-direction: column;
      gap: 8px;
      box-shadow: var(--ios-shadow);
    }
    .form-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
    }

    .form-card-top {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .status-badge {
      font-size: 0.68rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      padding: 3px 8px;
      border-radius: var(--ios-radius-pill);
    }
    .status-badge[data-status="draft"]     { background: rgba(255, 149, 0, 0.15); color: #c93400; }
    .status-badge[data-status="published"] { background: rgba(52, 199, 89, 0.15); color: #248a3d; }
    .status-badge[data-status="archived"]  { background: var(--ios-fill); color: var(--ios-tertiary); }

    .form-slug {
      margin-left: auto;
      font-size: 0.7rem;
      font-family: ui-monospace, monospace;
      color: var(--ios-tertiary);
      background: var(--ios-fill);
      padding: 2px 8px;
      border-radius: 6px;
    }

    .form-card-name {
      font-size: 1.05rem;
      font-weight: 600;
      color: var(--ios-label);
      margin: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .form-card-desc {
      font-size: 0.84rem;
      color: var(--ios-tertiary);
      margin: 0;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .form-card-meta {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-top: 4px;
    }
    .meta-date {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 0.74rem;
      color: var(--ios-tertiary);
    }
    .meta-date mat-icon { font-size: 13px; width: 13px; height: 13px; }

    .form-card-actions {
      display: flex;
      gap: 6px;
      align-items: center;
      padding-top: 10px;
      border-top: 0.5px solid var(--ios-separator);
      margin-top: 4px;
    }

    .action-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      background: var(--ios-fill);
      border: none;
      border-radius: 10px;
      color: var(--ios-secondary);
      cursor: pointer;
      transition: background 0.15s;
    }
    .action-btn mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .action-btn:hover { background: rgba(120, 120, 128, 0.22); }
    .action-btn.primary { background: rgba(0, 122, 255, 0.12); color: var(--ios-blue); }
    .action-btn.danger { background: rgba(255, 59, 48, 0.1); color: var(--ios-red); }

    @media (max-width: 768px) {
      .user-email, .logout-btn span, .builder-breadcrumb .crumb-link, .builder-breadcrumb .crumb-sep { display: none; }
      .list-page { padding: 16px; }
      .builder-breadcrumb { margin-left: 0; }
    }
  `]
})
export class BuilderPageComponent implements OnInit {
  @ViewChild('formBuilder') formBuilder?: FormBuilderComponent;
  @ViewChild('templatesMenuBtn', { read: MatMenuTrigger }) templatesMenu?: MatMenuTrigger;

  readonly auth = inject(AuthService);
  private readonly api = inject(FormsApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly demoForms = DEMO_FORMS;
  readonly statusPills = STATUS_PILLS;
  readonly datePresets = DATE_PRESETS;

  readonly loading = signal(false);
  readonly forms = signal<FormSummary[]>([]);
  readonly editingFormId = signal<string | null>(null);
  readonly editingSchema = signal<FormSchema | null>(null);
  readonly showList = signal(true);
  readonly builderFormName = signal('Untitled Form');

  readonly statusFilter = signal<StatusFilter>('ALL');
  readonly dateFilter = signal<DateFilter>('all');
  readonly customDateFrom = signal('');

  readonly filteredForms = computed(() => {
    let list = this.forms();
    const status = this.statusFilter();
    if (status !== 'ALL') {
      list = list.filter(f => f.status === status);
    }
    const dateF = this.dateFilter();
    if (dateF !== 'all') {
      const cutoff = this.getDateCutoff(dateF);
      if (cutoff) {
        list = list.filter(f => new Date(f.createdAt) >= cutoff);
      }
    }
    return list;
  });

  userInitial(): string {
    const email = this.auth.profile()?.email ?? '';
    return (email.charAt(0) || 'U').toUpperCase();
  }

  emailUsername(): string {
    const email = this.auth.profile()?.email ?? '';
    const parts = email.split('@');
    return parts[0] ?? email;
  }

  statusLabel(status: FormSummary['status']): string {
    switch (status) {
      case 'PUBLISHED': return 'Live';
      case 'DRAFT':     return 'Draft';
      case 'ARCHIVED':  return 'Archived';
    }
  }

  setStatusFilter(filter: StatusFilter): void {
    this.statusFilter.set(filter);
  }

  setDateFilter(filter: DateFilter): void {
    this.dateFilter.set(filter);
    if (filter !== 'custom') this.customDateFrom.set('');
  }

  onCustomDateChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.customDateFrom.set(value);
    this.dateFilter.set('custom');
  }

  clearCustomDate(): void {
    this.customDateFrom.set('');
    this.dateFilter.set('all');
  }

  resetFilters(): void {
    this.statusFilter.set('ALL');
    this.dateFilter.set('all');
    this.customDateFrom.set('');
  }

  private getDateCutoff(filter: DateFilter): Date | null {
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);

    switch (filter) {
      case 'today':
        return start;
      case '7d': {
        const d = new Date(start);
        d.setDate(d.getDate() - 7);
        return d;
      }
      case '30d': {
        const d = new Date(start);
        d.setDate(d.getDate() - 30);
        return d;
      }
      case 'custom': {
        const raw = this.customDateFrom();
        if (!raw) return null;
        const d = new Date(raw + 'T00:00:00');
        return isNaN(d.getTime()) ? null : d;
      }
      default:
        return null;
    }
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
        this.builderFormName.set(form.name ?? 'Untitled Form');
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
    this.builderFormName.set('Untitled Form');
  }

  onFormMetaChanged(meta: { name: string; slug: string }): void {
    this.builderFormName.set(meta.name?.trim() || 'Untitled Form');
  }

  openTemplatesMenu(): void {
    this.templatesMenu?.openMenu();
  }

  triggerImport(): void {
    if (!this.showList()) {
      this.formBuilder?.triggerImport();
      return;
    }
    this.newForm();
    setTimeout(() => this.formBuilder?.triggerImport(), 100);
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

  loadDemoForm(demo: DemoForm): void {
    this.showList.set(false);
    this.editingFormId.set(null);
    this.editingSchema.set(demo.schema);
    this.builderFormName.set((demo.schema as any).name ?? demo.label);
    this.toast.success(`Loaded: ${demo.label}`);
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
