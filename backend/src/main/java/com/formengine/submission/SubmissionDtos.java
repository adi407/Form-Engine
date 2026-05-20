package com.formengine.submission;

import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public final class SubmissionDtos {

    private SubmissionDtos() {}

    public record SubmitRequest(
            @NotNull(message = "Form data is required")
            Map<String, Object> data
    ) {}

    public record UpdateStatusRequest(
            @NotNull(message = "Status is required")
            FormSubmission.Status status
    ) {}

    public record SubmissionResponse(
            UUID id,
            UUID formId,
            String submittedBy,
            Map<String, Object> data,
            String status,
            Instant submittedAt
    ) {}
}
