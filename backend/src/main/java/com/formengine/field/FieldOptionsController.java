package com.formengine.field;

import com.formengine.form.Form;
import com.formengine.form.FormRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/options")
public class FieldOptionsController {

    private final FieldOptionsCacheRepository cacheRepository;
    private final FormRepository formRepository;

    public FieldOptionsController(
            FieldOptionsCacheRepository cacheRepository,
            FormRepository formRepository
    ) {
        this.cacheRepository = cacheRepository;
        this.formRepository = formRepository;
    }

    @GetMapping("/{formId}/{fieldId}")
    @Transactional
    public ResponseEntity<List<Map<String, Object>>> getOptions(
            @PathVariable UUID formId,
            @PathVariable String fieldId,
            @RequestParam(required = false) String parentValue
    ) {
        Form form = formRepository.findById(formId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Form not found: " + formId));

        Optional<FieldOptionsCache> cached = parentValue != null
                ? cacheRepository.findByFormIdAndFieldIdAndDependsOnValue(formId, fieldId, parentValue)
                : cacheRepository.findByFormIdAndFieldIdAndDependsOnValueIsNull(formId, fieldId);

        if (cached.isPresent()) {
            return ResponseEntity.ok(cached.get().getOptions());
        }

        // Extract options from form schema
        List<Map<String, Object>> options = extractOptionsFromSchema(form.getSchema(), fieldId);

        // Cache the result
        FieldOptionsCache cache = new FieldOptionsCache();
        cache.setForm(form);
        cache.setFieldId(fieldId);
        cache.setDependsOnValue(parentValue);
        cache.setOptions(options);
        cache.setCachedAt(Instant.now());
        cacheRepository.save(cache);

        return ResponseEntity.ok(options);
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> extractOptionsFromSchema(
            Map<String, Object> schema, String fieldId) {
        if (schema == null) return List.of();
        Object fieldsObj = schema.get("fields");
        if (!(fieldsObj instanceof List<?> fields)) return List.of();

        for (Object f : fields) {
            if (!(f instanceof Map<?, ?> field)) continue;
            if (fieldId.equals(field.get("id"))) {
                Object opts = field.get("options");
                if (opts instanceof List<?> list) {
                    return (List<Map<String, Object>>) list;
                }
            }
        }
        return List.of();
    }
}
