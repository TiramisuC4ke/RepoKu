<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/** Role tidak bisa diubah setelah akun dibuat. Semua field opsional (PATCH). */
class UpdateUserRequest extends FormRequest
{
    public function rules(): array
    {
        $userId = $this->route('user')->id;

        return [
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'email' => ['sometimes', 'required', 'string', 'email', 'max:150', Rule::unique('users', 'email')->ignore($userId)],
            'password' => ['sometimes', 'nullable', 'string', Password::min(8)],

            'nim' => ['sometimes', 'required', 'string', 'max:20', Rule::unique('mahasiswa_profiles', 'nim')->ignore($userId, 'user_id')],
            'program_studi' => ['sometimes', 'required', 'string', 'max:100'],
            'fakultas' => ['sometimes', 'required', 'string', 'max:100'],
            'angkatan' => ['sometimes', 'required', 'integer', 'between:1990,'.(now()->year + 1)],
            'no_hp' => ['sometimes', 'nullable', 'string', 'max:20'],

            'nip' => ['sometimes', 'nullable', 'string', 'max:30', Rule::unique('admin_profiles', 'nip')->ignore($userId, 'user_id')],
            'jabatan' => ['sometimes', 'nullable', 'string', 'max:100'],
        ];
    }
}
