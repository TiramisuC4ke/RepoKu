<?php

namespace Database\Seeders;

use App\Enums\RoleName;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Akun default untuk development:
 *   admin@repoku.test      / admin      (admin)
 *   mahasiswa@repoku.test  / mahasiswa  (mahasiswa)
 * GANTI password sebelum dipasang di server yang bisa diakses orang lain.
 */
class UserSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::updateOrCreate(
            ['email' => 'admin@repoku.test'],
            ['role_id' => Role::idFor(RoleName::Admin), 'name' => 'Administrator', 'password' => 'admin', 'is_active' => true],
        );
        $admin->adminProfile()->updateOrCreate(['user_id' => $admin->id], ['jabatan' => 'Pengelola Repositori']);

        $mahasiswa = User::updateOrCreate(
            ['email' => 'mahasiswa@repoku.test'],
            ['role_id' => Role::idFor(RoleName::Mahasiswa), 'name' => 'Bayu Ajie Prakoso', 'password' => 'mahasiswa', 'is_active' => true],
        );
        $mahasiswa->mahasiswaProfile()->updateOrCreate(['user_id' => $mahasiswa->id], [
            'nim' => '2021000001',
            'program_studi' => 'Teknik Informatika',
            'fakultas' => 'Fakultas Teknik',
            'angkatan' => 2021,
        ]);
    }
}
