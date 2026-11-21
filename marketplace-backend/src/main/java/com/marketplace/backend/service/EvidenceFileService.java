package com.marketplace.backend.service;

import com.marketplace.backend.entity.EvidenceFile;
import com.marketplace.backend.entity.WorkContract;
import com.marketplace.backend.exception.ApplicationException;
import com.marketplace.backend.exception.ErrorCode;
import com.marketplace.backend.repository.EvidenceFileRepository;
import com.marketplace.backend.repository.WorkContractRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * R14 item 3: content-addressed delivery evidence. The freelancer of a contract uploads a file; it is stored once under the
 * SHA-256 of its bytes, and a submission line references it by that hash (so the on-chain evidence hash covers the content).
 * Both parties may download it and recompute the hash. Only a small allow-list of types is accepted, checked by magic bytes,
 * and the size is capped. Shortcut: no malware scanner is wired in (none is available locally); upgrade before real users.
 */
@Service
@RequiredArgsConstructor
public class EvidenceFileService {

    public static final int MAX_BYTES = 5 * 1024 * 1024;
    private static final Pattern SHA256 = Pattern.compile("[0-9a-f]{64}");
    private static final Pattern SAFE_NAME = Pattern.compile("[^A-Za-z0-9._ -]");
    /** Accepted content types and their leading magic bytes (null: plain text, checked as UTF-8 without control bytes). */
    private static final Map<String, byte[]> TYPES = Map.of(
            "application/pdf", new byte[]{'%', 'P', 'D', 'F'},
            "image/png", new byte[]{(byte) 0x89, 'P', 'N', 'G'},
            "image/jpeg", new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF},
            "application/zip", new byte[]{'P', 'K', 3, 4});

    private final EvidenceFileRepository files;
    private final WorkContractRepository contracts;

    public record StoredFile(String sha256, String fileName, String contentType, long sizeBytes) { }

    public record Download(String fileName, String contentType, byte[] content) { }

    @Transactional
    public StoredFile upload(UUID actorId, UUID contractId, String originalName, String declaredType, byte[] content) {
        WorkContract contract = contracts.findById(contractId)
                .orElseThrow(() -> new ApplicationException(ErrorCode.CONTRACT_SUBMISSION_NOT_FOUND));
        if (!contract.getFreelancerId().equals(actorId)) {
            throw new ApplicationException(ErrorCode.CONTRACT_SUBMISSION_NOT_FOUND);
        }
        if (content == null || content.length == 0 || content.length > MAX_BYTES) {
            throw new ApplicationException(ErrorCode.SUBMISSION_EVIDENCE_INVALID, "tệp rỗng hoặc lớn hơn 5 MB");
        }
        String type = declaredType == null ? "" : declaredType.toLowerCase(Locale.ROOT).split(";")[0].trim();
        if (!acceptable(type, content)) {
            throw new ApplicationException(ErrorCode.SUBMISSION_EVIDENCE_INVALID, "chỉ nhận PDF, PNG, JPEG, ZIP hoặc văn bản");
        }
        String sha = sha256(content);
        EvidenceFile existing = files.findByContractIdAndSha256(contractId, sha).orElse(null);
        if (existing != null) {
            return new StoredFile(sha, existing.getFileName(), existing.getContentType(), existing.getSizeBytes());
        }
        EvidenceFile file = new EvidenceFile();
        file.setContractId(contractId);
        file.setUploaderId(actorId);
        file.setSha256(sha);
        file.setFileName(safeName(originalName));
        file.setContentType(type);
        file.setSizeBytes(content.length);
        file.setContent(content.clone());
        files.saveAndFlush(file);
        return new StoredFile(sha, file.getFileName(), type, content.length);
    }

    @Transactional(readOnly = true)
    public Download download(UUID actorId, boolean admin, UUID contractId, String sha256) {
        WorkContract contract = contracts.findById(contractId)
                .orElseThrow(() -> new ApplicationException(ErrorCode.CONTRACT_SUBMISSION_NOT_FOUND));
        if (!admin && !contract.getClientUserId().equals(actorId) && !contract.getFreelancerId().equals(actorId)) {
            throw new ApplicationException(ErrorCode.CONTRACT_SUBMISSION_NOT_FOUND);
        }
        EvidenceFile file = files.findByContractIdAndSha256(contractId, normalize(sha256))
                .orElseThrow(() -> new ApplicationException(ErrorCode.CONTRACT_SUBMISSION_NOT_FOUND));
        return new Download(file.getFileName(), file.getContentType(), file.getContent());
    }

    /** Submission validation: a referenced hash must be a file uploaded for this contract. */
    public boolean exists(UUID contractId, String sha256) {
        return sha256 != null && SHA256.matcher(sha256).matches() && files.existsByContractIdAndSha256(contractId, sha256);
    }

    public static String sha256(byte[] content) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(content));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    static boolean acceptable(String type, byte[] content) {
        if ("text/plain".equals(type)) {
            for (byte b : content) {
                if (b >= 0 && b < 0x20 && b != '\n' && b != '\r' && b != '\t') return false;
            }
            return true;
        }
        byte[] magic = TYPES.get(type);
        if (magic == null || content.length < magic.length) return false;
        for (int i = 0; i < magic.length; i++) {
            if (content[i] != magic[i]) return false;
        }
        return true;
    }

    private static String normalize(String sha256) {
        String value = sha256 == null ? "" : sha256.trim().toLowerCase(Locale.ROOT);
        if (!SHA256.matcher(value).matches()) {
            throw new ApplicationException(ErrorCode.SUBMISSION_EVIDENCE_INVALID, "mã SHA-256 không hợp lệ");
        }
        return value;
    }

    private static String safeName(String name) {
        String base = name == null ? "" : name.replace('\\', '/');
        base = base.substring(base.lastIndexOf('/') + 1);
        base = SAFE_NAME.matcher(base).replaceAll("_").trim();
        if (base.isEmpty()) base = "evidence";
        return base.length() > 200 ? base.substring(base.length() - 200) : base;
    }
}
