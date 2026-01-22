<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ConnectionManagementController extends Controller
{
    /**
     * Show the connections management page (people who connected with you)
     */
    public function followers(Request $request): Response
    {
        $user = Auth::user();
        $search = $request->get('search');

        // Get connections with search functionality
        $followersQuery = $user->connections()
            ->orderBy('user_connections.created_at', 'desc');

        if ($search) {
            $followersQuery->where(function ($query) use ($search) {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $followers = $followersQuery->paginate(20)->through(function ($follower) use ($user) {
            return $this->formatUserData($follower, $user);
        });

        return Inertia::render('network/connections', [
            'followers' => $followers,
            'search' => $search,
        ]);
    }

    /**
     * Search connections via AJAX
     */
    public function searchFollowers(Request $request): JsonResponse
    {
        $user = Auth::user();
        $query = $request->get('q', '');

        if (empty($query) || strlen($query) < 1) {
            return response()->json([
                'success' => true,
                'followers' => [],
            ]);
        }

        $followers = $user->connections()
            ->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                    ->orWhere('email', 'like', "%{$query}%");
            })
            ->orderBy('user_connections.created_at', 'desc')
            ->limit(10)
            ->get()
            ->map(function ($follower) {
                return [
                    'id' => $follower->id,
                    'name' => $follower->name,
                    'email' => $follower->email,
                    'bio' => $follower->bio,
                    'avatar_url' => $follower->avatar
                        ? Storage::disk('public')->url($follower->avatar)
                        : '/default-avatar.svg',
                    'profile_url' => $follower->profile_url,
                    'has_complete_profile' => $follower->hasCompleteProfile(),
                ];
            });

        return response()->json([
            'success' => true,
            'followers' => $followers,
        ]);
    }

    /**
     * Search connected users via AJAX
     */
    public function searchFollowing(Request $request): JsonResponse
    {
        $user = Auth::user();
        $tab = $request->get('tab', 'users');
        $query = $request->get('q', '');

        if (empty($query) || strlen($query) < 1) {
            return response()->json([
                'success' => true,
                'results' => [],
            ]);
        }

        $results = [];

        switch ($tab) {
            case 'users':
                $results = $this->searchFollowingUsers($user, $query);
                break;
            case 'organizations':
                $results = $this->searchFollowingOrganizations($user, $query);
                break;
            case 'groups':
                $results = $this->searchFollowingGroups($user, $query);
                break;
            case 'discover':
                $results = $this->searchDiscoverUsers($user, $query);
                break;
        }

        return response()->json([
            'success' => true,
            'results' => $results,
        ]);
    }

    private function searchFollowingUsers(User $user, string $query): array
    {
        return $user->connectedWith()
            ->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                    ->orWhere('email', 'like', "%{$query}%")
                    ->orWhere('bio', 'like', "%{$query}%");
            })
            ->orderBy('user_connections.created_at', 'desc')
            ->limit(10)
            ->get()
            ->map(function ($connectedUser) {
                return [
                    'id' => $connectedUser->id,
                    'name' => $connectedUser->name,
                    'email' => $connectedUser->email,
                    'bio' => $connectedUser->bio,
                    'avatar_url' => $connectedUser->avatar
                        ? Storage::disk('public')->url($connectedUser->avatar)
                        : '/default-avatar.svg',
                    'profile_url' => $connectedUser->profile_url,
                    'type' => 'user',
                    'has_complete_profile' => $connectedUser->hasCompleteProfile(),
                ];
            })
            ->toArray();
    }

    private function searchFollowingOrganizations(User $user, string $query): array
    {
        return $user->activeOrganizations()
            ->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                    ->orWhere('description', 'like', "%{$query}%");
            })
            ->orderBy('organization_members.joined_at', 'desc')
            ->limit(10)
            ->get()
            ->map(function ($organization) {
                return [
                    'id' => $organization->id,
                    'name' => $organization->name,
                    'description' => $organization->description,
                    'logo_url' => $organization->logo
                        ? Storage::disk('public')->url($organization->logo)
                        : '/default-avatar.svg',
                    'profile_url' => route('organizations.show', $organization),
                    'members_count' => $organization->activeMembers()->count(),
                    'type' => 'organization',
                ];
            })
            ->toArray();
    }

    private function searchFollowingGroups(User $user, string $query): array
    {
        return $user->activeGroups()
            ->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                    ->orWhere('description', 'like', "%{$query}%");
            })
            ->orderBy('group_members.joined_at', 'desc')
            ->limit(10)
            ->get()
            ->map(function ($group) {
                return [
                    'id' => $group->id,
                    'name' => $group->name,
                    'description' => $group->description,
                    'logo_url' => $group->logo
                        ? Storage::disk('public')->url($group->logo)
                        : '/default-avatar.svg',
                    'profile_url' => route('groups.show', $group),
                    'members_count' => $group->activeMembers()->count(),
                    'type' => 'group',
                ];
            })
            ->toArray();
    }

    private function searchDiscoverUsers(User $user, string $query): array
    {
        $connectedIds = $user->connectedWith()->pluck('users.id')->toArray();

        return User::where('id', '!=', $user->id)
            ->whereNotIn('id', $connectedIds)
            ->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                    ->orWhere('email', 'like', "%{$query}%")
                    ->orWhere('bio', 'like', "%{$query}%");
            })
            ->orderBy('updated_at', 'desc')
            ->limit(10)
            ->get()
            ->map(function ($discoverUser) {
                return [
                    'id' => $discoverUser->id,
                    'name' => $discoverUser->name,
                    'email' => $discoverUser->email,
                    'bio' => $discoverUser->bio,
                    'avatar_url' => $discoverUser->avatar
                        ? Storage::disk('public')->url($discoverUser->avatar)
                        : '/default-avatar.svg',
                    'profile_url' => $discoverUser->profile_url,
                    'connections_count' => $discoverUser->connections()->count(),
                    'type' => 'discover_user',
                    'has_complete_profile' => $discoverUser->hasCompleteProfile(),
                ];
            })
            ->toArray();
    }

    /**
     * Show the connected users management page with tabs
     */
    public function following(Request $request): Response
    {
        $user = Auth::user();
        $tab = $request->get('tab', 'users');
        $search = $request->get('search');
        $sort = $request->get('sort', 'recent');

        $data = [
            'currentTab' => $tab,
            'search' => $search,
            'sort' => $sort,
        ];

        switch ($tab) {
            case 'users':
                $data['following'] = $this->getFollowingUsers($user, $search, $request);
                break;
            case 'organizations':
                $data['organizations'] = $this->getFollowedOrganizations($user, $search, $request);
                break;
            case 'groups':
                $data['groups'] = $this->getFollowedGroups($user, $search, $request);
                break;
            case 'discover':
                $data['discoverUsers'] = $this->getDiscoverUsers($user, $search, $sort, $request);
                break;
        }

        return Inertia::render('network/connected', $data);
    }

    /**
     * Get users that the current user is connected with
     */
    private function getFollowingUsers(User $user, ?string $search, Request $request)
    {
        $query = $user->connectedWith()
            ->orderBy('user_connections.created_at', 'desc');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        return $query->paginate(20)->through(function ($item) use ($user) {
            return $this->formatUserData($item, $user);
        });
    }

    /**
     * Get organizations that the current user is a member of
     */
    private function getFollowedOrganizations(User $user, ?string $search, Request $request)
    {
        $query = $user->activeOrganizations()
            ->orderBy('organization_members.joined_at', 'desc');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        return $query->paginate(20)->through(function ($organization) {
            return [
                'id' => $organization->id,
                'name' => $organization->name,
                'slug' => $organization->slug,
                'description' => $organization->description,
                'logo' => $organization->logo,
                'logo_url' => $organization->logo
                    ? Storage::disk('public')->url($organization->logo)
                    : '/default-avatar.svg',
                'website' => $organization->website,
                'members_count' => $organization->activeMembers()->count(),
                'posts_count' => $organization->posts()->count(),
                'joined_at' => $organization->pivot->joined_at,
                'role' => $organization->pivot->role,
            ];
        });
    }

    /**
     * Get groups that the current user is a member of
     */
    private function getFollowedGroups(User $user, ?string $search, Request $request)
    {
        $query = $user->activeGroups()
            ->orderBy('group_members.joined_at', 'desc');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        return $query->paginate(20)->through(function ($group) use ($user) {
            return [
                'id' => $group->id,
                'name' => $group->name,
                'slug' => $group->slug,
                'description' => $group->description,
                'logo' => $group->logo,
                'logo_url' => $group->logo
                    ? Storage::disk('public')->url($group->logo)
                    : '/default-avatar.svg',
                'visibility' => $group->visibility,
                'members_count' => $group->activeMembers()->count(),
                'posts_count' => $group->approvedPosts()->count(),
                'joined_at' => $group->pivot->joined_at,
                'role' => $group->pivot->role,
                'organization' => $group->organization ? [
                    'id' => $group->organization->id,
                    'name' => $group->organization->name,
                ] : null,
                'can_moderate' => $group->userCanModerate($user),
                'created_by' => $group->created_by,
            ];
        });
    }

    /**
     * Get all users for discovery with connection status
     */
    private function getDiscoverUsers(User $currentUser, ?string $search, string $sort, Request $request)
    {
        $query = User::where('id', '!=', $currentUser->id);

        // Apply search filter
        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('bio', 'like', "%{$search}%");
            });
        }

        // Apply sorting
        switch ($sort) {
            case 'popular':
                $query->withCount('followers')
                    ->orderBy('followers_count', 'desc')
                    ->orderBy('created_at', 'desc');
                break;
            case 'new':
                $query->orderBy('created_at', 'desc');
                break;
            case 'active':
                $query->withCount('posts')
                    ->orderBy('posts_count', 'desc')
                    ->orderBy('updated_at', 'desc');
                break;
            case 'recent':
            default:
                $query->orderBy('updated_at', 'desc');
                break;
        }

        $connectedIds = $currentUser->connectedWith()->pluck('users.id')->toArray();

        return $query->paginate(20)->through(function ($user) use ($connectedIds, $currentUser) {
            $userData = $this->formatUserData($user, $currentUser);
            $userData['is_connected_by_current_user'] = in_array($user->id, $connectedIds);

            // Get mutual connections
            $mutualConnections = $currentUser->connections()
                ->whereIn('users.id', $user->connections()->pluck('users.id'))
                ->limit(3)
                ->get(['users.id', 'users.name']);

            $userData['mutual_connections'] = $mutualConnections->toArray();
            $userData['mutual_connections_count'] = $currentUser->connections()
                ->whereIn('users.id', $user->connections()->pluck('users.id'))
                ->count();
            $userData['recently_active'] = $user->updated_at->diffInDays() < 7;

            return $userData;
        });
    }

    /**
     * Format user data for API/Inertia response
     */
    private function formatUserData(User $user, User $currentUser): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'email' => $user->email,
            'bio' => $user->bio,
            'avatar' => $user->avatar,
            'avatar_url' => $user->avatar
                ? Storage::disk('public')->url($user->avatar)
                : '/default-avatar.svg',
            'profile_url' => $user->profile_url,
            'connections_count' => $user->connections()->count(),
            'connected_count' => $user->connectedWith()->count(),
            'posts_count' => $user->posts()->count(),
            'has_complete_profile' => $user->hasCompleteProfile(),
            'is_connected' => $currentUser->isConnectedWith($user),
            'connected_at' => $user->pivot?->created_at,
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
        ];
    }
}
