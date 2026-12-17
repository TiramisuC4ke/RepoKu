<?php

namespace App\Enums;

/** Status pengiriman pengajuan ke EPrints melalui SWORD API. */
enum SwordStatus: string
{
    case BelumDikirim = 'belum_dikirim';
    case Mengirim = 'mengirim';
    case Terkirim = 'terkirim';
    case Gagal = 'gagal';

    public function label(): string
    {
        return match ($this) {
            self::BelumDikirim => 'Belum Dikirim',
            self::Mengirim => 'Sedang Dikirim',
            self::Terkirim => 'Terkirim ke EPrints',
            self::Gagal => 'Gagal Dikirim',
        };
    }
}
