package com.marketplace.backend.controller;

import com.marketplace.backend.configuration.UserPrincipal;
import com.marketplace.backend.dto.response.common.ResponseAPI;
import com.marketplace.backend.exception.ApplicationException;
import com.marketplace.backend.exception.ErrorCode;
import com.marketplace.backend.service.EvidenceFileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

/** R14 item 3: upload (freelancer) and download (both parties, admin) of content-addressed delivery evidence. */
@RestController
@RequestMapping("/api/v1/contracts/{contractId}/evidence-files")
@RequiredArgsConstructor
public class EvidenceFileController {
    private final EvidenceFileService service;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseAPI<EvidenceFileService.StoredFile> upload(@AuthenticationPrincipal UserPrincipal principal,
                                                              @PathVariable UUID contractId,
                                                              @RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) throw new ApplicationException(ErrorCode.SUBMISSION_EVIDENCE_INVALID, "thiếu tệp");
        byte[] content;
        try {
            content = file.getBytes();
        } catch (IOException e) {
            throw new ApplicationException(ErrorCode.SUBMISSION_EVIDENCE_INVALID, "không đọc được tệp");
        }
        return ResponseAPI.<EvidenceFileService.StoredFile>builder().code(200)
                .data(service.upload(principal.getId(), contractId, file.getOriginalFilename(), file.getContentType(), content)).build();
    }

    @GetMapping("/{sha256}")
    public ResponseEntity<byte[]> download(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID contractId,
                                           @PathVariable String sha256) {
        boolean admin = principal.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        EvidenceFileService.Download file = service.download(principal.getId(), admin, contractId, sha256);
        return ResponseEntity.ok()
                // served as a download only, never rendered inline by the browser
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(file.fileName(), StandardCharsets.UTF_8).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .header("X-Content-SHA256", sha256.toLowerCase(java.util.Locale.ROOT))
                .contentLength(file.content().length)
                .body(file.content());
    }
}
