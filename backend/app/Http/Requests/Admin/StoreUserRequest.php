<?php

namespace App\Http\Requests\Admin;

use App\Enums\RoleName;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class StoreUserRequest extends FormRequest
{
    public function rules(): array
    {
        $isMahasiswa = 'required_if:role,'.RoleName::Mahasiswa->value;

        return [
            'role' => ['required', Rule::enum(RoleName::class)],
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'string', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(8)],
            'is_active' => ['sometimes', 'boolean'],

            // Profil mahasiswa
            'nim' => ['nullable', $isMahasiswa, 'string', 'max:20', 'unique:mahasiswa_profiles,nim'],
            'program_studi' => ['nullable', $isMahasiswa, 'string', 'max:100'],
            'fakultas' => ['nullable', $isMahasiswa, 'string', 'max:100'],
            'angkatan' => ['nullable', $isMahasiswa, 'integer', 'between:1990,'.(now()->year + 1)],
            'no_hp' => ['nullable', 'string', 'max:20'],

            // Profil admin
            'nip' => ['nullable', 'string', 'max:30', 'unique:admin_profiles,nip'],
            'jabatan' => ['nullable', 'string', 'max:100'],
        ];
    }
}
