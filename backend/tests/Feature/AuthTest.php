<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
    }

    public function test_mahasiswa_can_login_and_receives_token_and_role(): void
    {
        $user = User::factory()->mahasiswa()->create(['email' => 'bayu@repoku.test', 'password' => 'rahasia123']);

        $response = $this->postJson('/api/auth/login', ['email' => 'BAYU@repoku.test', 'password' => 'rahasia123']);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.token_type', 'Bearer')
            ->assertJsonPath('data.user.role.name', 'mahasiswa')
            ->assertJsonPath('data.user.profile.nim', $user->mahasiswaProfile->nim)
            ->assertJsonMissingPath('data.user.password');

        $this->assertNotNull($user->fresh()->last_login_at);
        $this->assertDatabaseHas('activity_logs', ['user_id' => $user->id, 'action' => 'LOGIN']);
    }

    public function test_wrong_password_is_rejected_with_validation_error(): void
    {
        User::factory()->admin()->create(['email' => 'admin@repoku.test', 'password' => 'benar123']);

        $this->postJson('/api/auth/login', ['email' => 'admin@repoku.test', 'password' => 'salah'])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('errors.email.0', 'Email atau password salah.');
    }

    public function test_inactive_account_cannot_login(): void
    {
        User::factory()->mahasiswa()->inactive()->create(['email' => 'off@repoku.test', 'password' => 'rahasia123']);

        $this->postJson('/api/auth/login', ['email' => 'off@repoku.test', 'password' => 'rahasia123'])
            ->assertStatus(403)
            ->assertJsonPath('success', false);
    }

    public function test_login_is_rate_limited(): void
    {
        User::factory()->mahasiswa()->create(['email' => 'x@repoku.test']);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', ['email' => 'x@repoku.test', 'password' => 'salah'])->assertStatus(422);
        }

        $this->postJson('/api/auth/login', ['email' => 'x@repoku.test', 'password' => 'salah'])->assertStatus(429);
    }

    public function test_me_requires_token(): void
    {
        $this->getJson('/api/auth/me')
            ->assertStatus(401)
            ->assertJsonPath('success', false);
    }

    public function test_me_returns_current_user(): void
    {
        User::factory()->admin()->create(['email' => 'admin@repoku.test', 'password' => 'benar123']);
        $token = $this->postJson('/api/auth/login', ['email' => 'admin@repoku.test', 'password' => 'benar123'])
            ->json('data.token');

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'admin@repoku.test')
            ->assertJsonPath('data.role.name', 'admin');
    }

    public function test_logout_revokes_the_token(): void
    {
        User::factory()->mahasiswa()->create(['email' => 'm@repoku.test', 'password' => 'rahasia123']);
        $token = $this->postJson('/api/auth/login', ['email' => 'm@repoku.test', 'password' => 'rahasia123'])
            ->json('data.token');

        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();

        $this->assertSame(0, PersonalAccessToken::count());
    }

    public function test_change_password(): void
    {
        $user = User::factory()->mahasiswa()->create(['email' => 'm@repoku.test', 'password' => 'lama12345']);
        $token = $this->postJson('/api/auth/login', ['email' => 'm@repoku.test', 'password' => 'lama12345'])
            ->json('data.token');

        $this->withToken($token)->putJson('/api/auth/password', [
            'current_password' => 'salah',
            'password' => 'baru12345',
            'password_confirmation' => 'baru12345',
        ])->assertStatus(422)->assertJsonValidationErrors('current_password');

        $this->withToken($token)->putJson('/api/auth/password', [
            'current_password' => 'lama12345',
            'password' => 'baru12345',
            'password_confirmation' => 'baru12345',
        ])->assertOk();

        $this->assertTrue(password_verify('baru12345', $user->fresh()->password));
    }
}
