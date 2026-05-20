package com.formengine.submission;

import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.formengine.auth.User;

import java.util.UUID;

@RestController
@RequestMapping("/api/submissions")
public class SubmissionController {

    private final SubmissionService submissionService;

    public SubmissionController(SubmissionService submissionService) {
        this.submissionService = submissionService;
    }

    @PostMapping("/{formId}")
    public ResponseEntity<SubmissionDtos.SubmissionResponse> submit(
            @PathVariable UUID formId,
            @Valid @RequestBody SubmissionDtos.SubmitRequest request,
            @AuthenticationPrincipal User user) {
        String email = user != null ? user.getEmail() : null;
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(submissionService.submit(formId, request, email));
    }

    @GetMapping("/{formId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Page<SubmissionDtos.SubmissionResponse>> list(
            @PathVariable UUID formId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
                submissionService.findByForm(formId, PageRequest.of(page, Math.min(size, 100))));
    }

    @GetMapping("/{formId}/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SubmissionDtos.SubmissionResponse> getById(
            @PathVariable UUID formId,
            @PathVariable UUID id) {
        return ResponseEntity.ok(submissionService.findById(formId, id));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SubmissionDtos.SubmissionResponse> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody SubmissionDtos.UpdateStatusRequest request) {
        return ResponseEntity.ok(submissionService.updateStatus(id, request));
    }
}
