<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Http\Request;

#[Fillable(['user_id', 'action', 'entity', 'entity_id', 'description', 'ip_address', 'user_agent'])]
class ActivityLog extends Model
{
    const UPDATED_AT = null;

    public static function record(
        string $action,
        ?User $user = null,
        ?Model $entity = null,
        ?string $description = null,
        ?Request $request = null,
    ): self {
        $request ??= request();

        return static::create([
            'user_id' => $user?->getKey(),
            'action' => $action,
            'entity' => $entity?->getTable(),
            'entity_id' => $entity?->getKey(),
            'description' => $description,
            'ip_address' => $request?->ip(),
            'user_agent' => $request ? substr((string) $request->userAgent(), 0, 255) : null,
        ]);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
