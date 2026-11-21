package com.marketplace.backend.repository;

import com.marketplace.backend.entity.EvidenceFile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface EvidenceFileRepository extends JpaRepository<EvidenceFile, UUID> {
    Optional<EvidenceFile> findByContractIdAndSha256(UUID contractId, String sha256);

    boolean existsByContractIdAndSha256(UUID contractId, String sha256);
}
