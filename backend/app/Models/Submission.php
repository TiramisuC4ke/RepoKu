<?php

namespace App\Models;

use App\Enums\JenisKarya;
use App\Enums\SubmissionStatus;
use App\Enums\SwordStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

#[Fillable([
    'mahasiswa_id', 'judul', 'abstrak', 'kata_kunci', 'jenis_karya', 'pembimbing', 'tahun',
    'status', 'catatan_admin', 'reviewed_by', 'reviewed_at', 'submitted_at',
])]
class Submission extends Model
{
    use HasFactory, SoftDeletes;

    protected static function booted(): void
    {
        // Setiap pengajuan punya deposit_key unik sejak dibuat. Kunci ini dipakai
        // saat deposit SWORD agar pengiriman ulang tidak membuat item ganda.
        static::creating(function (Submission $submission) {
            $submission->deposit_key ??= (string) Str::uuid();
        });
    }

    protected function casts(): array
    {
        return [
            'jenis_karya' => JenisKarya::class,
            'status' => SubmissionStatus::class,
            'sword_status' => SwordStatus::class,
            'tahun' => 'integer',
            'eprint_id' => 'integer',
            'sword_attempts' => 'integer',
            'reviewed_at' => 'datetime',
            'submitted_at' => 'datetime',
            'sword_deposited_at' => 'datetime',
            'eprint_synced_at' => 'datetime',
        ];
    }

    public function mahasiswa(): BelongsTo
    {
        return $this->belongsTo(User::class, 'mahasiswa_id');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function files(): HasMany
    {
        return $this->hasMany(SubmissionFile::class);
    }

    public function statusLogs(): HasMany
    {
        return $this->hasMany(SubmissionStatusLog::class)->latest('id');
    }

    public function swordLogs(): HasMany
    {
        return $this->hasMany(SwordLog::class)->latest('id');
    }
}
