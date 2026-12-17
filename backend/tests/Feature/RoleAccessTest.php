<?php

namespace Tests\Feature;

use App\Enums\SubmissionStatus;
use App\Models\Submission;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RoleAccessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
    }

    public function test_mahasiswa_cannot_open_admin_routes(): void
    {
        Sanctum::actingAs(User::factory()->mahasiswa()->create());

        $this->getJson('/api/admin/dashboard')->assertStatus(403)->assertJsonPath('success', false);
        $this->getJson('/api/admin/users')->assertStatus(403);
    }

    public function test_admin_cannot_open_mahasiswa_routes(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/mahasiswa/dashboard')->assertStatus(403);
    }

    public function test_deactivated_user_is_blocked_even_with_valid_token(): void
    {
        $user = User::factory()->mahasiswa()->create();
        Sanctum::actingAs($user);
        $user->forceFill(['is_active' => false])->save();

        $this->getJson('/api/mahasiswa/dashboard')->assertStatus(403);
    }

    public function test_mahasiswa_dashboard_only_counts_own_submissions(): void
    {
        $me = User::factory()->mahasiswa()->create();
        Submission::factory()->for($me, 'mahasiswa')->status(SubmissionStatus::Diajukan)->count(2)->create();
        Submission::factory()->for($me, 'mahasiswa')->status(SubmissionStatus::Revisi)->create();
        Submission::factory()->status(SubmissionStatus::Diajukan)->count(4)->create(); // milik orang lain

        Sanctum::actingAs($me);

        $response = $this->getJson('/api/mahasiswa/dashboard')->assertOk();

        $this->assertSame(3, $response->json('data.pengajuan.total'));
        $perStatus = collect($response->json('data.pengajuan.per_status'))->pluck('jumlah', 'value');
        $this->assertSame(2, $perStatus['diajukan']);
        $this->assertSame(1, $perStatus['revisi']);
        $this->assertSame(0, $perStatus['disetujui']);
        $this->assertCount(3, $response->json('data.pengajuan_terbaru'));
    }

    public function test_admin_dashboard_summary(): void
    {
        Submission::factory()->status(SubmissionStatus::Diajukan)->count(3)->create();
        Submission::factory()->status(SubmissionStatus::Dipublikasikan)->create();

        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('data.mahasiswa.total', 4)
            ->assertJsonPath('data.pengajuan.total', 4)
            ->assertJsonCount(3, 'data.antrean_pemeriksaan')
            ->assertJsonStructure(['data' => ['antrean_pemeriksaan' => [['id', 'judul', 'status', 'mahasiswa' => ['name', 'nim']]]]]);
    }

    public function test_unknown_api_route_returns_json_404(): void
    {
        $this->get('/api/tidak-ada')
            ->assertStatus(404)
            ->assertJsonPath('success', false);
    }
}
