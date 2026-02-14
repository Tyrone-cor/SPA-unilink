<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTwoFactorEnabled
{
    /**
     * Ensure 2FA is enabled before accessing admin panel.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login');
        }

        // Check if 2FA is confirmed/enabled
        if (! $user->two_factor_confirmed_at) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Two-factor authentication must be enabled to access the admin panel.',
                    'redirect' => route('two-factor.show'),
                ], 403);
            }

            return redirect()->route('two-factor.show')->with(
                'error',
                'You must enable two-factor authentication before accessing the admin panel.'
            );
        }

        return $next($request);
    }
}
