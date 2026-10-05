# TribunalDB — Data Dictionary
> Auto-generated from live PostgreSQL schema on 2026-06-10
> Database: `tribunalDB` | Host: `localhost:5432`

---

## 1. Master Data Hierarchy

```
master_tribunals  (3 rows)
  └── master_benches              (13 rows)  — Bench locations per tribunal
  └── master_tribunal_acts        (14 rows)  — Acts available per tribunal
      └── master_acts             (9 rows)
          └── master_sections     (43 rows)  — Sections under each Act
              └── master_sub_sections (4 rows)  — Sub-sections under each Section
          └── master_act_zone     (72 rows)  — Geographic zones per Act
  └── master_tribunal_case_types  — Case types available per tribunal
      └── master_case_type        (11 rows)
  └── master_application_type     (41 rows)
  └── master_tribunal_acts_sections          (70 rows)  — Valid Act+Section combos per tribunal
  └── master_tribunal_acts_sections_casetype (189 rows) — Valid Act+Section+CaseType combos
  └── master_tribunal_acts_sections_casetype_doctype (13,293 rows) — Required documents

master_states   (38 rows)
  └── master_districts (755 rows)  — Districts per State
      └── master_pincode (157,126 rows)  — Pincode → State + District

master_checklist     (496 rows)  — Document checklist per Act+Section+CaseType
master_document_types (82 rows) — Available document types

master_gender        (3 rows)
master_title         (4 rows)
master_nationality   (2 rows)
master_applicant_type
master_advocate_type
master_relation_types
```

---

## 2. API Endpoints (Form Engine Masters API)

All endpoints: `GET http://localhost:8080/api/masters/...` (Public — no auth required)

| Endpoint | Description | Dependent On |
|----------|-------------|--------------|
| `GET /tribunals` | All tribunals | — |
| `GET /tribunals/{id}/benches` | Benches for tribunal | tribunal |
| `GET /tribunals/{id}/acts` | Acts for tribunal | tribunal |
| `GET /tribunals/{id}/case-types` | Case types for tribunal | tribunal |
| `GET /tribunals/{id}/application-types` | Application types for tribunal | tribunal |
| `GET /acts` | All active acts | — |
| `GET /acts/{actId}/sections` | Sections under act | act |
| `GET /acts/{actId}/zones` | Geographic zones under act | act |
| `GET /sections/{sectionId}/sub-sections` | Sub-sections under section | section |
| `GET /states` | All active states | — |
| `GET /states/{stateCode}/districts` | Districts in state | state |
| `GET /pincode/{pincode}` | Lookup state + district | — |
| `GET /case-types` | All case types | — |
| `GET /application-types` | All application types | — |
| `GET /document-types` | All document types | — |
| `GET /document-types/by-case?actId=&sectionId=&caseTypeId=` | Docs for filing | act+section+caseType |

---

## 3. Table Details

---

### 3.1 `master_tribunals`
**Purpose:** Root master — the three legal bodies that use this system.
**Rows:** 3

| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint PK | |
| `name` | varchar(100) | Full name |
| `short_name` | varchar(5) | Abbreviation |

**Data:**
| id | name | short_name |
|----|------|-----------|
| 1 | Appellate Tribunal | AT |
| 2 | Adjudicating Authority PMLA | AA |
| 3 | Competent Authority | CA |

---

### 3.2 `master_acts`
**Purpose:** Central Acts under which cases are filed.
**Rows:** 9

| Column | Type | Notes |
|--------|------|-------|
| `act_id` | bigint PK | |
| `act_name` | varchar(100) | Full act name |
| `abbreviation` | varchar(10) | Short code |
| `is_active` | boolean | Filter by this |
| `ca_applicable` | boolean | Applicable to CA (Competent Authority) |
| `aa_applicable` | boolean | Applicable to AA (Adjudicating Authority) |
| `at_applicable` | boolean | Applicable to AT (Appellate Tribunal) |

