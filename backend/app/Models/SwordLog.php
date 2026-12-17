<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'submission_id', 'action', 'http_method', 'url', 'http_status', 'success',
    'duration_ms', 'request_summary', 'response_body', 'error_message',
])]
class SwordLog extends Model
{
    const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['success' => 'boolean'];
    }

    public function submission(): BelongsTo
    {
        return $this->belongsTo(Submission::class);
    }
}
