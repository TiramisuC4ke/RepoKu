# RepoKu Backend

Backend API untuk aplikasi pengajuan karya ilmiah ke EPrints (Next.js 16 + TypeScript + Prisma + MySQL).

Dokumentasi: [Arsitektur](../docs/ARSITEKTUR.md) · [Database](../docs/DATABASE.md) · [Kontrak API](../docs/API.md)

## Kebutuhan

- Node.js 24 (atau 22 LTS) dan npm
- MySQL / MariaDB (XAMPP)

## Menjalankan pertama kali

1. Nyalakan **MySQL** dari XAMPP Control Panel.
2. Dari folder `backend/`:
   ```bash
   npm install
   cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
   npm run db:migrate          # membuat database "repoku" beserta tabelnya
   npm run db:seed             # role, akun default, data dummy
   npm run dev
   ```
3. API berjalan di `http://localhost:8000/api`. Cek dengan membuka alamat itu di browser.

Atur `DATABASE_URL` di `.env` jika MySQL Anda memakai password, misalnya
`mysql://root:passwordku@127.0.0.1:3306/repoku`.

### Jika database `repoku` sudah berisi tabel lama

Misalnya dari versi Laravel sebelumnya. Hapus databasenya lewat phpMyAdmin (`DROP DATABASE repoku`), lalu ulangi `npm run db:migrate` dan `npm run db:seed`. Langkah ini **menghapus semua data** di database `repoku`.

## Akun default

| Email | Password | Role |
|---|---|---|
| admin@repoku.test | `admin` | admin |
| mahasiswa@repoku.test | `mahasiswa` | mahasiswa (Bayu Ajie Prakoso) |

Dengan `SEED_DUMMY=true`, seeder juga mengisi 8 mahasiswa dan 11 pengajuan contoh untuk dashboard.
Data dummy hanya dibuat jika tabel pengajuan masih kosong.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server development di port 8000 |
| `npm run build` lalu `npm start` | Build dan jalankan versi produksi |
| `npm test` | Tes otomatis (butuh MySQL menyala; memakai database `repoku_test`) |
| `npm run typecheck` / `npm run lint` | Cek tipe TypeScript / gaya kode |
| `npm run db:migrate` | Terapkan migration ke database |
| `npm run db:migrate:dev -- --name <nama>` | Buat migration baru setelah mengubah `prisma/schema.prisma` |
| `npm run db:seed` | Isi role, akun default, data dummy |
| `npm run db:reset` | Kosongkan database lalu migrasi ulang (**menghapus semua data**) |

Tes memakai database terpisah. Untuk memakai alamat lain, set `TEST_DATABASE_URL`.

## Coba login

```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"mahasiswa@repoku.test","password":"mahasiswa"}'

curl http://localhost:8000/api/mahasiswa/dashboard \
  -H "Authorization: Bearer <token dari login>"
```

## Endpoint Minggu 1

| Method | URL | Akses |
|---|---|---|
| POST | `/api/auth/login` | publik (maks. 5x/menit) |
| GET | `/api/auth/me` | login |
| POST | `/api/auth/logout` | login |
| PUT | `/api/auth/password` | login |
| GET | `/api/mahasiswa/dashboard` | mahasiswa |
| GET | `/api/admin/dashboard` | admin |
| GET, POST | `/api/admin/users` | admin |
| GET, PATCH | `/api/admin/users/{id}` | admin |
| PATCH | `/api/admin/users/{id}/status` | admin |

Detail request/response ada di [docs/API.md](../docs/API.md).
