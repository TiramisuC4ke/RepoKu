# Arsitektur Aplikasi RepoKu

Dokumen ini untuk tim (Orang 1, 2, 3). Status: **Minggu 1**. Bagian bertanda ⚠️ menunggu hasil eksplorasi EPrints/SWORD dari Orang 1.

## 1. Gambaran komponen

```mermaid
flowchart LR
    M[Mahasiswa] --> FE
    A[Admin] --> FE
    FE["Frontend (Orang 3)"] -- "REST API JSON + Bearer token" --> BE
    subgraph BE["Backend Next.js (Orang 2)"]
        API[Route Handler /api] --> DB[(MySQL: repoku)]
        API --> FS[[Penyimpanan PDF]]
        API --> Q[Antrean pengiriman]
        Q --> SW[SWORD Client]
    end
    SW -- "SWORD v2 (HTTP + Basic Auth)" --> EP["EPrints (Orang 1)"]
    EP --> EPDB[(Database EPrints)]
```

Aturan penting:

- Backend **tidak pernah menulis langsung** ke database EPrints. Semua pengiriman lewat SWORD API.
- Database `repoku` terpisah dari database EPrints. Hubungan ke item EPrints hanya lewat kolom `submissions.eprint_id` dan `submissions.sword_edit_iri`.
- Pengiriman ke EPrints berjalan di **latar belakang** (antrean berbasis tabel database + proses worker Node.js, dibangun Minggu 2), sehingga mahasiswa tidak menunggu dan kegagalan jaringan bisa dicoba ulang.

## 2. Teknologi

| Bagian | Pilihan |
|---|---|
| Bahasa / framework | TypeScript / Next.js 16 (App Router, Route Handler), Node.js 24 |
| Database | MySQL 8 / MariaDB 10.4+ (XAMPP) |
| Akses database | Prisma ORM 7 (adapter MariaDB) |
| Validasi | Zod 4 (pesan Bahasa Indonesia) |
| Autentikasi | Token Bearer buatan sendiri (hash SHA-256 di tabel `access_tokens`, berlaku 8 jam), password bcrypt |
| Antrean pengiriman | (Minggu 2) tabel antrean + worker Node.js |
| Penyimpanan PDF | (Minggu 2) folder lokal di server, bisa dipindah ke S3/MinIO |
| Tes | Vitest, memakai database MySQL terpisah `repoku_test` |

## 3. Struktur folder backend

```
backend/
├── prisma/
│   ├── schema.prisma          struktur database (sumber kebenaran)
│   ├── migrations/            file SQL hasil migration
│   └── seed.ts                role, akun default, data dummy
├── src/
│   ├── app/api/               semua endpoint (satu folder = satu URL)
│   │   ├── auth/              login, logout, me, password
│   │   ├── mahasiswa/         dashboard
│   │   ├── admin/             dashboard, users
│   │   └── [...slug]/         404 JSON untuk URL tak dikenal
│   ├── lib/
│   │   ├── api.ts             format respons sukses/gagal, ApiError
│   │   ├── auth.ts            token, password, requireAuth (cek login + role)
│   │   ├── validation.ts      aturan validasi Zod berbahasa Indonesia
│   │   ├── resources.ts       bentuk JSON keluaran (user, submission)
│   │   ├── enums.ts           label status & transisi status yang sah
│   │   ├── rate-limit.ts      batas percobaan login
│   │   ├── activity.ts        audit trail
│   │   └── prisma.ts          koneksi database
│   └── generated/prisma/      Prisma Client (dibuat otomatis, tidak di-commit)
├── tests/                     tes otomatis (Vitest)
├── next.config.ts             CORS
└── .env.example               contoh konfigurasi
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

Hak akses dijaga di setiap route dengan `requireAuth(req, 'admin')` / `requireAuth(req, 'mahasiswa')`. Akun yang dinonaktifkan langsung ditolak walau tokennya masih ada, dan semua tokennya dicabut.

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

Transisi yang sah dikodekan di `ALLOWED_TRANSITIONS` pada `src/lib/enums.ts`. Setiap perubahan dicatat di `submission_status_logs`.

Status pengiriman ke EPrints disimpan terpisah di `sword_status`: `belum_dikirim` → `mengirim` → `terkirim` / `gagal`.

## 6. Pencegahan pengajuan ganda dan status keliru

Kolom dan tabelnya sudah ada sejak Minggu 1; logikanya dibangun di Minggu 2.

| Risiko | Penanganan |
|---|---|
| Tombol kirim ditekan dua kali | Status hanya boleh berpindah sesuai `ALLOWED_TRANSITIONS`; update bersyarat di dalam transaksi (`UPDATE ... WHERE status = <status lama>`) |
| Jaringan putus setelah EPrints menerima item | Setiap pengajuan punya `deposit_key` (UUID) unik. Jika `eprint_id`/`sword_edit_iri` sudah terisi, worker **tidak** membuat item baru, hanya melanjutkan/mengecek |
| EPrints menolak / time-out | Pengiriman dicoba ulang hingga `EPRINTS_MAX_ATTEMPTS` kali, lalu `sword_status = gagal` dan muncul di dashboard admin (`gagal_kirim_eprints`) |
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
