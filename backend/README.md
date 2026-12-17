# RepoKu Backend

Backend API untuk aplikasi pengajuan karya ilmiah ke EPrints (Laravel 13 + MySQL).

Dokumentasi: [Arsitektur](../docs/ARSITEKTUR.md) · [Database](../docs/DATABASE.md) · [Kontrak API](../docs/API.md)

## Kebutuhan

- PHP 8.3+ dengan ekstensi `pdo_mysql`, `mbstring`, `openssl`, `fileinfo` (PHP dari XAMPP sudah cukup)
- Composer
- MySQL / MariaDB (XAMPP)

## Menjalankan pertama kali

1. Nyalakan **MySQL** dari XAMPP Control Panel.
2. Buat database kosong `repoku` (phpMyAdmin → *New*, collation `utf8mb4_unicode_ci`), atau:
   ```sql
   CREATE DATABASE repoku CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Dari folder `backend/`:
   ```bash
   composer install
   cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
   php artisan key:generate
   php artisan migrate --seed
   php artisan serve
   ```
4. API berjalan di `http://localhost:8000/api`. Cek dengan membuka `http://localhost:8000/api` di browser.

Atur `DB_USERNAME` / `DB_PASSWORD` di `.env` jika MySQL Anda memakai password.

### Jika database `repoku` sudah berisi tabel lama

Misalnya dari `schema.sql` versi awal yang diimpor lewat phpMyAdmin. Kosongkan dulu, lalu migrasi ulang:

```bash
php artisan db:wipe --drop-views --force
php artisan migrate --seed
```

Perintah ini **menghapus semua data** di database `repoku`.

## Akun default

| Email | Password | Role |
|---|---|---|
| admin@repoku.test | `admin` | admin |
| mahasiswa@repoku.test | `mahasiswa` | mahasiswa (Bayu Ajie Prakoso) |

Dengan `APP_ENV=local`, seeder juga mengisi data dummy untuk dashboard.
Untuk mengulang data dari awal: `php artisan migrate:fresh --seed`.

## Coba login

```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"email":"mahasiswa@repoku.test","password":"mahasiswa"}'

curl http://localhost:8000/api/mahasiswa/dashboard \
  -H "Accept: application/json" -H "Authorization: Bearer <token dari login>"
```

## Tes otomatis

```bash
php artisan test
```

Tes memakai SQLite in-memory, jadi tidak menyentuh database MySQL.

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
