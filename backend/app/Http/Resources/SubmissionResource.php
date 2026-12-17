<?php

namespace App\Http\Resources;

use App\Models\Submission;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Submission */
class SubmissionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'judul' => $this->judul,
            'abstrak' => $this->abstrak,
            'kata_kunci' => $this->kata_kunci,
            'jenis_karya' => ['value' => $this->jenis_karya->value, 'label' => $this->jenis_karya->label()],
            'pembimbing' => $this->pembimbing,
            'tahun' => $this->tahun,
            'status' => ['value' => $this->status->value, 'label' => $this->status->label()],
            'catatan_admin' => $this->catatan_admin,
            'eprints' => [
                'eprint_id' => $this->eprint_id,
                'eprint_status' => $this->eprint_status,
                'sword_status' => ['value' => $this->sword_status->value, 'label' => $this->sword_status->label()],
            ],
            'mahasiswa' => $this->whenLoaded('mahasiswa', fn () => [
                'id' => $this->mahasiswa->id,
                'name' => $this->mahasiswa->name,
                'nim' => $this->mahasiswa->mahasiswaProfile?->nim,
            ]),
            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'reviewed_at' => $this->reviewed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
