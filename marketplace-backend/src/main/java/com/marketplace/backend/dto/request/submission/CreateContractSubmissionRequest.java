package com.marketplace.backend.dto.request.submission;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.List;
import java.util.UUID;

@Getter
@Setter
public class CreateContractSubmissionRequest {
    @NotBlank
    @Size(max = 10000)
    private String summary;

    @Valid
    @Size(max = 10)
    private List<DeliverableInput> deliverables = List.of();

    @Valid
    @Size(max = 20)
    private List<CriterionInput> acceptanceEvidence = List.of();

    @Getter
    @Setter
    public static class DeliverableInput {
        @NotNull
        private UUID requirementId;
        @NotBlank
        @Size(max = 2048)
        private String url;
        @Size(max = 2000)
        private String description;
        /** R14 item 3: SHA-256 of an evidence file uploaded for this contract; omitted from the payload hash when absent. */
        @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
        @jakarta.validation.constraints.Pattern(regexp = "[0-9a-f]{64}")
        private String contentSha256;
    }

    @Getter
    @Setter
    public static class CriterionInput {
        @NotNull
        private UUID criterionId;
        @Size(max = 2048)
        private String url;
        @Size(max = 2000)
        private String note;
        @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
        @jakarta.validation.constraints.Pattern(regexp = "[0-9a-f]{64}")
        private String contentSha256;
    }
}
