<?php

namespace App\Http\Controllers;

use App\Models\Group;
use App\Models\Organization;
use App\Models\Scholarship;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SearchController extends Controller
{
    /**
     * Live search endpoint for instant suggestions
     */
    public function suggestions(Request $request): JsonResponse
    {
        $query = $request->get('q', '');

        if (strlen($query) < 2) {
            return response()->json([
                'users' => [],
                'organizations' => [],
                'groups' => [],
                'scholarships' => [],
            ]);
        }

        $limit = 5;

        $users = User::query()
            ->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                    ->orWhere('username', 'like', "%{$query}%")
                    ->orWhere('email', 'like', "%{$query}%");
            })
            ->where('id', '!=', auth()->id())
            ->select(['id', 'name', 'username', 'email', 'avatar', 'course_program'])
            ->limit($limit)
            ->get()
            ->map(fn ($user) => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
                'avatar' => $user->avatar ? \Illuminate\Support\Facades\Storage::disk('public')->url($user->avatar) : null,
                'subtitle' => $user->course_program,
                'type' => 'user',
                'url' => route('profile.show', ['user' => $user->id]),
            ]);

        $organizations = Organization::query()
            ->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                    ->orWhere('description', 'like', "%{$query}%");
            })
            ->where('status', 'active')
            ->select(['id', 'name', 'slug', 'logo', 'description'])
            ->limit($limit)
            ->get()
            ->map(fn ($org) => [
                'id' => $org->id,
                'name' => $org->name,
                'slug' => $org->slug,
                'avatar' => $org->logo ? \Illuminate\Support\Facades\Storage::disk('public')->url($org->logo) : null,
                'subtitle' => $org->description ? \Illuminate\Support\Str::limit($org->description, 50) : null,
                'type' => 'organization',
                'url' => route('organizations.show', ['organization' => $org->slug]),
            ]);

        $groups = Group::query()
            ->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                    ->orWhere('description', 'like', "%{$query}%");
            })
            ->where('status', 'active')
            ->where(function ($q) {
                $q->where('visibility', 'public')
                    ->orWhereHas('members', function ($memberQuery) {
                        $memberQuery->where('user_id', auth()->id());
                    });
            })
            ->select(['id', 'name', 'slug', 'logo', 'description', 'visibility'])
            ->limit($limit)
            ->get()
            ->map(fn ($group) => [
                'id' => $group->id,
                'name' => $group->name,
                'slug' => $group->slug,
                'avatar' => $group->logo ? \Illuminate\Support\Facades\Storage::disk('public')->url($group->logo) : null,
                'subtitle' => $group->description ? \Illuminate\Support\Str::limit($group->description, 50) : null,
                'type' => 'group',
                'url' => route('groups.show', ['group' => $group->slug]),
            ]);

        $scholarships = Scholarship::query()
            ->where(function ($q) use ($query) {
                $q->where('title', 'like', "%{$query}%")
                    ->orWhere('provider', 'like', "%{$query}%")
                    ->orWhere('description', 'like', "%{$query}%");
            })
            ->where('status', 'active')
            ->where('deadline', '>=', now())
            ->select(['id', 'title', 'provider', 'deadline', 'amount'])
            ->limit($limit)
            ->get()
            ->map(fn ($scholarship) => [
                'id' => $scholarship->id,
                'name' => $scholarship->title,
                'avatar' => null,
                'subtitle' => $scholarship->provider,
                'type' => 'scholarship',
                'url' => route('scholarships.show', $scholarship->id),
            ]);

        return response()->json([
            'users' => $users,
            'organizations' => $organizations,
            'groups' => $groups,
            'scholarships' => $scholarships,
        ]);
    }

    /**
     * Full search results page
     */
    public function index(Request $request): Response
    {
        $query = $request->get('q', '');
        $type = $request->get('type', 'all');
        $perPage = 12;

        $results = [
            'users' => collect(),
            'organizations' => collect(),
            'groups' => collect(),
            'scholarships' => collect(),
        ];

        if (strlen($query) >= 2) {
            if ($type === 'all' || $type === 'users') {
                $results['users'] = User::query()
                    ->where(function ($q) use ($query) {
                        $q->where('name', 'like', "%{$query}%")
                            ->orWhere('username', 'like', "%{$query}%")
                            ->orWhere('email', 'like', "%{$query}%")
                            ->orWhere('course_program', 'like', "%{$query}%");
                    })
                    ->where('id', '!=', auth()->id())
                    ->select(['id', 'name', 'username', 'email', 'avatar', 'course_program', 'college_department'])
                    ->paginate($type === 'users' ? $perPage : 6, ['*'], 'users_page')
                    ->through(fn ($user) => [
                        'id' => $user->id,
                        'name' => $user->name,
                        'username' => $user->username,
                        'email' => $user->email,
                        'avatar' => $user->avatar ? \Illuminate\Support\Facades\Storage::disk('public')->url($user->avatar) : null,
                        'subtitle' => $user->course_program,
                        'extra' => $user->college_department,
                        'type' => 'user',
                        'url' => route('profile.show', ['user' => $user->id]),
                    ]);
            }

            if ($type === 'all' || $type === 'organizations') {
                $results['organizations'] = Organization::query()
                    ->where(function ($q) use ($query) {
                        $q->where('name', 'like', "%{$query}%")
                            ->orWhere('description', 'like', "%{$query}%");
                    })
                    ->where('status', 'active')
                    ->withCount('activeMembers')
                    ->select(['id', 'name', 'slug', 'logo', 'description'])
                    ->paginate($type === 'organizations' ? $perPage : 6, ['*'], 'orgs_page')
                    ->through(fn ($org) => [
                        'id' => $org->id,
                        'name' => $org->name,
                        'slug' => $org->slug,
                        'avatar' => $org->logo ? \Illuminate\Support\Facades\Storage::disk('public')->url($org->logo) : null,
                        'subtitle' => $org->description ? \Illuminate\Support\Str::limit($org->description, 100) : null,
                        'extra' => $org->active_members_count.' members',
                        'type' => 'organization',
                        'url' => route('organizations.show', ['organization' => $org->slug]),
                    ]);
            }

            if ($type === 'all' || $type === 'groups') {
                $results['groups'] = Group::query()
                    ->where(function ($q) use ($query) {
                        $q->where('name', 'like', "%{$query}%")
                            ->orWhere('description', 'like', "%{$query}%");
                    })
                    ->where('status', 'active')
                    ->where(function ($q) {
                        $q->where('visibility', 'public')
                            ->orWhereHas('members', function ($memberQuery) {
                                $memberQuery->where('user_id', auth()->id());
                            });
                    })
                    ->withCount('activeMembers')
                    ->select(['id', 'name', 'slug', 'logo', 'description', 'visibility'])
                    ->paginate($type === 'groups' ? $perPage : 6, ['*'], 'groups_page')
                    ->through(fn ($group) => [
                        'id' => $group->id,
                        'name' => $group->name,
                        'slug' => $group->slug,
                        'avatar' => $group->logo ? \Illuminate\Support\Facades\Storage::disk('public')->url($group->logo) : null,
                        'subtitle' => $group->description ? \Illuminate\Support\Str::limit($group->description, 100) : null,
                        'extra' => $group->active_members_count.' members',
                        'type' => 'group',
                        'visibility' => $group->visibility,
                        'url' => route('groups.show', ['group' => $group->slug]),
                    ]);
            }

            if ($type === 'all' || $type === 'scholarships') {
                $results['scholarships'] = Scholarship::query()
                    ->where(function ($q) use ($query) {
                        $q->where('title', 'like', "%{$query}%")
                            ->orWhere('provider', 'like', "%{$query}%")
                            ->orWhere('description', 'like', "%{$query}%");
                    })
                    ->where('status', 'active')
                    ->where('deadline', '>=', now())
                    ->select(['id', 'title', 'provider', 'deadline', 'amount', 'description'])
                    ->orderBy('deadline')
                    ->paginate($type === 'scholarships' ? $perPage : 6, ['*'], 'scholarships_page')
                    ->through(fn ($scholarship) => [
                        'id' => $scholarship->id,
                        'name' => $scholarship->title,
                        'avatar' => null,
                        'subtitle' => $scholarship->provider,
                        'extra' => $scholarship->deadline ? 'Deadline: '.$scholarship->deadline->format('M d, Y') : null,
                        'amount' => $scholarship->amount ? '₱'.number_format($scholarship->amount, 0) : null,
                        'type' => 'scholarship',
                        'url' => route('scholarships.show', $scholarship->id),
                    ]);
            }
        }

        return Inertia::render('search/Index', [
            'query' => $query,
            'type' => $type,
            'results' => $results,
        ]);
    }
}
