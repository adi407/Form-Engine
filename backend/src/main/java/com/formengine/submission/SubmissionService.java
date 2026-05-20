package com.formengine.submission;

import com.formengine.auth.User;
import com.formengine.auth.UserRepository;
import com.formengine.form.Form;
import com.formengine.form.FormRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
@Transactional
public class SubmissionService {

    private final SubmissionRepository submissionRepository;
    private final FormRepository formRepository;
    private final UserRepository userRepository;

    public SubmissionService(
            SubmissionRepository submissionRepository,
            FormRepository formRepository,
            UserRepository userRepository
    ) {
        this.submissionRepository = submissionRepository;
        this.formRepository = formRepository;
        this.userRepository = userRepository;
    }

    public SubmissionDtos.SubmissionResponse submit(
            UUID formId,
            SubmissionDtos.SubmitRequest request,
            String submitterEmail
    ) {
        Form form = formRepository.findById(formId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Form not found: " + formId));

        if (form.getStatus() != Form.Status.PUBLISHED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Form is not published");
        }

        FormSubmission submission = new FormSubmission();
        submission.setForm(form);
        submission.setData(request.data());

        if (submitterEmail != null) {
            userRepository.findByEmail(submitterEmail).ifPresent(submission::setSubmittedBy);
        }

        return toResponse(submissionRepository.save(submission));
    }

    @Transactional(readOnly = true)
    public Page<SubmissionDtos.SubmissionResponse> findByForm(UUID formId, Pageable pageable) {
        if (!formRepository.existsById(formId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Form not found: " + formId);
        }
        return submissionRepository.findByFormIdOrderBySubmittedAtDesc(formId, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public SubmissionDtos.SubmissionResponse findById(UUID formId, UUID submissionId) {
        return toResponse(
                submissionRepository.findByIdAndFormId(submissionId, formId)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                                "Submission not found"))
        );
    }

    public SubmissionDtos.SubmissionResponse updateStatus(
            UUID submissionId,
            SubmissionDtos.UpdateStatusRequest request
    ) {
        FormSubmission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Submission not found: " + submissionId));
        submission.setStatus(request.status());
        return toResponse(submissionRepository.save(submission));
    }

    // ── Helpers ──────────────────────────────────────────────
    private SubmissionDtos.SubmissionResponse toResponse(FormSubmission s) {
        return new SubmissionDtos.SubmissionResponse(
                s.getId(),
                s.getForm().getId(),
                s.getSubmittedBy() != null ? s.getSubmittedBy().getEmail() : null,
                s.getData(),
                s.getStatus().name(),
                s.getSubmittedAt()
        );
    }
}
