# Database Aplikasi RepoKu

Database `repoku` (MySQL 8 / MariaDB 10.4+), terpisah dari database EPrints.
Sumber kebenaran struktur adalah **`backend/prisma/schema.prisma`**. File SQL hasil migration ada di `backend/prisma/migrations`.
Jangan mengubah tabel lewat phpMyAdmin. Ubah `schema.prisma`, lalu jalankan `npm run db:migrate:dev -- --name <nama_perubahan>` dan commit folder migration yang terbentuk.

## Diagram relasi

```mermaid
erDiagram
    roles ||--o{ users : "memiliki"
    users ||--o| mahasiswa_profiles : "profil"
    users ||--o| admin_profiles : "profil"
    users ||--o{ submissions : "mengajukan (mahasiswa_id)"
    users ||--o{ submissions : "memeriksa (reviewed_by)"
    submissions ||--o{ submission_files : "berkas"
    submissions ||--o{ submission_status_logs : "riwayat"
    submissions ||--o{ sword_logs : "transaksi SWORD"
    users ||--o{ activity_logs : "aktivitas"
    users ||--o{ access_tokens : "token login"

    roles {
        tinyint id PK
        varchar name UK "admin | mahasiswa"
        varchar label
    }
    users {
        bigint id PK
        tinyint role_id FK
        varchar name
        varchar email UK
        varchar password "bcrypt"
        bool is_active
        timestamp last_login_at
        timestamp deleted_at
    }
    mahasiswa_profiles {
        bigint user_id PK
        varchar nim UK
        varchar program_studi
        varchar fakultas
        smallint angkatan
        varchar no_hp
    }
    admin_profiles {
        bigint user_id PK
        varchar nip UK
        varchar jabatan
    }
    submissions {
        bigint id PK
        bigint mahasiswa_id FK
        varchar judul
        text abstrak
        enum jenis_karya
        smallint tahun
        enum status
        bigint reviewed_by FK
        uuid deposit_key UK
        int eprint_id UK
        varchar eprint_status
        varchar sword_edit_iri
        enum sword_status
        tinyint sword_attempts
    }
    submission_files {
        bigint id PK
        bigint submission_id FK
        enum file_type
        varchar stored_path
        varchar mime_type
        bigint size_bytes
    }
    submission_status_logs {
        bigint id PK
        bigint submission_id FK
        bigint changed_by FK
        varchar from_status
        varchar to_status
    }
    sword_logs {
        bigint id PK
        bigint submission_id FK
        varchar action
        smallint http_status
        bool success
    }
    activity_logs {
        bigint id PK
        bigint user_id FK
        varchar action
        varchar entity
    }
```

## Tabel

| Tabel | Isi |
|---|---|
| `roles` | Hanya dua role: `admin` dan `mahasiswa` |
| `users` | Akun login kedua role (soft delete) |
| `mahasiswa_profiles` | NIM, prodi, fakultas, angkatan, no HP (1:1 dengan `users`) |
| `admin_profiles` | NIP, jabatan (1:1 dengan `users`) |
| `access_tokens` | Token login Bearer (hanya hash SHA-256 yang disimpan), masa berlaku, waktu terakhir dipakai |
| `submissions` | Metadata karya, status di aplikasi, dan kolom integrasi EPrints (`deposit_key`, `eprint_id`, `eprint_status`, `sword_edit_iri`, `sword_status`, `sword_attempts`, `sword_last_error`, `sword_deposited_at`, `eprint_synced_at`) |
| `submission_files` | PDF dan lampiran per pengajuan |
| `submission_status_logs` | Riwayat perubahan status (siapa, dari apa, ke apa, catatan) |
| `sword_logs` | Setiap request/response ke SWORD API |
| `activity_logs` | Audit trail: login, gagal login, logout, perubahan akun |
| `_prisma_migrations` | Catatan migration yang sudah diterapkan (dikelola Prisma) |

## Nilai enum

| Kolom | Nilai |
|---|---|
| `submissions.status` | `draft`, `diajukan`, `revisi`, `disetujui`, `ditolak`, `dipublikasikan` |
| `submissions.sword_status` | `belum_dikirim`, `mengirim`, `terkirim`, `gagal` |
| `submissions.jenis_karya` | `skripsi`, `tesis`, `disertasi`, `artikel`, `laporan`, `lainnya` |
| `submission_files.file_type` | `naskah_lengkap`, `abstrak`, `lampiran`, `surat_pernyataan`, `lainnya` |

## Akun default (seeder)

| Nama | Email | Password | Role |
|---|---|---|---|
| Administrator | admin@repoku.test | `admin` | admin |
| Bayu Ajie Prakoso | mahasiswa@repoku.test | `mahasiswa` | mahasiswa |

Dengan `SEED_DUMMY=true` di `.env`, seeder juga membuat 8 mahasiswa dummy (password `password`) dan 11 pengajuan contoh dengan status beragam.
Password default hanya untuk development; ganti sebelum dipasang di server yang bisa diakses orang lain.
