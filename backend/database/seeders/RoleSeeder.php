<?php

namespace Database\Seeders;

use App\Enums\RoleName;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $descriptions = [
            RoleName::Admin->value => 'Mengelola pengguna, memeriksa pengajuan, memberi persetujuan atau revisi',
            RoleName::Mahasiswa->value => 'Mengisi metadata, mengunggah PDF, dan memantau status pengajuan',
        ];

        foreach (RoleName::cases() as $role) {
            Role::updateOrCreate(
                ['name' => $role->value],
                ['label' => $role->label(), 'description' => $descriptions[$role->value]],
            );
        }
    }
}
