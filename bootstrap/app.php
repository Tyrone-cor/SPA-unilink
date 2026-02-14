<?php

use App\Http\Middleware\EnsureAdminReauthenticated;
use App\Http\Middleware\EnsureIsAdmin;
use App\Http\Middleware\EnsureTwoFactorEnabled;
use App\Http\Middleware\EnsureUsernameIsConfirmed;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Routing\Exceptions\InvalidSignatureException;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        then: function () {
            Route::middleware('web')
                ->group(base_path('routes/admin.php'));
        },
    )
    ->withEvents(
        // Completely disable event auto-discovery
        // Listeners are manually registered in EventServiceProvider
        discover: false,
    )
    ->withBroadcasting(
        __DIR__.'/../routes/channels.php',
        ['middleware' => ['web', 'auth']],
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        $middleware->web(append: [
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->alias([
            'username.confirmed' => EnsureUsernameIsConfirmed::class,
            'admin' => EnsureIsAdmin::class,
            'admin.2fa' => EnsureTwoFactorEnabled::class,
            'admin.reauth' => EnsureAdminReauthenticated::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Handle expired or invalid email verification links
        $exceptions->render(function (InvalidSignatureException $e) {
            if (request()->is('email/verify/*')) {
                return Inertia::render('auth/verify-email-expired', [
                    'status' => session('status'),
                    'error' => 'This verification link has expired or is invalid.',
                ])->toResponse(request())->setStatusCode(403);
            }
        });
    })->create();
