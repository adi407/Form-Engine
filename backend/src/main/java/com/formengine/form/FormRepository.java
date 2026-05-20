package com.formengine.form;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;
import java.util.UUID;

public interface FormRepository extends JpaRepository<Form, UUID>, JpaSpecificationExecutor<Form> {
    Optional<Form> findBySlug(String slug);
    Optional<Form> findBySlugAndStatus(String slug, Form.Status status);
    Page<Form> findAllByOrderByCreatedAtDesc(Pageable pageable);
    boolean existsBySlug(String slug);
}
