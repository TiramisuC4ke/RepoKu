<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['submission_id', 'file_type', 'original_name', 'stored_path', 'mime_type', 'size_bytes', 'checksum_sha256'])]
class SubmissionFile extends Model
{
    protected function casts(): array
    {
        return ['size_bytes' => 'integer'];
    }

    public function submission(): BelongsTo
    {
        return $this->belongsTo(Submission::class);
    }
}
