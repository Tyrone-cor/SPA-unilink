<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUsernameIsConfirmed
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && ! $user->hasConfirmedUsername()) {
            // For API/AJAX requests, return JSON error
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Please confirm your username before performing this action.',
                    'requires_username_confirmation' => true,
                ], 403);
            }

            // For web requests, redirect to dashboard with a flag to show the modal
            return redirect()->route('dashboard')->with('show_username_confirmation', true);
        }

        return $next($request);
    }
}
