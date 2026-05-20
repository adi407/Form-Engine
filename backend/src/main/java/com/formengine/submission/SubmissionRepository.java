package com.formengine.submission;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface SubmissionRepository extends JpaRepository<FormSubmission, UUID> {
    Page<FormSubmission> findByFormIdOrderBySubmittedAtDesc(UUID formId, Pageable pageable);
    Optional<FormSubmission> findByIdAndFormId(UUID id, UUID formId);
}
