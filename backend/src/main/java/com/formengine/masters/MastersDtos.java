package com.formengine.masters;

public class MastersDtos {

    public record TribunalDto(Long id, String name, String shortName) {}

    public record BenchDto(Long id, Integer tribunalId, String name, String shortName, String address) {}

    public record ActDto(Long actId, String actName, String abbreviation) {}

    public record SectionDto(Integer sectionId, String sectionNumber, String sectionTitle, Long actId) {}

    public record SubSectionDto(
        Integer subSectionId,
        Integer sectionId,
        String subSectionNumber,
        String subSectionTitle
    ) {}

    public record CaseTypeDto(Long id, String caseTypeName, String shortName) {}

    public record ApplicationTypeDto(Long id, String name, String abbreviation) {}

    public record StateDto(Integer id, String stateCode, String stateName) {}

    public record DistrictDto(Integer id, String districtName, Integer districtCode, String refStateCode) {}

    public record PincodeDto(
        String pincode,
        String stateName,
        String districtName,
        String refStateCode,
        Long refDistrictCode
    ) {}

    public record ActZoneDto(Long zoneId, Long actId, String zoneName, String regionName) {}

    public record DocumentTypeDto(Long id, String docName, String uploadDocName) {}
}
