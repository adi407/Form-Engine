package com.formengine.validation;

import com.formengine.form.FormRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/validate")
public class ValidationController {

    private final FormRepository formRepository;

    public ValidationController(FormRepository formRepository) {
        this.formRepository = formRepository;
    }

    @PostMapping("/{formId}/{fieldId}")
    public ResponseEntity<ValidationResponse> validate(
            @PathVariable UUID formId,
            @PathVariable String fieldId,
            @RequestBody ValidationRequest request
    ) {
        if (!formRepository.existsById(formId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Form not found: " + formId);
        }

        // In a real system, execute custom server-side rules stored in field's validations.custom
        // For now: always passes — real logic would inspect the form schema and apply rules
        return ResponseEntity.ok(new ValidationResponse(true, null));
    }

    public record ValidationRequest(
            Object value,
            Map<String, Object> formValues
    ) {}

    public record ValidationResponse(
            boolean valid,
            String message
    ) {}
}
