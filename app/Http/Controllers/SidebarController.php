<?php

namespace App\Http\Controllers;

use App\Http\Resources\ChatConversationResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class SidebarController extends Controller
{
    /**
     * Get recent conversations for the sidebar (limited to 10)
     */
    public function recentConversations(Request $request): JsonResponse
    {
        $user = $request->user();

        $conversations = $user->activeChatConversations()
            ->with(['activeParticipants.user', 'latestMessage.user', 'latestMessage.attachments'])
            ->orderByDesc('last_message_at')
            ->limit(10)
            ->get();

        return response()->json([
            'conversations' => ChatConversationResource::collection($conversations),
        ]);
    }

    /**
     * Get suggested connections for the sidebar (users not connected with)
     */
    public function suggestedConnections(Request $request): JsonResponse
    {
        $currentUser = $request->user();

        // Get IDs of users the current user is already connected with
        $connectedIds = $currentUser->connectedWith()->pluck('users.id')->toArray();
        $connectionIds = $currentUser->connections()->pluck('users.id')->toArray();
        $excludeIds = array_merge($connectedIds, $connectionIds, [$currentUser->id]);

        // Get suggested users: prioritize users with mutual connections, then recently active
        $suggestedUsers = User::whereNotIn('id', $excludeIds)
            ->withCount(['followers', 'posts'])
            ->orderByDesc('updated_at')
            ->limit(10)
            ->get()
            ->map(function ($user) use ($currentUser) {
                // Get mutual connections count
                $mutualConnectionsCount = $currentUser->connections()
                    ->whereIn('users.id', $user->connections()->pluck('users.id'))
                    ->count();

                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'bio' => $user->bio,
                    'avatar' => $user->avatar,
                    'avatar_url' => $user->avatar
                        ? Storage::disk('public')->url($user->avatar)
                        : '/default-avatar.svg',
                    'profile_url' => route('profile.show', $user),
                    'connections_count' => $user->followers_count ?? 0,
                    'posts_count' => $user->posts_count ?? 0,
                    'mutual_connections_count' => $mutualConnectionsCount,
                    'recently_active' => $user->updated_at->diffInDays() < 7,
                ];
            })
            // Sort by mutual connections first, then by recent activity
            ->sortByDesc('mutual_connections_count')
            ->values();

        return response()->json([
            'suggestions' => $suggestedUsers,
        ]);
    }
}
