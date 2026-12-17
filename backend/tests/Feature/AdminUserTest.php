<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminUserTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
        $this->admin = User::factory()->admin()->create();
        Sanctum::actingAs($this->admin);
    }

    public function test_admin_can_create_mahasiswa_with_profile(): void
    {
        $this->postJson('/api/admin/users', [
            'role' => 'mahasiswa',
            'name' => 'Siti Aminah',
            'email' => 'Siti@Kampus.ac.id',
            'password' => 'rahasia123',
            'nim' => '2022000002',
            'program_studi' => 'Sistem Informasi',
            'fakultas' => 'Fakultas Teknik',
            'angkatan' => 2022,
        ])
            ->assertCreated()
            ->assertJsonPath('data.email', 'siti@kampus.ac.id')
            ->assertJsonPath('data.role.name', 'mahasiswa')
            ->assertJsonPath('data.profile.nim', '2022000002');

        $this->postJson('/api/auth/login', ['email' => 'siti@kampus.ac.id', 'password' => 'rahasia123'])->assertOk();
    }

    public function test_mahasiswa_requires_nim_and_messages_are_in_indonesian(): void
    {
        $this->postJson('/api/admin/users', [
            'role' => 'mahasiswa',
            'name' => 'Tanpa NIM',
            'email' => 'tanpa@kampus.ac.id',
            'password' => 'rahasia123',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['nim', 'program_studi', 'fakultas', 'angkatan'])
            ->assertJsonPath('errors.nim.0', 'NIM wajib diisi jika role adalah mahasiswa.');
    }

    public function test_only_two_roles_are_accepted(): void
    {
        $this->postJson('/api/admin/users', [
            'role' => 'dosen',
            'name' => 'X',
            'email' => 'x@kampus.ac.id',
            'password' => 'rahasia123',
        ])->assertStatus(422)->assertJsonValidationErrors('role');
    }

    public function test_list_and_search_users(): void
    {
        User::factory()->mahasiswa()->create(['name' => 'Bayu Ajie Prakoso']);
        User::factory()->mahasiswa()->count(3)->create();

        $this->getJson('/api/admin/users?role=mahasiswa')
            ->assertOk()
            ->assertJsonPath('meta.total', 4);

        $this->getJson('/api/admin/users?q=bayu')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Bayu Ajie Prakoso');
    }

    public function test_update_profile(): void
    {
        $m = User::factory()->mahasiswa()->create();

        $this->patchJson("/api/admin/users/{$m->id}", ['name' => 'Nama Baru', 'program_studi' => 'Manajemen'])
            ->assertOk()
            ->assertJsonPath('data.name', 'Nama Baru')
            ->assertJsonPath('data.profile.program_studi', 'Manajemen');
    }

    public function test_deactivate_revokes_tokens_and_blocks_login(): void
    {
        $m = User::factory()->mahasiswa()->create(['email' => 'm@kampus.ac.id', 'password' => 'rahasia123']);
        $m->createToken('web');

        $this->patchJson("/api/admin/users/{$m->id}/status", ['is_active' => false])
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->assertSame(0, $m->tokens()->count());
        $this->postJson('/api/auth/login', ['email' => 'm@kampus.ac.id', 'password' => 'rahasia123'])->assertStatus(403);
    }

    public function test_admin_cannot_deactivate_self(): void
    {
        $this->patchJson("/api/admin/users/{$this->admin->id}/status", ['is_active' => false])
            ->assertStatus(422);
    }
}
