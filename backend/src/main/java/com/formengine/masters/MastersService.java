package com.formengine.masters;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.List;

import static com.formengine.masters.MastersDtos.*;

@Service
@ConditionalOnProperty(name = "app.tribunal.enabled", havingValue = "true")
public class MastersService {

    private final JdbcTemplate jdbc;

    public MastersService(@Qualifier("tribunalJdbc") JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // ── Tribunals ─────────────────────────────────────────────────────────────

    public List<TribunalDto> getAllTribunals() {
        return jdbc.query(
            "SELECT id, name, short_name FROM master_tribunals ORDER BY name",
            (rs, i) -> new TribunalDto(rs.getLong("id"), rs.getString("name"), rs.getString("short_name"))
        );
    }

    // ── Benches ───────────────────────────────────────────────────────────────

    public List<BenchDto> getBenchesByTribunal(Integer tribunalId) {
        return jdbc.query(
            "SELECT id, tribunal_id, name, short_name, address FROM master_benches WHERE tribunal_id = ? ORDER BY name",
            (rs, i) -> new BenchDto(
                rs.getLong("id"), rs.getInt("tribunal_id"),
                rs.getString("name"), rs.getString("short_name"),
                rs.getString("address")
            ),
            tribunalId
        );
    }

    // ── Acts ──────────────────────────────────────────────────────────────────

    public List<ActDto> getAllActs() {
        return jdbc.query(
            "SELECT act_id, act_name, abbreviation FROM master_acts WHERE is_active = true ORDER BY act_name",
            (rs, i) -> new ActDto(rs.getLong("act_id"), rs.getString("act_name"), rs.getString("abbreviation"))
        );
    }

    /** Acts available for a specific tribunal (via master_tribunal_acts mapping). */
    public List<ActDto> getActsByTribunal(Integer tribunalId) {
        return jdbc.query(
            """
            SELECT DISTINCT ma.act_id, ma.act_name, ma.abbreviation
              FROM master_tribunal_acts mta
              JOIN master_acts ma ON ma.act_id = mta.act_id
             WHERE mta.tribunal_id = ?
               AND ma.is_active = true
             ORDER BY ma.act_name
            """,
            (rs, i) -> new ActDto(rs.getLong("act_id"), rs.getString("act_name"), rs.getString("abbreviation")),
            tribunalId
        );
    }

    // ── Sections ──────────────────────────────────────────────────────────────

    public List<SectionDto> getSectionsByAct(Long actId) {
        return jdbc.query(
            """
            SELECT section_id, section_number, section_title, act_id
              FROM master_sections
             WHERE act_id = ? AND is_active = true
             ORDER BY section_id
            """,
            (rs, i) -> new SectionDto(
                rs.getInt("section_id"), rs.getString("section_number"),
                rs.getString("section_title"), rs.getLong("act_id")
            ),
            actId
        );
    }

    // ── Sub-Sections ──────────────────────────────────────────────────────────

    public List<SubSectionDto> getSubSectionsBySection(Integer sectionId) {
        return jdbc.query(
            """
            SELECT sub_section_id, section_id, sub_section_number, sub_section_title
              FROM master_sub_sections
             WHERE section_id = ? AND is_active = true
             ORDER BY sub_section_id
            """,
            (rs, i) -> new SubSectionDto(
                rs.getInt("sub_section_id"), rs.getInt("section_id"),
                rs.getString("sub_section_number"), rs.getString("sub_section_title")
            ),
            sectionId
        );
    }

    // ── Case Types ────────────────────────────────────────────────────────────

    public List<CaseTypeDto> getAllCaseTypes() {
        return jdbc.query(
            "SELECT id, case_type_name, short_name FROM master_case_type ORDER BY case_type_name",
            (rs, i) -> new CaseTypeDto(rs.getLong("id"), rs.getString("case_type_name"), rs.getString("short_name"))
        );
    }

    /** Case types available for a specific tribunal (from acts_sections_casetype mapping). */
    public List<CaseTypeDto> getCaseTypesByTribunal(Integer tribunalId) {
        return jdbc.query(
            """
            SELECT DISTINCT mc.id, mc.case_type_name, mc.short_name
              FROM master_tribunal_acts_sections_casetype mtasc
              JOIN master_case_type mc ON mc.id = mtasc.case_type_id
             WHERE mtasc.tribunal_id = ?
             ORDER BY mc.case_type_name
            """,
            (rs, i) -> new CaseTypeDto(rs.getLong("id"), rs.getString("case_type_name"), rs.getString("short_name")),
            tribunalId
        );
    }

    // ── Application Types ─────────────────────────────────────────────────────

    public List<ApplicationTypeDto> getAllApplicationTypes() {
        return jdbc.query(
            "SELECT id, name, abbreviation FROM master_application_type ORDER BY name",
            (rs, i) -> new ApplicationTypeDto(rs.getLong("id"), rs.getString("name"), rs.getString("abbreviation"))
        );
    }

    public List<ApplicationTypeDto> getApplicationTypesByTribunal(Integer tribunalId) {
        return jdbc.query(
            "SELECT id, name, abbreviation FROM master_application_type WHERE tribunal_id = ? ORDER BY name",
            (rs, i) -> new ApplicationTypeDto(rs.getLong("id"), rs.getString("name"), rs.getString("abbreviation")),
            tribunalId
        );
    }

    // ── States ────────────────────────────────────────────────────────────────

    public List<StateDto> getAllStates() {
        return jdbc.query(
            "SELECT id, state_code, state_name FROM master_states WHERE is_active = true ORDER BY state_name",
            (rs, i) -> new StateDto(rs.getInt("id"), rs.getString("state_code"), rs.getString("state_name"))
        );
    }

    // ── Districts ─────────────────────────────────────────────────────────────

    public List<DistrictDto> getDistrictsByState(String stateCode) {
        return jdbc.query(
            """
            SELECT id, district_name, district_code, ref_state_code
              FROM master_districts
             WHERE ref_state_code = ? AND is_active = true
             ORDER BY district_name
            """,
            (rs, i) -> new DistrictDto(
                rs.getInt("id"), rs.getString("district_name"),
                rs.getInt("district_code"), rs.getString("ref_state_code")
            ),
            stateCode
        );
    }

    // ── Pincode Lookup ────────────────────────────────────────────────────────

    public List<PincodeDto> lookupPincode(String pincode) {
        return jdbc.query(
            """
            SELECT pincode, state_name, district_name, ref_state_code, ref_district_code
              FROM master_pincode
             WHERE pincode = ? AND is_active = true
             LIMIT 1
            """,
            (rs, i) -> new PincodeDto(
                rs.getString("pincode"), rs.getString("state_name"),
                rs.getString("district_name"), rs.getString("ref_state_code"),
                rs.getLong("ref_district_code")
            ),
            pincode
        );
    }

    // ── Act Zones ─────────────────────────────────────────────────────────────

    public List<ActZoneDto> getZonesByAct(Long actId) {
        return jdbc.query(
            """
            SELECT zone_id, act_id, zone_name, region_name
              FROM master_act_zone
             WHERE act_id = ? AND is_active = true
             ORDER BY zone_name
            """,
            (rs, i) -> new ActZoneDto(
                rs.getLong("zone_id"), rs.getLong("act_id"),
                rs.getString("zone_name"), rs.getString("region_name")
            ),
            actId
        );
    }

    // ── Document Types ────────────────────────────────────────────────────────

    public List<DocumentTypeDto> getAllDocumentTypes() {
        return jdbc.query(
            "SELECT id, doc_name, upload_doc_name FROM master_document_types WHERE is_active = true ORDER BY doc_name",
            (rs, i) -> new DocumentTypeDto(rs.getLong("id"), rs.getString("doc_name"), rs.getString("upload_doc_name"))
        );
    }

    /** Document types for a specific Act + Section + CaseType combination. */
    public List<DocumentTypeDto> getDocumentTypesByActSectionCaseType(
            Integer actId, Integer sectionId, Integer caseTypeId) {
        return jdbc.query(
            """
            SELECT DISTINCT mdt.id, mdt.doc_name, mdt.upload_doc_name
              FROM master_tribunal_acts_sections_casetype_doctype mtascd
              JOIN master_document_types mdt ON mdt.id = mtascd.doc_type_id
             WHERE mtascd.act_id = ?
               AND mtascd.section_id = ?
               AND mtascd.case_type_id = ?
               AND mdt.is_active = true
             ORDER BY mdt.doc_name
            """,
            (rs, i) -> new DocumentTypeDto(rs.getLong("id"), rs.getString("doc_name"), rs.getString("upload_doc_name")),
            actId, sectionId, caseTypeId
        );
    }
}
