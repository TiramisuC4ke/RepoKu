<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use App\Http\Responses\ApiResponse;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class AuthController extends Controller
{
    /** POST /api/auth/login */
    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::query()
            ->with(['role', 'mahasiswaProfile', 'adminProfile'])
            ->where('email', $request->string('email')->lower()->toString())
            ->first();

        if (! $user || ! Hash::check($request->input('password'), $user->password)) {
            ActivityLog::record('LOGIN_FAILED', $user, description: 'Email: '.$request->input('email'));

            throw ValidationException::withMessages([
                'email' => ['Email atau password salah.'],
            ]);
        }

        if (! $user->is_active) {
            ActivityLog::record('LOGIN_BLOCKED', $user, description: 'Akun nonaktif');

            throw new AccessDeniedHttpException('Akun Anda dinonaktifkan. Hubungi administrator.');
        }

        $token = $user->createToken(
            $request->input('device_name') ?: 'web',
            [$user->roleName()->value],
        );

        $user->forceFill(['last_login_at' => now()])->save();
        ActivityLog::record('LOGIN', $user);

        $expiration = config('sanctum.expiration');

        return ApiResponse::success([
            'token' => $token->plainTextToken,
            'token_type' => 'Bearer',
            'expires_at' => $expiration ? now()->addMinutes((int) $expiration)->toIso8601String() : null,
            'user' => (new UserResource($user))->resolve($request),
        ], 'Login berhasil.');
    }

    /** GET /api/auth/me */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load(['role', 'mahasiswaProfile', 'adminProfile']);

        return ApiResponse::success(new UserResource($user));
    }

    /** POST /api/auth/logout  (hanya mencabut token yang sedang dipakai) */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();
        ActivityLog::record('LOGOUT', $request->user());

        return ApiResponse::success(null, 'Logout berhasil.');
    }

    /** PUT /api/auth/password  (cabut semua token lain setelah ganti password) */
    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $user = $request->user();
        $user->forceFill(['password' => $request->input('password')])->save();

        $currentId = $user->currentAccessToken()?->id;
        $user->tokens()->when($currentId, fn ($q) => $q->whereKeyNot($currentId))->delete();

        ActivityLog::record('PASSWORD_CHANGED', $user, $user);

        return ApiResponse::success(null, 'Password berhasil diubah.');
    }
}
