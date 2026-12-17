<?php

namespace Database\Factories;

use App\Enums\RoleName;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'role_id' => fn () => static::roleId(RoleName::Mahasiswa),
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'is_active' => true,
            'remember_token' => Str::random(10),
        ];
    }

    /** Akun mahasiswa beserta profilnya. */
    public function mahasiswa(): static
    {
        return $this->state(fn () => ['role_id' => static::roleId(RoleName::Mahasiswa)])
            ->afterCreating(function (User $user) {
                if (! $user->mahasiswaProfile()->exists()) {
                    $user->mahasiswaProfile()->create([
                        'nim' => (string) fake()->unique()->numerify('20########'),
                        'program_studi' => fake()->randomElement(['Teknik Informatika', 'Sistem Informasi', 'Manajemen', 'Akuntansi']),
                        'fakultas' => fake()->randomElement(['Fakultas Teknik', 'Fakultas Ekonomi dan Bisnis']),
                        'angkatan' => fake()->numberBetween(2019, 2023),
                    ]);
                }
            });
    }

    /** Akun admin beserta profilnya. */
    public function admin(): static
    {
        return $this->state(fn () => ['role_id' => static::roleId(RoleName::Admin)])
            ->afterCreating(function (User $user) {
                if (! $user->adminProfile()->exists()) {
                    $user->adminProfile()->create(['jabatan' => 'Pengelola Repositori']);
                }
            });
    }

    public function inactive(): static
    {
        return $this->state(fn () => ['is_active' => false]);
    }

    protected static function roleId(RoleName $role): int
    {
        return Role::query()->firstOrCreate(
            ['name' => $role->value],
            ['label' => $role->label()],
        )->id;
    }
}
