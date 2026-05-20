import {
  Component, OnInit, ChangeDetectionStrategy, signal, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatCardModule } from '@angular/material/card';
import { MatDialogModule } from '@angular/material/dialog';
import { MatExpansionModule } from '@angular/material/expansion';

import {
  FormsApiService, FormDetail, SubmissionResponse, PagedResponse
} from '../../core/api/forms-api.service';
import { ToastService } from '../../shared/toast.service';

@Component({
  selector: 'app-responses-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterModule,
    MatButtonModule, MatIconModule, MatTableModule, MatPaginatorModule,
    MatChipsModule, MatProgressSpinnerModule, MatTooltipModule,
    MatMenuModule, MatCardModule, MatDialogModule, MatExpansionModule
  ],
  template: `
    <div class="responses-page">

      <!-- Top bar -->
      <div class="page-header">
        <button mat-icon-button routerLink="/builder">
          <mat-icon>arrow_back</mat-icon>
        </button>
        <div class="header-info">
          <h2>{{ formDetail()?.name ?? 'Form Responses' }}</h2>
          <span class="form-slug">{{ formDetail()?.slug }}</span>
        </div>
        <span class="spacer"></span>
        <span class="total-badge">
          {{ page()?.totalElements ?? 0 }} responses
        </span>
        <button mat-stroked-button (click)="exportCsv()">
          <mat-icon>download</mat-icon> Export CSV
        </button>
      </div>

      @if (loading()) {
        <div class="center-spinner">
          <mat-spinner diameter="40" />
        </div>
      } @else if ((page()?.content?.length ?? 0) === 0) {
        <div class="empty-state">
          <mat-icon>inbox</mat-icon>
          <p>No responses yet for this form.</p>
          <button mat-raised-button color="primary"
                  [routerLink]="['/forms', formDetail()?.slug]">
            View Form
          </button>
        </div>
      } @else {
        <!-- Submissions table -->
        <mat-table [dataSource]="page()!.content" class="submissions-table">

          <ng-container matColumnDef="submittedAt">
            <mat-header-cell *matHeaderCellDef>Submitted At</mat-header-cell>
            <mat-cell *matCellDef="let row">
              {{ row.submittedAt | date:'medium' }}
            </mat-cell>
          </ng-container>

          <ng-container matColumnDef="submittedBy">
            <mat-header-cell *matHeaderCellDef>Submitted By</mat-header-cell>
            <mat-cell *matCellDef="let row">
              {{ row.submittedBy ?? 'Anonymous' }}
            </mat-cell>
          </ng-container>

          <ng-container matColumnDef="status">
            <mat-header-cell *matHeaderCellDef>Status</mat-header-cell>
            <mat-cell *matCellDef="let row">
              <span class="status-chip" [class]="'status-' + row.status.toLowerCase()">
                {{ row.status }}
              </span>
            </mat-cell>
          </ng-container>

          <ng-container matColumnDef="preview">
            <mat-header-cell *matHeaderCellDef>Data Preview</mat-header-cell>
            <mat-cell *matCellDef="let row">
              <span class="data-preview">{{ dataPreview(row.data) }}</span>
            </mat-cell>
          </ng-container>

          <ng-container matColumnDef="actions">
            <mat-header-cell *matHeaderCellDef>Actions</mat-header-cell>
            <mat-cell *matCellDef="let row">
              <button mat-icon-button [matMenuTriggerFor]="rowMenu"
                      [matMenuTriggerData]="{row: row}">
                <mat-icon>more_vert</mat-icon>
              </button>
            </mat-cell>
          </ng-container>

          <mat-header-row *matHeaderRowDef="displayedColumns"></mat-header-row>
          <mat-row *matRowDef="let row; columns: displayedColumns;"
                   (click)="expandedRow.set(expandedRow() === row ? null : row)"
                   class="clickable-row"
          ></mat-row>
        </mat-table>

        <!-- Actions menu -->
        <mat-menu #rowMenu="matMenu">
          <ng-template matMenuContent let-row="row">
            <button mat-menu-item (click)="updateStatus(row.id, 'APPROVED')">
              <mat-icon color="primary">check_circle</mat-icon> Approve
            </button>
            <button mat-menu-item (click)="updateStatus(row.id, 'REJECTED')">
              <mat-icon color="warn">cancel</mat-icon> Reject
            </button>
          </ng-template>
        </mat-menu>

        <!-- Expanded row detail -->
        @if (expandedRow()) {
          <mat-card class="detail-card">
            <mat-card-header>
              <mat-card-title>Submission Detail</mat-card-title>
              <mat-card-subtitle>
                Submitted: {{ expandedRow()!.submittedAt | date:'full' }}
              </mat-card-subtitle>
            </mat-card-header>
            <mat-card-content>
              <pre class="json-viewer">{{ expandedRow()!.data | json }}</pre>
            </mat-card-content>
          </mat-card>
        }

        <mat-paginator
          [length]="page()!.totalElements"
          [pageSize]="pageSize"
          [pageSizeOptions]="[10, 20, 50]"
          (page)="onPageChange($event)"
        />
      }
    </div>
  `,
  styles: [`
    .responses-page {
      padding: 24px;
      max-width: 1200px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 24px;
    }
    .header-info { display: flex; flex-direction: column; }
    .header-info h2 { margin: 0; }
    .form-slug { font-size: 0.8rem; color: #9e9e9e; }
    .spacer { flex: 1; }
    .total-badge {
      background: #e3f2fd;
      color: #1976d2;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 0.875rem;
      font-weight: 600;
    }

    .center-spinner {
      display: flex;
      justify-content: center;
      padding: 48px;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      padding: 64px;
      color: #9e9e9e;
    }
    .empty-state mat-icon { font-size: 64px; width: 64px; height: 64px; }

    .submissions-table { width: 100%; border-radius: 8px; overflow: hidden; }

    .clickable-row { cursor: pointer; }
    .clickable-row:hover { background: #f5f5f5; }

    .status-chip {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 10px;
      font-size: 0.7rem;
      font-weight: 600;
      text-transform: uppercase;
    }
    .status-pending  { background: #fff3e0; color: #e65100; }
    .status-approved { background: #e8f5e9; color: #1b5e20; }
    .status-rejected { background: #ffebee; color: #b71c1c; }

    .data-preview {
      font-family: monospace;
      font-size: 0.75rem;
      color: #757575;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 250px;
      display: block;
    }

    .detail-card {
      margin: 16px 0;
      border-radius: 8px;
    }

    .json-viewer {
      background: #f5f5f5;
      border-radius: 6px;
      padding: 16px;
      font-size: 0.8rem;
      overflow-x: auto;
      max-height: 400px;
      overflow-y: auto;
    }
  `]
})
export class ResponsesPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(FormsApiService);
  private readonly toast = inject(ToastService);

  readonly displayedColumns = ['submittedAt', 'submittedBy', 'status', 'preview', 'actions'];
  readonly loading = signal(true);
  readonly formDetail = signal<FormDetail | null>(null);
  readonly page = signal<PagedResponse<SubmissionResponse> | null>(null);
  readonly expandedRow = signal<SubmissionResponse | null>(null);

  private formId = '';
  readonly pageSize = 20;
  private currentPage = 0;

  ngOnInit(): void {
    this.formId = this.route.snapshot.paramMap.get('formId') ?? '';
    this.loadForm();
    this.loadSubmissions();
  }

  private loadForm(): void {
    this.api.getForm(this.formId).subscribe({
      next: form => this.formDetail.set(form),
      error: () => {}
    });
  }

  private loadSubmissions(page = 0): void {
    this.loading.set(true);
    this.api.listSubmissions(this.formId, page, this.pageSize).subscribe({
      next: res => {
        this.page.set(res);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Failed to load responses');
      }
    });
  }

  onPageChange(event: PageEvent): void {
    this.currentPage = event.pageIndex;
    this.loadSubmissions(event.pageIndex);
  }

  updateStatus(id: string, status: string): void {
    this.api.updateSubmissionStatus(id, status).subscribe({
      next: () => {
        this.toast.success(`Submission ${status.toLowerCase()}`);
        this.loadSubmissions(this.currentPage);
      },
      error: () => this.toast.error('Failed to update status')
    });
  }

  dataPreview(data: Record<string, unknown>): string {
    return JSON.stringify(data).slice(0, 80) + '…';
  }

  exportCsv(): void {
    const submissions = this.page()?.content ?? [];
    if (!submissions.length) return;

    const keys = [...new Set(submissions.flatMap(s => Object.keys(s.data)))];
    const header = ['ID', 'Submitted At', 'Submitted By', 'Status', ...keys];
    const rows = submissions.map(s => [
      s.id,
      s.submittedAt,
      s.submittedBy ?? 'anonymous',
      s.status,
      ...keys.map(k => JSON.stringify(s.data[k] ?? ''))
    ]);

    const csv = [header, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${this.formDetail()?.slug ?? 'responses'}-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
