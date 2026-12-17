<?php

namespace App\Exceptions;

use App\Http\Responses\ApiResponse;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;
use Throwable;

/** Mengubah semua exception pada route /api/* menjadi format error standar. */
class ApiExceptionRenderer
{
    public static function render(Throwable $e): ?JsonResponse
    {
        if ($e instanceof HttpResponseException) {
            return null; // sudah berupa respons, biarkan Laravel yang mengirim
        }

        return match (true) {
            $e instanceof ValidationException => ApiResponse::error(
                'Data yang dikirim tidak valid.', 422, $e->errors()
            ),
            $e instanceof AuthenticationException => ApiResponse::error(
                'Anda belum login atau sesi telah berakhir.', 401
            ),
            $e instanceof AuthorizationException => ApiResponse::error('Anda tidak memiliki akses ke fitur ini.', 403),
            $e instanceof ModelNotFoundException => ApiResponse::error('Data tidak ditemukan.', 404),
            $e instanceof AccessDeniedHttpException => ApiResponse::error(
                $e->getMessage() !== '' && $e->getMessage() !== 'This action is unauthorized.'
                    ? $e->getMessage()
                    : 'Anda tidak memiliki akses ke fitur ini.',
                403
            ),
            $e instanceof NotFoundHttpException => ApiResponse::error('Data atau endpoint tidak ditemukan.', 404),
            $e instanceof MethodNotAllowedHttpException => ApiResponse::error('Metode HTTP tidak diizinkan.', 405),
            $e instanceof TooManyRequestsHttpException => ApiResponse::error(
                'Terlalu banyak percobaan. Coba lagi dalam beberapa saat.', 429
            ),
            $e instanceof HttpExceptionInterface => ApiResponse::error(
                $e->getMessage() ?: 'Permintaan tidak dapat diproses.', $e->getStatusCode()
            ),
            default => ApiResponse::error(
                config('app.debug') ? $e->getMessage() : 'Terjadi kesalahan pada server.', 500
            ),
        };
    }
}
