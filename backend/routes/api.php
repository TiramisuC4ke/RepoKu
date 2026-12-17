<?php

use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Mahasiswa\DashboardController as MahasiswaDashboardController;
use App\Http\Responses\ApiResponse;
use Illuminate\Support\Facades\Route;

/*
| Semua route di file ini otomatis berawalan /api.
| Kontrak lengkap: docs/API.md
*/

Route::get('/', fn () => ApiResponse::success([
    'app' => config('app.name'),
    'version' => 'v1',
], 'RepoKu API berjalan.'));

// ---------------------------------------------------------------- Autentikasi
Route::prefix('auth')->group(function () {
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');

    Route::middleware(['auth:sanctum', 'active'])->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::put('password', [AuthController::class, 'changePassword']);
    });
});

// ---------------------------------------------------------------- Mahasiswa
Route::middleware(['auth:sanctum', 'active', 'role:mahasiswa'])
    ->prefix('mahasiswa')
    ->group(function () {
        Route::get('dashboard', MahasiswaDashboardController::class);
        // Minggu 2: pengajuan (metadata + upload PDF)
    });

// ---------------------------------------------------------------- Admin
Route::middleware(['auth:sanctum', 'active', 'role:admin'])
    ->prefix('admin')
    ->group(function () {
        Route::get('dashboard', AdminDashboardController::class);

        Route::get('users', [AdminUserController::class, 'index']);
        Route::post('users', [AdminUserController::class, 'store']);
        Route::get('users/{user}', [AdminUserController::class, 'show']);
        Route::patch('users/{user}', [AdminUserController::class, 'update']);
        Route::patch('users/{user}/status', [AdminUserController::class, 'updateStatus']);
        // Minggu 2-3: pemeriksaan, persetujuan, revisi
    });
