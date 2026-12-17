<?php

namespace App\Enums;

/**
 * Status pengajuan di aplikasi.
 *
 * draft -> diajukan -> (revisi -> diajukan)* -> disetujui -> dipublikasikan
 *                   \-> ditolak
 */
enum SubmissionStatus: string
{
    case Draft = 'draft';
    case Diajukan = 'diajukan';
    case Revisi = 'revisi';
    case Disetujui = 'disetujui';
    case Ditolak = 'ditolak';
    case Dipublikasikan = 'dipublikasikan';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Draft',
            self::Diajukan => 'Menunggu Pemeriksaan',
            self::Revisi => 'Perlu Revisi',
            self::Disetujui => 'Disetujui',
            self::Ditolak => 'Ditolak',
            self::Dipublikasikan => 'Dipublikasikan',
        };
    }

    /** @return list<self> status tujuan yang diizinkan dari status ini */
    public function allowedTransitions(): array
    {
        return match ($this) {
            self::Draft => [self::Diajukan],
            self::Diajukan => [self::Revisi, self::Disetujui, self::Ditolak],
            self::Revisi => [self::Diajukan],
            self::Disetujui => [self::Dipublikasikan],
            self::Ditolak, self::Dipublikasikan => [],
        };
    }

    public function canTransitionTo(self $to): bool
    {
        return in_array($to, $this->allowedTransitions(), true);
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
