<?php

namespace App\Http\Resources;

use App\Enums\RoleName;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $role = $this->roleName();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => [
                'name' => $role->value,
                'label' => $role->label(),
            ],
            'is_active' => $this->is_active,
            'profile' => match ($role) {
                RoleName::Mahasiswa => $this->mahasiswaProfile ? [
                    'nim' => $this->mahasiswaProfile->nim,
                    'program_studi' => $this->mahasiswaProfile->program_studi,
                    'fakultas' => $this->mahasiswaProfile->fakultas,
                    'angkatan' => $this->mahasiswaProfile->angkatan,
                    'no_hp' => $this->mahasiswaProfile->no_hp,
                ] : null,
                RoleName::Admin => $this->adminProfile ? [
                    'nip' => $this->adminProfile->nip,
                    'jabatan' => $this->adminProfile->jabatan,
                ] : null,
            },
            'last_login_at' => $this->last_login_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
