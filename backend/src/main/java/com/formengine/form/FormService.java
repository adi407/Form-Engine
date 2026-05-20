package com.formengine.form;

import com.formengine.auth.User;
import com.formengine.auth.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
@Transactional
public class FormService {

    private final FormRepository formRepository;
    private final UserRepository userRepository;

    public FormService(FormRepository formRepository, UserRepository userRepository) {
        this.formRepository = formRepository;
        this.userRepository = userRepository;
    }

    public FormDtos.FormDetailResponse create(FormDtos.CreateFormRequest request, String creatorEmail) {
        if (formRepository.existsBySlug(request.slug())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Slug already in use");
        }
        User creator = userRepository.findByEmail(creatorEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        Form form = new Form();
        form.setName(request.name());
        form.setDescription(request.description());
        form.setSlug(request.slug());
        form.setSchema(request.schema());
        form.setCreatedBy(creator);

        return toDetailResponse(formRepository.save(form));
    }

    @Transactional(readOnly = true)
    public Page<FormDtos.FormSummaryResponse> findAll(Pageable pageable) {
        return formRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(this::toSummaryResponse);
    }

    @Transactional(readOnly = true)
    public FormDtos.FormDetailResponse findById(UUID id) {
        return toDetailResponse(getOrThrow(id));
    }

    @Transactional(readOnly = true)
    public FormDtos.FormDetailResponse findBySlug(String slug) {
        Form form = formRepository.findBySlugAndStatus(slug, Form.Status.PUBLISHED)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Published form not found for slug: " + slug));
        return toDetailResponse(form);
    }

    public FormDtos.FormDetailResponse update(UUID id, FormDtos.UpdateFormRequest request) {
        Form form = getOrThrow(id);
        form.setName(request.name());
        form.setDescription(request.description());
        form.setSchema(request.schema());
        return toDetailResponse(formRepository.save(form));
    }

    public FormDtos.FormDetailResponse updateStatus(UUID id, FormDtos.UpdateStatusRequest request) {
        Form form = getOrThrow(id);
        form.setStatus(request.status());
        return toDetailResponse(formRepository.save(form));
    }

    public void delete(UUID id) {
        Form form = getOrThrow(id);
        formRepository.delete(form);
    }

    public FormDtos.FormDetailResponse findByIdForExport(UUID id) {
        return toDetailResponse(getOrThrow(id));
    }

    // ── Helpers ──────────────────────────────────────────────
    private Form getOrThrow(UUID id) {
        return formRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Form not found: " + id));
    }

    private FormDtos.FormSummaryResponse toSummaryResponse(Form form) {
        return new FormDtos.FormSummaryResponse(
                form.getId(),
                form.getName(),
                form.getDescription(),
                form.getSlug(),
                form.getStatus().name(),
                form.getCreatedBy() != null ? form.getCreatedBy().getEmail() : null,
                form.getCreatedAt(),
                form.getUpdatedAt()
        );
    }

    private FormDtos.FormDetailResponse toDetailResponse(Form form) {
        return new FormDtos.FormDetailResponse(
                form.getId(),
                form.getName(),
                form.getDescription(),
                form.getSlug(),
                form.getSchema(),
                form.getStatus().name(),
                form.getCreatedBy() != null ? form.getCreatedBy().getEmail() : null,
                form.getCreatedAt(),
                form.getUpdatedAt()
        );
    }
}
