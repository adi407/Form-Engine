package com.formengine.masters;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import static com.formengine.masters.MastersDtos.*;

/**
 * Masters API — serves tribunal master data for dependent dropdowns in Form Engine.
 *
 * All endpoints are public (no auth required) as they return static reference data.
 *
 * Dependency chain:
 *   Tribunal → Acts → Sections → Sub-Sections
 *   Tribunal → Benches
 *   Tribunal → Case Types
 *   Tribunal → Application Types
 *   Act → Zones
 *   State → Districts
 *   Pincode → State + District (lookup)
 *   Act + Section + CaseType → Document Types
 */
@RestController
@RequestMapping("/api/masters")
@ConditionalOnProperty(name = "app.tribunal.enabled", havingValue = "true")
public class MastersController {

    private final MastersService svc;

    public MastersController(MastersService svc) {
        this.svc = svc;
    }

    // ── Tribunals ─────────────────────────────────────────────────────────────

    @GetMapping("/tribunals")
    public ResponseEntity<List<TribunalDto>> getTribunals() {
        return ResponseEntity.ok(svc.getAllTribunals());
    }

    // ── Benches (depends on Tribunal) ─────────────────────────────────────────

    @GetMapping("/tribunals/{tribunalId}/benches")
    public ResponseEntity<List<BenchDto>> getBenches(@PathVariable Integer tribunalId) {
        return ResponseEntity.ok(svc.getBenchesByTribunal(tribunalId));
    }

    // ── Acts ──────────────────────────────────────────────────────────────────

    @GetMapping("/acts")
    public ResponseEntity<List<ActDto>> getAllActs() {
        return ResponseEntity.ok(svc.getAllActs());
    }

    /** Acts filtered by tribunal (via master_tribunal_acts mapping) */
    @GetMapping("/tribunals/{tribunalId}/acts")
    public ResponseEntity<List<ActDto>> getActsByTribunal(@PathVariable Integer tribunalId) {
        return ResponseEntity.ok(svc.getActsByTribunal(tribunalId));
    }

    // ── Sections (depends on Act) ─────────────────────────────────────────────

    @GetMapping("/acts/{actId}/sections")
    public ResponseEntity<List<SectionDto>> getSections(@PathVariable Long actId) {
        return ResponseEntity.ok(svc.getSectionsByAct(actId));
    }

    // ── Sub-Sections (depends on Section) ────────────────────────────────────

    @GetMapping("/sections/{sectionId}/sub-sections")
    public ResponseEntity<List<SubSectionDto>> getSubSections(@PathVariable Integer sectionId) {
        return ResponseEntity.ok(svc.getSubSectionsBySection(sectionId));
    }

    // ── Case Types ────────────────────────────────────────────────────────────

    @GetMapping("/case-types")
    public ResponseEntity<List<CaseTypeDto>> getAllCaseTypes() {
        return ResponseEntity.ok(svc.getAllCaseTypes());
    }

    @GetMapping("/tribunals/{tribunalId}/case-types")
    public ResponseEntity<List<CaseTypeDto>> getCaseTypesByTribunal(@PathVariable Integer tribunalId) {
        return ResponseEntity.ok(svc.getCaseTypesByTribunal(tribunalId));
    }

    // ── Application Types ─────────────────────────────────────────────────────

    @GetMapping("/application-types")
    public ResponseEntity<List<ApplicationTypeDto>> getAllApplicationTypes() {
        return ResponseEntity.ok(svc.getAllApplicationTypes());
    }

    @GetMapping("/tribunals/{tribunalId}/application-types")
    public ResponseEntity<List<ApplicationTypeDto>> getApplicationTypesByTribunal(@PathVariable Integer tribunalId) {
        return ResponseEntity.ok(svc.getApplicationTypesByTribunal(tribunalId));
    }

    // ── States ────────────────────────────────────────────────────────────────

    @GetMapping("/states")
    public ResponseEntity<List<StateDto>> getAllStates() {
        return ResponseEntity.ok(svc.getAllStates());
    }

    // ── Districts (depends on State) ──────────────────────────────────────────

    @GetMapping("/states/{stateCode}/districts")
    public ResponseEntity<List<DistrictDto>> getDistricts(@PathVariable String stateCode) {
        return ResponseEntity.ok(svc.getDistrictsByState(stateCode));
    }

    // ── Pincode Lookup ────────────────────────────────────────────────────────

    @GetMapping("/pincode/{pincode}")
    public ResponseEntity<List<PincodeDto>> lookupPincode(@PathVariable String pincode) {
        return ResponseEntity.ok(svc.lookupPincode(pincode));
    }

    // ── Act Zones (depends on Act) ────────────────────────────────────────────

    @GetMapping("/acts/{actId}/zones")
    public ResponseEntity<List<ActZoneDto>> getZonesByAct(@PathVariable Long actId) {
        return ResponseEntity.ok(svc.getZonesByAct(actId));
    }

    // ── Document Types ────────────────────────────────────────────────────────

    @GetMapping("/document-types")
    public ResponseEntity<List<DocumentTypeDto>> getAllDocumentTypes() {
        return ResponseEntity.ok(svc.getAllDocumentTypes());
    }

    /**
     * Document types for a given Act + Section + CaseType combo.
     * Used to dynamically load required documents on the filing form.
     */
    @GetMapping("/document-types/by-case")
    public ResponseEntity<List<DocumentTypeDto>> getDocumentTypesByCase(
            @RequestParam Integer actId,
            @RequestParam Integer sectionId,
            @RequestParam Integer caseTypeId) {
        return ResponseEntity.ok(svc.getDocumentTypesByActSectionCaseType(actId, sectionId, caseTypeId));
    }
}
