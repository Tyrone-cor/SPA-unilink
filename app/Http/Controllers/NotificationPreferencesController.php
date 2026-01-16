<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class NotificationPreferencesController extends Controller
{
    /**
     * Display the notification preferences page.
     */
    public function show(): Response
    {
        $user = Auth::user();

        return Inertia::render('Settings/NotificationPreferences', [
            'preferences' => $user->getNotificationPreferences(),
            'notificationsEnabled' => $user->notifications_enabled,
            'browserNotificationsEnabled' => $user->browser_notifications_enabled,
        ]);
    }

    /**
     * Get notification preferences (JSON API).
     */
    public function get(): JsonResponse
    {
        $user = Auth::user();

        return response()->json([
            'preferences' => $user->getNotificationPreferences(),
            'notifications_enabled' => $user->notifications_enabled,
            'browser_notifications_enabled' => $user->browser_notifications_enabled,
        ]);
    }

    /**
     * Update notification preferences.
     */
    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'notifications_enabled' => 'sometimes|boolean',
            'browser_notifications_enabled' => 'sometimes|boolean',
            'preferences' => 'sometimes|array',
            'preferences.*' => 'boolean',
        ]);

        $user = Auth::user();

        if (isset($validated['notifications_enabled'])) {
            $user->notifications_enabled = $validated['notifications_enabled'];
        }

        if (isset($validated['browser_notifications_enabled'])) {
            $user->browser_notifications_enabled = $validated['browser_notifications_enabled'];
        }

        if (isset($validated['preferences'])) {
            // Merge with existing preferences
            $currentPreferences = $user->notification_preferences ?? [];
            $user->notification_preferences = array_merge($currentPreferences, $validated['preferences']);
        }

        $user->save();

        return response()->json([
            'success' => true,
            'preferences' => $user->getNotificationPreferences(),
            'notifications_enabled' => $user->notifications_enabled,
            'browser_notifications_enabled' => $user->browser_notifications_enabled,
        ]);
    }
}
