<?php

namespace App\Http\Controllers\Admin;

use App\Enums\RoleName;
use App\Enums\SubmissionStatus;
use App\Enums\SwordStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\SubmissionResource;
use App\Http\Responses\ApiResponse;
use App\Models\Submission;
use App\Models\User;
use App\Support\StatusSummary;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    /** GET /api/admin/dashboard */
    public function __invoke(): JsonResponse
    {
        $antrean = Submission::query()
            ->with('mahasiswa.mahasiswaProfile')
            ->where('status', SubmissionStatus::Diajukan)
            ->oldest('submitted_at')
            ->limit(5)
            ->get();

        return ApiResponse::success([
            'mahasiswa' => [
                'total' => User::withRole(RoleName::Mahasiswa)->count(),
                'aktif' => User::withRole(RoleName::Mahasiswa)->where('is_active', true)->count(),
            ],
            'pengajuan' => StatusSummary::forQuery(Submission::query()),
            'gagal_kirim_eprints' => Submission::where('sword_status', SwordStatus::Gagal)->count(),
            'antrean_pemeriksaan' => SubmissionResource::collection($antrean)->resolve(request()),
        ]);
    }
}
