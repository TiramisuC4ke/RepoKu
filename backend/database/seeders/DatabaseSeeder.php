<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RoleSeeder::class,
            UserSeeder::class,
        ]);

        // Data dummy hanya untuk development (dipakai Orang 3 membangun dashboard).
        if (app()->environment('local')) {
            $this->call(DummyDataSeeder::class);
        }
    }
}