**Data (all active):**
| act_id | abbreviation | act_name |
|--------|-------------|---------|
| 1 | SAFEMA | Smugglers and Foreign Exchange Manipulators (Forfeiture of Property) Act, 1976 |
| 2 | PMLA | Prevention of Money Laundering Act, 2002 |
| 3 | PBPTA | The Prohibition of Benami Property Transactions Act, 1988 |
| 4 | NDPSA | The Narcotic Drugs and Psychotropic Substances Act, 1985 |
| 5 | FEMA | The Foreign Exchange Management Act, 1999 |
| 6 | PITNDPSA | Prevention of Illicit Traffic in Narcotics Drugs and Psychotropic Substances Act, 1988 |
| 7 | COFEPOSA | Conservation of Foreign Exchange and Prevention of Smuggling Activities Act, 1974 |
| 8 | FERA | Foreign Exchange Regulation Act, 1973 |
| 9 | CUSTOMS | The Customs Act, 1962 |

**Referenced by:** `master_sections`, `master_tribunal_acts`, `master_act_zone`, `master_tribunal_acts_sections`, `master_checklist`

---

### 3.3 `master_sections`
**Purpose:** Sections within each Act. Drives Section dropdown dependent on Act.
**Rows:** 43 (active)
**FK:** `act_id → master_acts.act_id`

| Column | Type | Notes |
|--------|------|-------|
| `section_id` | integer PK | |
| `section_number` | varchar(15) | e.g. "3", "5(2)", "17(4)" |
| `section_title` | varchar(30) | May be empty |
| `act_id` | bigint FK | Links to master_acts |
| `is_active` | boolean | Filter by this |

**Dependency chain:** Tribunal → Act → **Section**

---

### 3.4 `master_sub_sections`
**Purpose:** Sub-sections under Sections (e.g. "8(3) or 8(6)").
**Rows:** 4
**FK:** `section_id → master_sections.section_id` (CASCADE)

| Column | Type | Notes |
|--------|------|-------|
| `sub_section_id` | integer PK (sequence) | |
| `section_id` | integer FK | |
| `sub_section_number` | varchar(15) | |
| `sub_section_title` | varchar(100) | Descriptive text |
| `amount_of_fine_imposed` | varchar(100) | Optional fine amount |
| `is_active` | boolean | |

---

### 3.5 `master_benches`
**Purpose:** Physical bench/location for each tribunal.
**Rows:** 13
**FK:** `tribunal_id → master_tribunals.id`

| Column | Type | Notes |
|--------|------|-------|
| `id` | integer PK | |
| `tribunal_id` | integer FK | |
| `name` | varchar(30) | City name |
| `short_name` | varchar(5) | DEL, MUM, etc. |
| `address` | text | Full address |
| `scrutiny_levels` | integer | Number of scrutiny levels |

**Dependency:** Tribunal → **Bench**

---

### 3.6 `master_case_type`
**Purpose:** Types of cases that can be filed.
**Rows:** 11

| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint PK | |
| `case_type_name` | varchar(255) | Full name |
| `short_name` | varchar(255) | Abbreviation |
| `aa_applicable` | boolean | |
| `at_applicable` | boolean | |
| `ca_applicable` | boolean | |

**All case types:**
| id | case_type_name | short_name |
|----|---------------|-----------|
| 1 | PAO Filing | PAO |
| 2 | Original Complaint | OC |
| 3 | Original Application | OA |
| 4 | Application | — |
| 5 | Appeal | FPA |
| 6 | Filing of Reference | FR |
| 7 | Freezing Order | FO |
| 8 | Detention Order | DO |
| 9 | Revocation order | RO |
| 10 | Confirmation Order | CO |
| 11 | Conviction Order | CON |

---

### 3.7 `master_application_type`
**Purpose:** Types of applications (misc filings).
**Rows:** 41
**FK:** `tribunal_id → master_tribunals.id`

| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint PK | |
| `name` | varchar | Full name |
| `abbreviation` | varchar | Short code |
| `tribunal_id` | integer FK | NULL = all tribunals |

---

### 3.8 `master_tribunal_acts`
**Purpose:** Many-to-many mapping — which acts are enabled per tribunal.
**Rows:** 14

| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint PK | |
| `tribunal_id` | bigint FK | |
| `act_id` | bigint FK | |

**Used by API:** `GET /tribunals/{id}/acts`

---

