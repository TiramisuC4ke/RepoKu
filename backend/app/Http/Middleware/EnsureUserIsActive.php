<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

/** Akun yang dinonaktifkan admin tidak bisa memakai token lamanya. */
class EnsureUserIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user() && ! $request->user()->is_active) {
            throw new AccessDeniedHttpException('Akun Anda dinonaktifkan. Hubungi administrator.');
        }

        return $next($request);
    }
}
