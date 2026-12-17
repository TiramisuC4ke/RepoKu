<?php

namespace App\Models;

use App\Enums\RoleName;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'label', 'description'])]
class Role extends Model
{
    protected function casts(): array
    {
        return ['name' => RoleName::class];
    }

    public static function idFor(RoleName $role): int
    {
        return static::query()->where('name', $role->value)->valueOrFail('id');
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
