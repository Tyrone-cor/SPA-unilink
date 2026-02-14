<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminReauthenticated
{
    /**
     * Require re-authentication via password confirmation before admin access.
     * Uses Laravel's built-in password confirmation timeout.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $confirmedAt = $request->session()->get('auth.admin_password_confirmed_at');
        $timeout = config('auth.admin_password_timeout', 1800); // 30 minutes

        if (! $confirmedAt || (time() - $confirmedAt) > $timeout) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Admin re-authentication required.',
                    'requires_reauth' => true,
                ], 423);
            }

            // Store intended URL and redirect to admin re-auth
            $request->session()->put('url.intended', $request->url());

            return redirect()->route('admin.reauth');
        }

        return $next($request);
    }
}
