<?php

namespace App\Http\Middleware;

use App\Enums\RoleName;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

/**
 * Pemakaian di route: ->middleware('role:admin') atau 'role:admin,mahasiswa'.
 */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();
        $allowed = array_map(fn (string $r) => RoleName::from($r), $roles);

        if (! $user || ! $user->hasRole(...$allowed)) {
            throw new AccessDeniedHttpException('Anda tidak memiliki akses ke fitur ini.');
        }

        return $next($request);
    }
}
