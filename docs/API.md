# Kontrak API RepoKu (Minggu 1)

Untuk Orang 3 (frontend). Base URL development: `http://localhost:8000/api`

## Aturan umum

**Header**

```
Accept: application/json
Content-Type: application/json
Authorization: Bearer <token>      # semua endpoint kecuali login
```

**Format sukses**

```json
{ "success": true, "message": "OK", "data": { ... } }
```

Daftar berhalaman menambahkan `meta`:

```json
{ "success": true, "message": "OK", "data": [ ... ],
  "meta": { "current_page": 1, "per_page": 15, "total": 42, "last_page": 3 } }
```

**Format gagal**

```json
{ "success": false, "message": "Data yang dikirim tidak valid.",
  "errors": { "email": ["email wajib diisi."] } }
```

`errors` hanya ada pada status 422 (per field, tampilkan di bawah input terkait).

| Status | Arti | Yang sebaiknya dilakukan frontend |
|---|---|---|
| 401 | Belum login / token kedaluwarsa | Hapus token, arahkan ke halaman login |
| 403 | Role salah atau akun dinonaktifkan | Tampilkan `message` |
| 404 | Data / endpoint tidak ada | Tampilkan halaman tidak ditemukan |
| 422 | Validasi gagal | Tampilkan `errors` per field |
| 429 | Terlalu banyak percobaan login (maks. 5/menit) | Minta tunggu sebentar |
| 500 | Kesalahan server | Tampilkan pesan umum |

**Token** berlaku 8 jam (`expires_at` di respons login). Setelah itu API membalas 401.

**Tanggal** selalu ISO 8601 dalam UTC, contoh `2026-12-17T08:48:43.000Z`. Ubah ke WIB di frontend, misalnya `new Date(s).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })`.

---

## Autentikasi

### POST `/auth/login`

```json
{ "email": "mahasiswa@repoku.test", "password": "mahasiswa", "device_name": "web" }
```

`device_name` opsional. Respons 200:

```json
{
  "success": true,
  "message": "Login berhasil.",
  "data": {
    "token": "1|Xq8...",
    "token_type": "Bearer",
    "expires_at": "2026-12-17T16:48:43.000Z",
    "user": {
      "id": 2,
      "name": "Bayu Ajie Prakoso",
      "email": "mahasiswa@repoku.test",
      "role": { "name": "mahasiswa", "label": "Mahasiswa" },
      "is_active": true,
      "profile": {
        "nim": "2021000001",
        "program_studi": "Teknik Informatika",
        "fakultas": "Fakultas Teknik",
        "angkatan": 2021,
        "no_hp": null
      },
      "last_login_at": "2026-12-17T08:48:43.000Z",
      "created_at": "2026-12-17T08:48:40.000Z"
    }
  }
}
```

Untuk admin, `profile` berisi `{ "nip": null, "jabatan": "Pengelola Repositori" }`.
Pakai `data.user.role.name` untuk mengarahkan ke dashboard yang sesuai.

Gagal: 422 `errors.email = ["Email atau password salah."]`, 403 jika akun nonaktif, 429 jika terlalu sering.

### GET `/auth/me`

Data user yang sedang login (bentuk sama dengan `data.user` di atas). Dipakai saat halaman dimuat ulang untuk mengecek token masih berlaku.

### POST `/auth/logout`

Mencabut token yang sedang dipakai. `data: null`.

### PUT `/auth/password`

```json
{ "current_password": "mahasiswa", "password": "passwordBaru1", "password_confirmation": "passwordBaru1" }
```

Password baru minimal 8 karakter. Token di perangkat lain ikut dicabut; token saat ini tetap berlaku.

---

## Mahasiswa (role `mahasiswa`)

### GET `/mahasiswa/dashboard`

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "mahasiswa": { "name": "Bayu Ajie Prakoso", "nim": "2021000001", "program_studi": "Teknik Informatika" },
    "pengajuan": {
      "total": 3,
      "per_status": [
        { "value": "draft", "label": "Draft", "jumlah": 1 },
        { "value": "diajukan", "label": "Menunggu Pemeriksaan", "jumlah": 1 },
        { "value": "revisi", "label": "Perlu Revisi", "jumlah": 1 },
        { "value": "disetujui", "label": "Disetujui", "jumlah": 0 },
        { "value": "ditolak", "label": "Ditolak", "jumlah": 0 },
        { "value": "dipublikasikan", "label": "Dipublikasikan", "jumlah": 0 }
      ]
    },
    "pengajuan_terbaru": [ /* maks. 5 objek Submission, lihat bawah */ ]
  }
}
```

---

## Admin (role `admin`)

### GET `/admin/dashboard`

```json
{
  "data": {
    "mahasiswa": { "total": 9, "aktif": 9 },
    "pengajuan": { "total": 11, "per_status": [ /* sama seperti di atas */ ] },
    "gagal_kirim_eprints": 0,
    "antrean_pemeriksaan": [ /* maks. 5 Submission berstatus "diajukan", terlama dulu, dengan field mahasiswa */ ]
  }
}
```

### GET `/admin/users`

Query opsional: `role` (`admin`|`mahasiswa`), `q` (cari nama/email/NIM), `is_active` (`1`|`0`), `per_page` (1–100, default 15), `page`.
Respons: daftar objek User + `meta`.

### POST `/admin/users`

```json
{
  "role": "mahasiswa",
  "name": "Siti Aminah",
  "email": "siti@kampus.ac.id",
  "password": "rahasia123",
  "nim": "2022000002",
  "program_studi": "Sistem Informasi",
  "fakultas": "Fakultas Teknik",
  "angkatan": 2022,
  "no_hp": "08123456789"
}
```

- `role` hanya `admin` atau `mahasiswa`.
- Untuk `mahasiswa`: `nim`, `program_studi`, `fakultas`, `angkatan` wajib.
- Untuk `admin`: `nip`, `jabatan` opsional.
- `is_active` opsional (default `true`).

Respons 201 berisi objek User.

### GET `/admin/users/{id}`

Satu objek User.

### PATCH `/admin/users/{id}`

Kirim hanya field yang diubah: `name`, `email`, `password`, dan field profil sesuai role. Role tidak bisa diubah. Jika `password` diubah, user tersebut harus login ulang.

### PATCH `/admin/users/{id}/status`

```json
{ "is_active": false }
```

Menonaktifkan akun langsung mengeluarkannya dari semua perangkat. Admin tidak bisa menonaktifkan akunnya sendiri (422).

---

## Objek Submission

Dipakai di dashboard sekarang, dan di endpoint pengajuan mulai Minggu 2.

```json
{
  "id": 2,
  "judul": "Integrasi Repositori EPrints Menggunakan Protokol SWORD",
  "abstrak": "...",
  "kata_kunci": "repositori, eprints",
  "jenis_karya": { "value": "skripsi", "label": "Skripsi" },
  "pembimbing": "Dr. ...",
  "tahun": 2025,
  "status": { "value": "diajukan", "label": "Menunggu Pemeriksaan" },
  "catatan_admin": null,
  "eprints": {
    "eprint_id": null,
    "eprint_status": null,
    "sword_status": { "value": "belum_dikirim", "label": "Belum Dikirim" }
  },
  "mahasiswa": { "id": 2, "name": "Bayu Ajie Prakoso", "nim": "2021000001" },
  "submitted_at": "2026-12-10T02:12:00.000Z",
  "reviewed_at": null,
  "created_at": "...",
  "updated_at": "..."
}
```

`mahasiswa` hanya muncul di respons untuk admin.
