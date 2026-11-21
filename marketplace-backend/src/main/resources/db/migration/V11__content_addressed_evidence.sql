-- R14 item 3 (owner decision 2026-11-22): content-addressed delivery evidence. A file is stored once per contract under the
-- SHA-256 of its own bytes; a submission line may reference it by that hash, so the submission payload hash (and with it the
-- evidence hash anchored on chain) covers the content, not only a URL. Retention: kept at least until the dispute window
-- end plus 90 days; no purge job exists yet, so files are kept. Additive and forward-only: a new table and one NULLABLE
-- column; existing evidence rows keep NULL and are shown as "URL only".
CREATE TABLE `evidence_files` (
  `id` binary(16) NOT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `created_by` varchar(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `updated_by` varchar(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contract_id` binary(16) NOT NULL,
  `uploader_id` binary(16) NOT NULL,
  `sha256` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `size_bytes` bigint NOT NULL,
  `content` longblob NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_evidence_file_contract_sha` (`contract_id`, `sha256`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `submission_evidence`
  ADD COLUMN `content_sha256` char(64) COLLATE utf8mb4_unicode_ci NULL;
