package com.marketplace.backend.service;

import com.marketplace.backend.entity.EvidenceFile;
import com.marketplace.backend.entity.WorkContract;
import com.marketplace.backend.exception.ApplicationException;
import com.marketplace.backend.repository.EvidenceFileRepository;
import com.marketplace.backend.repository.WorkContractRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** R14 item 3: content-addressed evidence files. */
class EvidenceFileServiceTest {

    private final EvidenceFileRepository files = mock(EvidenceFileRepository.class);
    private final WorkContractRepository contracts = mock(WorkContractRepository.class);
    private final EvidenceFileService service = new EvidenceFileService(files, contracts);
    private final WorkContract contract = new WorkContract();
    private static final byte[] PDF = "%PDF-1.7 delivered work".getBytes(StandardCharsets.US_ASCII);

    @BeforeEach
    void setUp() {
        contract.setId(UUID.randomUUID());
        contract.setClientUserId(UUID.randomUUID());
        contract.setFreelancerId(UUID.randomUUID());
        when(contracts.findById(contract.getId())).thenReturn(Optional.of(contract));
        when(files.findByContractIdAndSha256(any(), any())).thenReturn(Optional.empty());
    }

    @Test
    void theFreelancerUploadsAFileStoredUnderTheHashOfItsBytes() {
        var stored = service.upload(contract.getFreelancerId(), contract.getId(), "../../etc/report?.pdf", "application/pdf", PDF);
        assertThat(stored.sha256()).isEqualTo(EvidenceFileService.sha256(PDF)).hasSize(64);
        assertThat(stored.fileName()).isEqualTo("report_.pdf");
        verify(files).saveAndFlush(any(EvidenceFile.class));
    }

    @Test
    void onlyTheFreelancerUploadsAndOnlyAllowedTypesWithMatchingBytesWithinTheCap() {
        assertThatThrownBy(() -> service.upload(contract.getClientUserId(), contract.getId(), "a.pdf", "application/pdf", PDF))
                .isInstanceOf(ApplicationException.class);
        assertThatThrownBy(() -> service.upload(contract.getFreelancerId(), contract.getId(), "a.html", "text/html", "<script>".getBytes()))
                .isInstanceOf(ApplicationException.class);
        assertThatThrownBy(() -> service.upload(contract.getFreelancerId(), contract.getId(), "a.pdf", "application/pdf", "MZ not a pdf".getBytes()))
                .isInstanceOf(ApplicationException.class);
        assertThatThrownBy(() -> service.upload(contract.getFreelancerId(), contract.getId(), "a.txt", "text/plain", new byte[]{'o', 'k', 0}))
                .isInstanceOf(ApplicationException.class);
        assertThatThrownBy(() -> service.upload(contract.getFreelancerId(), contract.getId(), "big.pdf", "application/pdf",
                new byte[EvidenceFileService.MAX_BYTES + 1])).isInstanceOf(ApplicationException.class);
        verify(files, never()).saveAndFlush(any());
    }

    @Test
    void aSecondUploadOfTheSameBytesIsTheSameFile() {
        EvidenceFile existing = new EvidenceFile();
        existing.setFileName("first.pdf");
        existing.setContentType("application/pdf");
        existing.setSizeBytes(PDF.length);
        when(files.findByContractIdAndSha256(contract.getId(), EvidenceFileService.sha256(PDF))).thenReturn(Optional.of(existing));
        var stored = service.upload(contract.getFreelancerId(), contract.getId(), "again.pdf", "application/pdf", PDF);
        assertThat(stored.fileName()).isEqualTo("first.pdf");
        verify(files, never()).saveAndFlush(any());
    }

    @Test
    void partiesAndAdminsDownloadAndStrangersCannot() {
        String sha = EvidenceFileService.sha256(PDF);
        EvidenceFile file = new EvidenceFile();
        file.setFileName("w.pdf");
        file.setContentType("application/pdf");
        file.setContent(PDF);
        when(files.findByContractIdAndSha256(contract.getId(), sha)).thenReturn(Optional.of(file));
        assertThat(service.download(contract.getClientUserId(), false, contract.getId(), sha.toUpperCase()).content()).isEqualTo(PDF);
        assertThat(service.download(UUID.randomUUID(), true, contract.getId(), sha).content()).isEqualTo(PDF);
        assertThatThrownBy(() -> service.download(UUID.randomUUID(), false, contract.getId(), sha)).isInstanceOf(ApplicationException.class);
        assertThatThrownBy(() -> service.download(contract.getClientUserId(), false, contract.getId(), "not-a-hash"))
                .isInstanceOf(ApplicationException.class);
    }
}
