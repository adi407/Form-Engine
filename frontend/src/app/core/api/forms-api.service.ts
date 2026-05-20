import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface FormSummary {
  id: string;
  name: string;
  description: string | null;
  slug: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FormDetail extends FormSummary {
  schema: Record<string, unknown>;
}

export interface PagedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface CreateFormPayload {
  name: string;
  description?: string;
  slug: string;
  schema: Record<string, unknown>;
}

export interface UpdateFormPayload {
  name: string;
  description?: string;
  schema: Record<string, unknown>;
}

export interface SubmissionResponse {
  id: string;
  formId: string;
  submittedBy: string | null;
  data: Record<string, unknown>;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  submittedAt: string;
}

@Injectable({ providedIn: 'root' })
export class FormsApiService {
  private readonly api = inject(ApiService);

  // ── Forms ────────────────────────────────────────────────────────────────
  listForms(page = 0, size = 20): Observable<PagedResponse<FormSummary>> {
    return this.api.get<PagedResponse<FormSummary>>('/forms', { page, size });
  }

  getForm(id: string): Observable<FormDetail> {
    return this.api.get<FormDetail>(`/forms/${id}`);
  }

  getFormBySlug(slug: string): Observable<FormDetail> {
    return this.api.get<FormDetail>(`/forms/slug/${slug}`);
  }

  createForm(payload: CreateFormPayload): Observable<FormDetail> {
    return this.api.post<FormDetail>('/forms', payload);
  }

  updateForm(id: string, payload: UpdateFormPayload): Observable<FormDetail> {
    return this.api.put<FormDetail>(`/forms/${id}`, payload);
  }

  updateFormStatus(id: string, status: string): Observable<FormDetail> {
    return this.api.patch<FormDetail>(`/forms/${id}/status`, { status });
  }

  deleteForm(id: string): Observable<void> {
    return this.api.delete<void>(`/forms/${id}`);
  }

  exportSchema(id: string): Observable<Blob> {
    return this.api.getBlob(`/forms/${id}/export`);
  }

  // ── Submissions ──────────────────────────────────────────────────────────
  listSubmissions(formId: string, page = 0, size = 20): Observable<PagedResponse<SubmissionResponse>> {
    return this.api.get<PagedResponse<SubmissionResponse>>(
      `/submissions/${formId}`, { page, size }
    );
  }

  getSubmission(formId: string, id: string): Observable<SubmissionResponse> {
    return this.api.get<SubmissionResponse>(`/submissions/${formId}/${id}`);
  }

  updateSubmissionStatus(id: string, status: string): Observable<SubmissionResponse> {
    return this.api.patch<SubmissionResponse>(`/submissions/${id}/status`, { status });
  }
}
