<?php

namespace App\Http\Controllers;

use App\Events\UserConnectionCreated;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ConnectionController extends Controller
{
    /**
     * Connect with a user
     */
    public function follow(User $user): RedirectResponse
    {
        $currentUser = Auth::user();

        if ($currentUser->id === $user->id) {
            return back()->with('error', 'You cannot connect with yourself.');
        }

        if ($currentUser->isFollowingUser($user)) {
            return back()->with('error', 'You are already connected with this user.');
        }

        $currentUser->followUser($user);

        // Dispatch notification event
        event(new UserConnectionCreated($currentUser, $user));

        return back()->with('success', "You are now connected with {$user->name}!");
    }

    /**
     * Disconnect from a user
     */
    public function unfollow(User $user): RedirectResponse
    {
        $currentUser = Auth::user();

        if (! $currentUser->isFollowingUser($user)) {
            return back()->with('error', 'You are not connected with this user.');
        }

        $currentUser->unfollowUser($user);

        return back()->with('success', "You have disconnected from {$user->name}.");
    }

    /**
     * Show connections of a user
     */
    public function followers(User $user): Response
    {
        $followers = $user->connections()
            ->orderBy('user_connections.created_at', 'desc')
            ->paginate(20);

        return Inertia::render('network/user-connections', [
            'user' => $user,
            'followers' => $followers,
        ]);
    }

    /**
     * Show users that a user is connected with
     */
    public function following(User $user): Response
    {
        $following = $user->connectedWith()
            ->orderBy('user_connections.created_at', 'desc')
            ->paginate(20);

        return Inertia::render('network/user-connected', [
            'user' => $user,
            'following' => $following,
        ]);
    }

    /**
     * Toggle connect status via AJAX
     */
    public function toggleFollow(User $user): JsonResponse
    {
        $currentUser = Auth::user();

        if ($currentUser->id === $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'You cannot connect with yourself.',
            ], 400);
        }

        $isFollowing = $currentUser->isFollowingUser($user);

        if ($isFollowing) {
            $currentUser->unfollowUser($user);
            $message = "You have disconnected from {$user->name}.";
        } else {
            $currentUser->followUser($user);
            // Dispatch notification event
            event(new UserConnectionCreated($currentUser, $user));
            $message = "You are now connected with {$user->name}!";
        }

        return response()->json([
            'success' => true,
            'is_connected' => ! $isFollowing,
            'connections_count' => $user->connections()->count(),
            'message' => $message,
        ]);
    }
}
