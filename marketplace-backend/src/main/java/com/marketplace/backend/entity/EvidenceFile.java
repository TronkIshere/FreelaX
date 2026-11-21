package com.marketplace.backend.entity;

import com.marketplace.backend.entity.common.AbstractEntity;
import jakarta.persistence.Basic;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

/** R14 item 3 (V11): a delivery evidence file stored once per contract under the SHA-256 of its own bytes. */
@Getter
@Setter
@Entity
@Table(name = "evidence_files",
        uniqueConstraints = @UniqueConstraint(name = "uk_evidence_file_contract_sha", columnNames = {"contract_id", "sha256"}))
public class EvidenceFile extends AbstractEntity<UUID> {

    @Column(name = "contract_id", nullable = false)
    private UUID contractId;

    @Column(name = "uploader_id", nullable = false)
    private UUID uploaderId;

    @Column(name = "sha256", nullable = false, length = 64, columnDefinition = "char(64)")
    private String sha256;

    @Column(name = "file_name", nullable = false)
    private String fileName;

    @Column(name = "content_type", nullable = false, length = 100)
    private String contentType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Lob
    @Basic(fetch = FetchType.LAZY)
    @Column(name = "content", nullable = false, columnDefinition = "longblob")
    private byte[] content;
}
