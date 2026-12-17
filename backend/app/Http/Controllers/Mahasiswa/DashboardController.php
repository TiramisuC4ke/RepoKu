<?php

namespace App\Http\Controllers\Mahasiswa;

use App\Http\Controllers\Controller;
use App\Http\Resources\SubmissionResource;
use App\Http\Responses\ApiResponse;
use App\Support\StatusSummary;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /** GET /api/mahasiswa/dashboard */
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user()->load('mahasiswaProfile');

        $terbaru = $user->submissions()->latest('updated_at')->limit(5)->get();

        return ApiResponse::success([
            'mahasiswa' => [
                'name' => $user->name,
                'nim' => $user->mahasiswaProfile?->nim,
                'program_studi' => $user->mahasiswaProfile?->program_studi,
            ],
            'pengajuan' => StatusSummary::forQuery($user->submissions()->getQuery()),
            'pengajuan_terbaru' => SubmissionResource::collection($terbaru)->resolve($request),
        ]);
    }
}
