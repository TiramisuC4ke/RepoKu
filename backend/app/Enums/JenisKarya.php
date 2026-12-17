<?php

namespace App\Enums;

enum JenisKarya: string
{
    case Skripsi = 'skripsi';
    case Tesis = 'tesis';
    case Disertasi = 'disertasi';
    case Artikel = 'artikel';
    case Laporan = 'laporan';
    case Lainnya = 'lainnya';

    public function label(): string
    {
        return ucfirst($this->value);
    }
}
