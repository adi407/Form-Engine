package com.formengine.form;

import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.formengine.auth.User;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/forms")
public class FormController {

    private final FormService formService;
    private final ObjectMapper objectMapper;

    public FormController(FormService formService, ObjectMapper objectMapper) {
        this.formService = formService;
        this.objectMapper = objectMapper;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<FormDtos.FormDetailResponse> create(
            @Valid @RequestBody FormDtos.CreateFormRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(formService.create(request, user.getEmail()));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Page<FormDtos.FormSummaryResponse>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 100));
        return ResponseEntity.ok(formService.findAll(pageable));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<FormDtos.FormDetailResponse> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(formService.findById(id));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<FormDtos.FormDetailResponse> getBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(formService.findBySlug(slug));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<FormDtos.FormDetailResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody FormDtos.UpdateFormRequest request) {
        return ResponseEntity.ok(formService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<FormDtos.FormDetailResponse> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody FormDtos.UpdateStatusRequest request) {
        return ResponseEntity.ok(formService.updateStatus(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        formService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/validate-schema")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<FormDtos.ValidateSchemaResponse> validateSchema(
            @RequestBody Map<String, Object> schema) {
        try {
            if (!schema.containsKey("fields")) {
                return ResponseEntity.badRequest()
                        .body(new FormDtos.ValidateSchemaResponse(false, "Schema must contain 'fields' array"));
            }
            return ResponseEntity.ok(new FormDtos.ValidateSchemaResponse(true, "Schema is valid"));
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(new FormDtos.ValidateSchemaResponse(false, e.getMessage()));
        }
    }

    @GetMapping("/{id}/export")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<byte[]> exportSchema(@PathVariable UUID id) throws Exception {
        FormDtos.FormDetailResponse form = formService.findByIdForExport(id);
        byte[] json = objectMapper.writerWithDefaultPrettyPrinter()
                .writeValueAsBytes(form.schema());

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_JSON)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename("form-" + id + "-schema.json")
                                .build()
                                .toString())
                .body(json);
    }
}
