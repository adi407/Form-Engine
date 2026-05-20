import {
  Component, ChangeDetectionStrategy, signal, ElementRef, ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { BaseFieldComponent } from './base-field.component';

@Component({
  selector: 'app-file-upload-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, MatButtonModule, MatIconModule],
  template: `
    @if (isVisible) {
      <div class="field-group">
        <label class="field-label">{{ field.label }}{{ isRequired ? ' *' : '' }}</label>

        <div class="drop-zone"
             [class.drag-over]="isDragOver()"
             (dragover)="onDragOver($event)"
             (dragleave)="isDragOver.set(false)"
             (drop)="onDrop($event)"
             (click)="fileInput.click()">
          <mat-icon>cloud_upload</mat-icon>
          <span>Click or drag files here</span>
          @if (field.validations?.fileTypes) {
            <small>Accepted: {{ field.validations!.fileTypes!.join(', ') }}</small>
          }
          @if (field.validations?.maxFileSizeMB) {
            <small>Max size: {{ field.validations!.maxFileSizeMB }}MB</small>
          }
        </div>

        <input #fileInput type="file"
               [multiple]="field.type === 'image' ? false : true"
               [accept]="acceptTypes"
               style="display:none"
               (change)="onFileSelected($event)">

        @for (file of selectedFiles(); track file.name) {
          <div class="file-chip">
            <mat-icon>attach_file</mat-icon>
            <span>{{ file.name }}</span>
            <small>({{ formatSize(file.size) }})</small>
            <button mat-icon-button (click)="removeFile(file)" [disabled]="isDisabled">
              <mat-icon>close</mat-icon>
            </button>
          </div>
        }

        @if (field.hint) { <small class="hint">{{ field.hint }}</small> }
        @if (isTouched && errorMessage) { <small class="error">{{ errorMessage }}</small> }
      </div>
    }
  `,
  styles: [`
    .field-group { display: flex; flex-direction: column; gap: 8px; }
    .field-label { font-size: 0.875rem; color: rgba(0,0,0,0.6); font-weight: 500; }
    .drop-zone {
      border: 2px dashed #bdbdbd;
      border-radius: 8px;
      padding: 24px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      transition: border-color 0.2s, background 0.2s;
    }
    .drop-zone:hover, .drop-zone.drag-over {
      border-color: #1976d2;
      background: #e3f2fd;
    }
    .file-chip {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px;
      background: #f5f5f5;
      border-radius: 16px;
      font-size: 0.875rem;
    }
    .hint  { color: rgba(0,0,0,0.54); font-size: 0.75rem; }
    .error { color: #f44336; font-size: 0.75rem; }
  `]
})
export class FileUploadFieldComponent extends BaseFieldComponent {
  readonly selectedFiles = signal<File[]>([]);
  readonly isDragOver = signal(false);

  get acceptTypes(): string {
    const types = this.field.validations?.fileTypes;
    if (!types?.length) return '*';
    return types.map(t => `.${t}`).join(',');
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;
    this.handleFiles(Array.from(input.files));
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(true);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
    if (!event.dataTransfer?.files) return;
    this.handleFiles(Array.from(event.dataTransfer.files));
  }

  private handleFiles(files: File[]): void {
    const maxMB = this.field.validations?.maxFileSizeMB;
    const validFiles = files.filter(f => {
      if (maxMB && f.size > maxMB * 1024 * 1024) return false;
      return true;
    });
    this.selectedFiles.set([...this.selectedFiles(), ...validFiles]);
    this.control.setValue(this.selectedFiles());
    this.onValueChange(this.selectedFiles());
  }

  removeFile(file: File): void {
    this.selectedFiles.update(files => files.filter(f => f !== file));
    this.control.setValue(this.selectedFiles());
    this.onValueChange(this.selectedFiles());
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / 1048576).toFixed(1)}MB`;
  }
}
