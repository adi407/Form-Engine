package com.formengine.field;

import com.formengine.form.Form;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "field_options_cache")
public class FieldOptionsCache {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "form_id", nullable = false)
    private Form form;

    @Column(name = "field_id", nullable = false)
    private String fieldId;

    @Column(name = "depends_on_value")
    private String dependsOnValue;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    private List<Map<String, Object>> options;

    @Column(name = "cached_at", nullable = false)
    private Instant cachedAt = Instant.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public Form getForm() { return form; }
    public void setForm(Form form) { this.form = form; }

    public String getFieldId() { return fieldId; }
    public void setFieldId(String fieldId) { this.fieldId = fieldId; }

    public String getDependsOnValue() { return dependsOnValue; }
    public void setDependsOnValue(String dependsOnValue) { this.dependsOnValue = dependsOnValue; }

    public List<Map<String, Object>> getOptions() { return options; }
    public void setOptions(List<Map<String, Object>> options) { this.options = options; }

    public Instant getCachedAt() { return cachedAt; }
    public void setCachedAt(Instant cachedAt) { this.cachedAt = cachedAt; }
}