### 3.9 `master_tribunal_acts_sections`
**Purpose:** Valid Act+Section combinations per tribunal (pre-computed join).
**Rows:** 70
**FKs:** tribunal_id, act_id, section_id

| Column | Type | Notes |
|--------|------|-------|
| `id` | integer PK | |
| `tribunal_id` | integer FK | |
| `tribunal_abbreviation` | varchar(5) | Denormalized |
| `act_id` | integer FK | |
| `act_abbreviation` | varchar(10) | Denormalized |
| `section_id` | integer FK | |
| `section_number` | varchar(15) | Denormalized |
| `tribunal_name` | varchar(100) | Denormalized |
| `act_name` | varchar(100) | Denormalized |

---

### 3.10 `master_tribunal_acts_sections_casetype`
**Purpose:** Valid Act+Section+CaseType combinations per tribunal.
**Rows:** 189
**FKs:** tribunal_id, act_id, section_id, case_type_id

---

### 3.11 `master_tribunal_acts_sections_casetype_doctype`
**Purpose:** Required documents for each Act+Section+CaseType filing.
**Rows:** 13,293
**FKs:** tribunal_id, act_id, section_id, case_type_id, doc_type_id

**Used by API:** `GET /document-types/by-case?actId=&sectionId=&caseTypeId=`

---

### 3.12 `master_act_zone`
**Purpose:** Geographical zones under each Act for jurisdiction routing.
**Rows:** 72
**FK:** `act_id → master_acts.act_id`

| Column | Type | Notes |
|--------|------|-------|
| `zone_id` | bigint PK (GENERATED) | |
| `act_id` | bigint FK | |
| `zone_name` | varchar(100) | Zone name |
| `region_name` | varchar(100) | Region name |
| `is_active` | boolean | |

**Dependency:** Act → **Zone**

---

### 3.13 `master_states`
**Purpose:** Indian states and UTs.
**Rows:** 38
**FK:** `ref_country_code → master_country_codes`

| Column | Type | Notes |
|--------|------|-------|
| `id` | integer PK | |
| `state_code` | varchar(2) UK | 2-char code (DL, MH, etc.) |
| `state_name` | varchar(150) | Full name |
| `state_num_code` | integer UK | Numeric code |
| `ref_country_code` | varchar(3) FK | Default: IND |

---

### 3.14 `master_districts`
**Purpose:** Districts per state. 755 districts.
**FK:** `ref_state_code → master_states.state_code`

| Column | Type | Notes |
|--------|------|-------|
| `id` | integer | |
| `district_code` | integer PK | |
| `district_name` | varchar(150) | |
| `ref_state_code` | varchar(2) FK | |
| `ref_r_bench_code` | varchar(5) | Regional bench code |

**Dependency:** State → **District**

---

### 3.15 `master_pincode`
**Purpose:** 157,126 pincodes with state/district lookup (India Post data).

| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint PK | |
| `pincode` | varchar(10) | 6-digit code |
| `state_name` | varchar(200) | Denormalized |
| `district_name` | varchar(200) | Denormalized |
| `ref_state_code` | varchar(5) | |
| `ref_district_code` | bigint | |
| `latitude` | varchar(100) | GPS |
| `longitude` | varchar(100) | GPS |

**Used by API:** `GET /pincode/{pincode}` → returns state + district

---

### 3.16 `master_document_types`
**Purpose:** 82 document types (petition copy, ID proof, fee receipt, etc.)
**Rows:** 82

| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint PK | |
| `doc_name` | varchar(255) | Display name |
| `upload_doc_name` | varchar(255) | File upload label |
| `is_active` | boolean | |
| `ca_applicable` | boolean | |
| `aa_applicable` | boolean | |
| `at_applicable` | boolean | |

---

### 3.17 `master_checklist`
**Purpose:** Document checklist items per Act+Section+CaseType for scrutiny.
**Rows:** 496

| Column | Type | Notes |
|--------|------|-------|
| `id` | PK | |
| `tribunal_id` | FK | |
| `act_id` | FK | |
| `section_id` | FK | |
| `case_type_id` | FK | |
| `doc_name` | varchar | Document name required |
| `is_mandatory` | boolean | Mandatory vs optional |

---

## 4. Dependency Graph for Form Engine Dropdowns

