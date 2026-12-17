# Arsitektur Aplikasi RepoKu

Dokumen ini untuk tim (Orang 1, 2, 3). Status: **Minggu 1**. Bagian bertanda ⚠️ menunggu hasil eksplorasi EPrints/SWORD dari Orang 1.

## 1. Gambaran komponen

```mermaid
flowchart LR
    M[Mahasiswa] --> FE
    A[Admin] --> FE
    FE["Frontend (Orang 3)"] -- "REST API JSON + Bearer token" --> BE
    subgraph BE["Backend Laravel (Orang 2)"]
        API[Controller API] --> DB[(MySQL: repoku)]
        API --> FS[[Penyimpanan PDF]]
        API --> Q[Queue / Job]
        Q --> SW[SWORD Client]
    end
    SW -- "SWORD v2 (HTTP + Basic Auth)" --> EP["EPrints (Orang 1)"]
    EP --> EPDB[(Database EPrints)]
```

Aturan penting:

- Backend **tidak pernah menulis langsung** ke database EPrints. Semua pengiriman lewat SWORD API.
- Database `repoku` terpisah dari database EPrints. Hubungan ke item EPrints hanya lewat kolom `submissions.eprint_id` dan `submissions.sword_edit_iri`.
- Pengiriman ke EPrints berjalan di **queue** (latar belakang), sehingga mahasiswa tidak menunggu dan kegagalan jaringan bisa dicoba ulang.

## 2. Teknologi

| Bagian | Pilihan |
|---|---|
| Bahasa / framework | PHP 8.3+ / Laravel 13 |
| Database | MySQL 8 / MariaDB 10.4+ (XAMPP) |
| Autentikasi | Laravel Sanctum (token Bearer, berlaku 8 jam) |
| Antrean pengiriman | Laravel Queue (driver `database`) |
| Penyimpanan PDF | Disk `local` (`storage/app/private`), bisa dipindah ke S3/MinIO |
| Tes | PHPUnit (SQLite in-memory) |

## 3. Struktur folder backend

```
backend/
├── app/
│   ├── Enums/                RoleName, SubmissionStatus, SwordStatus, JenisKarya
│   ├── Exceptions/           ApiExceptionRenderer (format error seragam)
│   ├── Http/
│   │   ├── Controllers/
│   │   │   ├── Auth/         login, logout, me, ganti password
│   │   │   ├── Admin/        dashboard, kelola akun
│   │   │   └── Mahasiswa/    dashboard
│   │   ├── Middleware/       EnsureRole, EnsureUserIsActive, ForceJsonResponse
│   │   ├── Requests/         validasi input
│   │   ├── Resources/        bentuk JSON keluaran
│   │   └── Responses/        ApiResponse (format sukses/gagal)
│   ├── Models/
│   ├── Services/             (Minggu 2) SwordClient, SubmissionService
│   └── Jobs/                 (Minggu 2) DepositToEprints
├── config/repoku.php         batas upload + konfigurasi EPrints/SWORD
├── database/migrations       struktur database (sumber kebenaran)
├── database/seeders          role, akun default, data dummy
├── routes/api.php            semua endpoint
└── tests/Feature             tes otomatis
```

## 4. Role dan hak akses

| Kemampuan | Mahasiswa | Admin |
|---|:-:|:-:|
| Login, lihat profil, ganti password | ✓ | ✓ |
| Dashboard mahasiswa (pengajuan sendiri) | ✓ | |
| Membuat & mengirim pengajuan (Minggu 2) | ✓ | |
| Dashboard admin | | ✓ |
| Kelola akun mahasiswa & admin | | ✓ |
| Memeriksa, menyetujui, meminta revisi (Minggu 2–3) | | ✓ |

Hak akses dijaga di route dengan middleware `role:admin` / `role:mahasiswa`. Akun yang dinonaktifkan langsung ditolak walau tokennya masih ada, dan semua tokennya dicabut.

## 5. Alur status pengajuan

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> diajukan: mahasiswa kirim
    diajukan --> revisi: admin minta revisi
    revisi --> diajukan: mahasiswa kirim ulang
    diajukan --> disetujui: admin setujui
    diajukan --> ditolak: admin tolak
    disetujui --> dipublikasikan: item live di EPrints
    ditolak --> [*]
    dipublikasikan --> [*]
```

Transisi yang sah dikodekan di `App\Enums\SubmissionStatus::allowedTransitions()`. Setiap perubahan dicatat di `submission_status_logs`.

Status pengiriman ke EPrints disimpan terpisah di `sword_status`: `belum_dikirim` → `mengirim` → `terkirim` / `gagal`.

## 6. Pencegahan pengajuan ganda dan status keliru

Kolom dan tabelnya sudah ada sejak Minggu 1; logikanya dibangun di Minggu 2.

| Risiko | Penanganan |
|---|---|
| Tombol kirim ditekan dua kali | Status hanya boleh berpindah sesuai `allowedTransitions`; update memakai kunci baris (`lockForUpdate`) |
| Jaringan putus setelah EPrints menerima item | Setiap pengajuan punya `deposit_key` (UUID) unik. Jika `eprint_id`/`sword_edit_iri` sudah terisi, job **tidak** membuat item baru, hanya melanjutkan/mengecek |
| EPrints menolak / time-out | Job dicoba ulang hingga `EPRINTS_MAX_ATTEMPTS` kali, lalu `sword_status = gagal` dan muncul di dashboard admin (`gagal_kirim_eprints`) |
| Jejak untuk debugging | Setiap request/response SWORD dicatat di `sword_logs` |

## 7. ⚠️ Keputusan yang menunggu Orang 1

1. **Versi EPrints dan SWORD** yang aktif, URL service document, dan URL collection (umumnya `/sword-app/servicedocument` dan `/id/contents` pada EPrints 3.3+).
2. **Akun SWORD**: satu akun teknis untuk aplikasi atau akun per mahasiswa.
3. **Format deposit**: metadata (Atom entry / EPrints XML / zip) dan cara melampirkan PDF.
4. **Kapan item dikirim ke EPrints**, dua opsi:
   - **Opsi A, kirim saat mahasiswa mengajukan.** Item masuk ke *review buffer* EPrints; persetujuan admin harus memindahkan item ke *archive* di EPrints. Status selalu sinkron, tapi butuh cara memindahkan status di EPrints dari aplikasi.
   - **Opsi B, kirim setelah admin menyetujui.** Revisi cukup ditangani di aplikasi; EPrints hanya menerima karya yang sudah final. Lebih sederhana untuk milestone hari ke-14.
5. **Pemetaan status** aplikasi ↔ `eprint_status` EPrints (`inbox`, `buffer`, `archive`, `deletion`).

## 8. Rencana Minggu 2–3 (Orang 2)

- Minggu 2: endpoint pengajuan (metadata + upload PDF, validasi tipe & ukuran), `SwordClient`, job `DepositToEprints`, uji deposit ke EPrints development.
- Minggu 3: endpoint pemeriksaan admin (setujui / revisi / tolak), sinkronisasi status dengan EPrints, penanganan error, logging, dokumentasi akhir.
