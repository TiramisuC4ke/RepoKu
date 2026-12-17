<?php

namespace App\Http\Controllers\Admin;

use App\Enums\RoleName;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Http\Responses\ApiResponse;
use App\Models\ActivityLog;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Pengelolaan akun mahasiswa dan administrator (khusus admin). */
class UserController extends Controller
{
    private const MAHASISWA_FIELDS = ['nim', 'program_studi', 'fakultas', 'angkatan', 'no_hp'];

    private const ADMIN_FIELDS = ['nip', 'jabatan'];

    /** GET /api/admin/users?role=mahasiswa&q=bayu&is_active=1&per_page=15 */
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'role' => ['nullable', Rule::enum(RoleName::class)],
            'q' => ['nullable', 'string', 'max:100'],
            'is_active' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'between:1,100'],
        ]);

        $users = User::query()
            ->with(['role', 'mahasiswaProfile', 'adminProfile'])
            ->when($filters['role'] ?? null, fn ($q, $role) => $q->withRole(RoleName::from($role)))
            ->when(isset($filters['is_active']), fn ($q) => $q->where('is_active', (bool) $filters['is_active']))
            ->when($filters['q'] ?? null, function ($q, $term) {
                $q->where(function ($q) use ($term) {
                    $q->where('name', 'like', "%{$term}%")
                        ->orWhere('email', 'like', "%{$term}%")
                        ->orWhereHas('mahasiswaProfile', fn ($p) => $p->where('nim', 'like', "%{$term}%"));
                });
            })
            ->latest('id')
            ->paginate($filters['per_page'] ?? 15);

        return ApiResponse::paginated($users, UserResource::class);
    }

    /** POST /api/admin/users */
    public function store(StoreUserRequest $request): JsonResponse
    {
        $data = $request->validated();
        $role = RoleName::from($data['role']);

        $user = DB::transaction(function () use ($data, $role) {
            $user = User::create([
                'role_id' => Role::idFor($role),
                'name' => $data['name'],
                'email' => strtolower($data['email']),
                'password' => $data['password'],
                'is_active' => $data['is_active'] ?? true,
            ]);

            if ($role === RoleName::Mahasiswa) {
                $user->mahasiswaProfile()->create(Arr::only($data, self::MAHASISWA_FIELDS));
            } else {
                $user->adminProfile()->create(Arr::only($data, self::ADMIN_FIELDS));
            }

            return $user;
        });

        ActivityLog::record('USER_CREATED', $request->user(), $user, "Membuat akun {$role->value}: {$user->email}");

        return ApiResponse::success(
            new UserResource($user->load(['role', 'mahasiswaProfile', 'adminProfile'])),
            'Akun berhasil dibuat.',
            201,
        );
    }

    /** GET /api/admin/users/{user} */
    public function show(User $user): JsonResponse
    {
        return ApiResponse::success(new UserResource($user->load(['role', 'mahasiswaProfile', 'adminProfile'])));
    }

    /** PATCH /api/admin/users/{user} */
    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        $data = $request->validated();

        DB::transaction(function () use ($user, $data) {
            $account = Arr::only($data, ['name', 'email', 'password']);
            if (isset($account['email'])) {
                $account['email'] = strtolower($account['email']);
            }
            if (empty($account['password'])) {
                unset($account['password']);
            }
            $user->update($account);

            if ($user->isMahasiswa()) {
                $profile = Arr::only($data, self::MAHASISWA_FIELDS);
                if ($profile) {
                    $user->mahasiswaProfile()->updateOrCreate(['user_id' => $user->id], $profile);
                }
            } else {
                $profile = Arr::only($data, self::ADMIN_FIELDS);
                if ($profile) {
                    $user->adminProfile()->updateOrCreate(['user_id' => $user->id], $profile);
                }
            }

            if (! empty($data['password'])) {
                $user->tokens()->delete(); // paksa login ulang dengan password baru
            }
        });

        ActivityLog::record('USER_UPDATED', request()->user(), $user, "Mengubah akun: {$user->email}");

        return ApiResponse::success(
            new UserResource($user->refresh()->load(['role', 'mahasiswaProfile', 'adminProfile'])),
            'Akun berhasil diperbarui.',
        );
    }

    /** PATCH /api/admin/users/{user}/status  body: { "is_active": false } */
    public function updateStatus(Request $request, User $user): JsonResponse
    {
        $data = $request->validate(['is_active' => ['required', 'boolean']]);
        $active = (bool) $data['is_active'];

        if (! $active && $user->is($request->user())) {
            throw ValidationException::withMessages([
                'is_active' => ['Anda tidak bisa menonaktifkan akun sendiri.'],
            ]);
        }

        $user->forceFill(['is_active' => $active])->save();

        if (! $active) {
            $user->tokens()->delete(); // keluarkan dari semua perangkat
        }

        ActivityLog::record($active ? 'USER_ACTIVATED' : 'USER_DEACTIVATED', $request->user(), $user, $user->email);

        return ApiResponse::success(
            new UserResource($user->load(['role', 'mahasiswaProfile', 'adminProfile'])),
            $active ? 'Akun diaktifkan.' : 'Akun dinonaktifkan.',
        );
    }
}
