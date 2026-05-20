package com.formengine.common;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiError(
        String error,
        String field,
        int status
) {
    public static ApiError of(String error, int status) {
        return new ApiError(error, null, status);
    }

    public static ApiError of(String error, String field, int status) {
        return new ApiError(error, field, status);
    }
}
