-- CreateTable
CREATE TABLE `roles` (
    `id` TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` ENUM('admin', 'mahasiswa') NOT NULL,
    `label` VARCHAR(50) NOT NULL,
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `roles_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `role_id` TINYINT UNSIGNED NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(150) NOT NULL,
    `password` VARCHAR(255) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `last_login_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_role_id_idx`(`role_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `mahasiswa_profiles` (
    `user_id` INTEGER UNSIGNED NOT NULL,
    `nim` VARCHAR(20) NOT NULL,
    `program_studi` VARCHAR(100) NOT NULL,
    `fakultas` VARCHAR(100) NOT NULL,
    `angkatan` SMALLINT UNSIGNED NOT NULL,
    `no_hp` VARCHAR(20) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `mahasiswa_profiles_nim_key`(`nim`),
    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_profiles` (
    `user_id` INTEGER UNSIGNED NOT NULL,
    `nip` VARCHAR(30) NULL,
    `jabatan` VARCHAR(100) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `admin_profiles_nip_key`(`nip`),
    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `access_tokens` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER UNSIGNED NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `token_hash` CHAR(64) NOT NULL,
    `last_used_at` DATETIME(3) NULL,
    `expires_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `access_tokens_token_hash_key`(`token_hash`),
    INDEX `access_tokens_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `submissions` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `mahasiswa_id` INTEGER UNSIGNED NOT NULL,
    `judul` VARCHAR(255) NOT NULL,
    `abstrak` TEXT NULL,
    `kata_kunci` VARCHAR(255) NULL,
    `jenis_karya` ENUM('skripsi', 'tesis', 'disertasi', 'artikel', 'laporan', 'lainnya') NOT NULL DEFAULT 'skripsi',
    `pembimbing` VARCHAR(150) NULL,
    `tahun` SMALLINT UNSIGNED NOT NULL,
    `status` ENUM('draft', 'diajukan', 'revisi', 'disetujui', 'ditolak', 'dipublikasikan') NOT NULL DEFAULT 'draft',
    `catatan_admin` TEXT NULL,
    `reviewed_by` INTEGER UNSIGNED NULL,
    `reviewed_at` DATETIME(3) NULL,
    `submitted_at` DATETIME(3) NULL,
    `deposit_key` CHAR(36) NOT NULL,
    `eprint_id` INTEGER UNSIGNED NULL,
    `eprint_status` VARCHAR(20) NULL,
    `sword_edit_iri` VARCHAR(500) NULL,
    `sword_status` ENUM('belum_dikirim', 'mengirim', 'terkirim', 'gagal') NOT NULL DEFAULT 'belum_dikirim',
    `sword_attempts` TINYINT UNSIGNED NOT NULL DEFAULT 0,
    `sword_last_error` TEXT NULL,
    `sword_deposited_at` DATETIME(3) NULL,
    `eprint_synced_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `submissions_deposit_key_key`(`deposit_key`),
    UNIQUE INDEX `submissions_eprint_id_key`(`eprint_id`),
    INDEX `submissions_mahasiswa_id_idx`(`mahasiswa_id`),
    INDEX `submissions_reviewed_by_idx`(`reviewed_by`),
    INDEX `submissions_status_idx`(`status`),
    INDEX `submissions_sword_status_idx`(`sword_status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `submission_files` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `submission_id` INTEGER UNSIGNED NOT NULL,
    `file_type` ENUM('naskah_lengkap', 'abstrak', 'lampiran', 'surat_pernyataan', 'lainnya') NOT NULL DEFAULT 'naskah_lengkap',
    `original_name` VARCHAR(255) NOT NULL,
    `stored_path` VARCHAR(500) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `size_bytes` INTEGER UNSIGNED NOT NULL,
    `checksum_sha256` CHAR(64) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `submission_files_submission_id_idx`(`submission_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `submission_status_logs` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `submission_id` INTEGER UNSIGNED NOT NULL,
    `changed_by` INTEGER UNSIGNED NULL,
    `from_status` VARCHAR(20) NULL,
    `to_status` VARCHAR(20) NOT NULL,
    `note` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `submission_status_logs_submission_id_idx`(`submission_id`),
    INDEX `submission_status_logs_changed_by_idx`(`changed_by`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sword_logs` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `submission_id` INTEGER UNSIGNED NULL,
    `action` VARCHAR(30) NOT NULL,
    `http_method` VARCHAR(10) NOT NULL,
    `url` VARCHAR(500) NOT NULL,
    `http_status` SMALLINT UNSIGNED NULL,
    `success` BOOLEAN NOT NULL DEFAULT false,
    `duration_ms` INTEGER UNSIGNED NULL,
    `request_summary` TEXT NULL,
    `response_body` MEDIUMTEXT NULL,
    `error_message` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `sword_logs_submission_id_idx`(`submission_id`),
    INDEX `sword_logs_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `activity_logs` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER UNSIGNED NULL,
    `action` VARCHAR(50) NOT NULL,
    `entity` VARCHAR(50) NULL,
    `entity_id` INTEGER UNSIGNED NULL,
    `description` VARCHAR(255) NULL,
    `ip_address` VARCHAR(45) NULL,
    `user_agent` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `activity_logs_user_id_idx`(`user_id`),
    INDEX `activity_logs_entity_entity_id_idx`(`entity`, `entity_id`),
    INDEX `activity_logs_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `mahasiswa_profiles` ADD CONSTRAINT `mahasiswa_profiles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admin_profiles` ADD CONSTRAINT `admin_profiles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `access_tokens` ADD CONSTRAINT `access_tokens_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submissions` ADD CONSTRAINT `submissions_mahasiswa_id_fkey` FOREIGN KEY (`mahasiswa_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submissions` ADD CONSTRAINT `submissions_reviewed_by_fkey` FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_files` ADD CONSTRAINT `submission_files_submission_id_fkey` FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_status_logs` ADD CONSTRAINT `submission_status_logs_submission_id_fkey` FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_status_logs` ADD CONSTRAINT `submission_status_logs_changed_by_fkey` FOREIGN KEY (`changed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sword_logs` ADD CONSTRAINT `sword_logs_submission_id_fkey` FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `activity_logs` ADD CONSTRAINT `activity_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