```
[Tribunal]
    │
    ├── [Bench]                    ← api: /tribunals/{{tribunalId}}/benches
    ├── [Acts]                     ← api: /tribunals/{{tribunalId}}/acts
    │     └── [Sections]           ← api: /acts/{{actId}}/sections
    │           └── [Sub-Sections] ← api: /sections/{{sectionId}}/sub-sections
    │           └── [Sub-Sections] ← api: /sections/{{sectionId}}/sub-sections
    │     └── [Zones]              ← api: /acts/{{actId}}/zones
    ├── [Case Types]               ← api: /tribunals/{{tribunalId}}/case-types
    └── [Application Types]        ← api: /tribunals/{{tribunalId}}/application-types

[State]
    └── [District]                 ← api: /states/{{stateCode}}/districts

[Pincode]
    └── Lookup → State + District  ← api: /pincode/{{pincode}}

[Act] + [Section] + [Case Type]
    └── [Required Documents]       ← api: /document-types/by-case?actId=&sectionId=&caseTypeId=
```

---

## 5. Suggested Form Engine Implementations

These are 6 real-world test cases that exercise different Form Engine features:

### ✅ Implemented
| # | Form | Features Tested |
|---|------|----------------|
| 1 | **Case Filing Form** | 4-level cascade dropdown, API options, State→District, visibleWhenGroups |
| 2 | **Defendant Details** | Toggle (Individual/Org), readonly conditions, hidden fields, P/R flags |

### 🔜 Suggested Next

| # | Form | Features Tested |
|---|------|----------------|
| 3 | **Document Upload Checklist** | Dynamic checklist by Act+Section+CaseType; file upload fields; required/optional doc rules |
| 4 | **Advocate Registration** | Multi-step wizard; bar council number validation; conditional fields by advocate type; cross-field validation |
| 5 | **Case Hearing Scheduler** | Date + time fields; calculated fields (hearing duration); bench + judge dependent dropdown; slider for priority |
| 6 | **Pincode Auto-fill Address** | Text field (pincode) → API call → `set_value` effect to populate State and District |
| 7 | **Miscellaneous Application** | Application Type → show/hide different sub-forms (tabs/accordion layout) |
| 8 | **Case Status Tracker** | Read-only rendered form from submitted data; readonly conditions on all fields |

---

## 6. Form Schema Pattern (optionsSource syntax)

```json
{
  "id": "sectionId",
  "type": "select",
  "label": "Section",
  "optionsSource": {
    "type": "dependent",
    "url": "http://localhost:8080/api/masters/acts/{{actId}}/sections",
    "labelKey": "sectionNumber",
    "valueKey": "sectionId",
    "parentFieldId": "actId"
  },
  "visibleWhenGroups": [
    [{ "field": "actId", "operator": "is_not_empty", "effect": "show" }]
  ]
}
```

**Rule:** The `{{fieldId}}` in `url` must match the parent field's `id` exactly — the select component uses it to watch value changes.

---

## 7. Key Relationships Summary

| Child Table | Parent Table | FK Column | Cardinality |
|------------|--------------|-----------|-------------|
| master_sections | master_acts | act_id | N:1 |
| master_sub_sections | master_sections | section_id | N:1 |
| master_benches | master_tribunals | tribunal_id | N:1 |
| master_tribunal_acts | master_tribunals | tribunal_id | N:1 |
| master_tribunal_acts | master_acts | act_id | N:1 |
| master_tribunal_acts_sections | master_tribunals | tribunal_id | N:1 |
| master_tribunal_acts_sections | master_acts | act_id | N:1 |
| master_tribunal_acts_sections | master_sections | section_id | N:1 |
| master_tribunal_acts_sections_casetype | all above + master_case_type | — | N:1 |
| master_tribunal_acts_sections_casetype_doctype | all above + master_document_types | — | N:1 |
| master_tribunal_case_types | master_tribunals | tribunal_id | N:1 |
| master_tribunal_case_types | master_case_type | case_type | N:1 |
| master_districts | master_states | ref_state_code | N:1 |
| master_act_zone | master_acts | act_id | N:1 |
| master_application_type | master_tribunals | tribunal_id | N:1 (NULL=global) |
