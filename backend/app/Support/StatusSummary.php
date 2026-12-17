<?php

namespace App\Support;

use App\Enums\SubmissionStatus;
use Illuminate\Database\Eloquent\Builder;

class StatusSummary
{
    /**
     * Jumlah pengajuan per status, semua status selalu muncul (0 jika kosong).
     *
     * @return array{total: int, per_status: list<array{value: string, label: string, jumlah: int}>}
     */
    public static function forQuery(Builder $query): array
    {
        $counts = (clone $query)
            ->reorder()
            ->selectRaw('status, COUNT(*) as jumlah')
            ->groupBy('status')
            ->pluck('jumlah', 'status');

        $perStatus = array_map(fn (SubmissionStatus $s) => [
            'value' => $s->value,
            'label' => $s->label(),
            'jumlah' => (int) ($counts[$s->value] ?? 0),
        ], SubmissionStatus::cases());

        return [
            'total' => array_sum(array_column($perStatus, 'jumlah')),
            'per_status' => $perStatus,
        ];
    }
}
