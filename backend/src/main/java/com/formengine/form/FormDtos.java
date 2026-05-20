package com.formengine.form;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public final class FormDtos {

    private FormDtos() {}

    public record CreateFormRequest(
            @NotBlank(message = "Form name is required")
            String name,

            String description,

            @NotBlank(message = "Slug is required")
            @Pattern(regexp = "^[a-z0-9-]+$", message = "Slug must contain only lowercase letters, numbers, and hyphens")
            String slug,

            @NotNull(message = "Schema is required")
            Map<String, Object> schema
    ) {}

    public record UpdateFormRequest(
            @NotBlank(message = "Form name is required")
            String name,

            String description,

            @NotNull(message = "Schema is required")
            Map<String, Object> schema
    ) {}

    public record UpdateStatusRequest(
            @NotNull(message = "Status is required")
            Form.Status status
    ) {}

    public record FormSummaryResponse(
            UUID id,
            String name,
            String description,
            String slug,
            String status,
            String createdBy,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record FormDetailResponse(
            UUID id,
            String name,
            String description,
            String slug,
            Map<String, Object> schema,
            String status,
            String createdBy,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record ValidateSchemaResponse(boolean valid, String message) {}
}
