package com.formengine.field;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface FieldOptionsCacheRepository extends JpaRepository<FieldOptionsCache, UUID> {

    Optional<FieldOptionsCache> findByFormIdAndFieldIdAndDependsOnValue(
            UUID formId, String fieldId, String dependsOnValue);

    Optional<FieldOptionsCache> findByFormIdAndFieldIdAndDependsOnValueIsNull(
            UUID formId, String fieldId);

    @Modifying
    @Query("DELETE FROM FieldOptionsCache c WHERE c.form.id = :formId AND c.fieldId = :fieldId")
    void deleteByFormIdAndFieldId(UUID formId, String fieldId);
}
