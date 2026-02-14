<?php

namespace App\Services\Admin;

use App\Models\Comment;
use App\Models\Group;
use App\Models\Organization;
use App\Models\OrganizationRequest;
use App\Models\Post;
use App\Models\Reaction;
use App\Models\ReportedPost;
use App\Models\Scholarship;
use App\Models\Share;
use App\Models\User;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Support\Facades\DB;

class AnalyticsService
{
    /**
     * Get overview statistics for the dashboard.
     *
     * @return array<string, mixed>
     */
    public function getOverviewStats(): array
    {
        return [
            'totalUsers' => User::count(),
            'totalPosts' => Post::count(),
            'totalOrganizations' => Organization::count(),
            'totalGroups' => Group::count(),
            'totalScholarships' => Scholarship::count(),
            'totalComments' => Comment::count(),
            'totalReactions' => Reaction::count(),
            'totalShares' => Share::count(),
            'pendingReports' => ReportedPost::count(),
            'pendingOrgRequests' => OrganizationRequest::pending()->count(),
            'activeUsersToday' => User::where('updated_at', '>=', now()->startOfDay())->count(),
            'newUsersToday' => User::whereDate('created_at', today())->count(),
            'newUsersThisWeek' => User::where('created_at', '>=', now()->startOfWeek())->count(),
            'newUsersThisMonth' => User::where('created_at', '>=', now()->startOfMonth())->count(),
        ];
    }

    /**
     * Get user registration trends over time.
     *
     * @return array<int, array{date: string, count: int}>
     */
    public function getUserRegistrationTrends(int $days = 30): array
    {
        $startDate = now()->subDays($days)->startOfDay();

        $registrations = User::where('created_at', '>=', $startDate)
            ->select(DB::raw('DATE(created_at) as date'), DB::raw('COUNT(*) as count'))
            ->groupBy('date')
            ->orderBy('date')
            ->get()
            ->keyBy('date');

        $period = CarbonPeriod::create($startDate, now());

        return collect($period)->map(fn (Carbon $date) => [
            'date' => $date->format('Y-m-d'),
            'count' => $registrations->get($date->format('Y-m-d'))?->count ?? 0,
        ])->values()->toArray();
    }

    /**
     * Get post activity trends over time.
     *
     * @return array<int, array{date: string, posts: int, comments: int, reactions: int}>
     */
    public function getContentActivityTrends(int $days = 30): array
    {
        $startDate = now()->subDays($days)->startOfDay();

        $posts = Post::where('created_at', '>=', $startDate)
            ->select(DB::raw('DATE(created_at) as date'), DB::raw('COUNT(*) as count'))
            ->groupBy('date')
            ->get()
            ->keyBy('date');

        $comments = Comment::where('created_at', '>=', $startDate)
            ->select(DB::raw('DATE(created_at) as date'), DB::raw('COUNT(*) as count'))
            ->groupBy('date')
            ->get()
            ->keyBy('date');

        $reactions = Reaction::where('created_at', '>=', $startDate)
            ->select(DB::raw('DATE(created_at) as date'), DB::raw('COUNT(*) as count'))
            ->groupBy('date')
            ->get()
            ->keyBy('date');

        $period = CarbonPeriod::create($startDate, now());

        return collect($period)->map(fn (Carbon $date) => [
            'date' => $date->format('Y-m-d'),
            'posts' => $posts->get($date->format('Y-m-d'))?->count ?? 0,
            'comments' => $comments->get($date->format('Y-m-d'))?->count ?? 0,
            'reactions' => $reactions->get($date->format('Y-m-d'))?->count ?? 0,
        ])->values()->toArray();
    }

    /**
     * Get top active departments.
     *
     * @return array<int, array{department: string, users: int, posts: int}>
     */
    public function getTopDepartments(int $limit = 10): array
    {
        return User::whereNotNull('college_department')
            ->where('college_department', '!=', '')
            ->leftJoin('posts', 'users.id', '=', 'posts.user_id')
            ->select(
                'college_department as department',
                DB::raw('COUNT(DISTINCT users.id) as users'),
                DB::raw('COUNT(posts.id) as posts'),
            )
            ->groupBy('college_department')
            ->orderByDesc('users')
            ->limit($limit)
            ->get()
            ->toArray();
    }

    /**
     * Get growth rate percentages.
     *
     * @return array<string, float>
     */
    public function getGrowthRates(): array
    {
        $thisMonth = now()->startOfMonth();
        $lastMonth = now()->subMonth()->startOfMonth();
        $lastMonthEnd = now()->subMonth()->endOfMonth();

        $usersThisMonth = User::where('created_at', '>=', $thisMonth)->count();
        $usersLastMonth = User::whereBetween('created_at', [$lastMonth, $lastMonthEnd])->count();

        $postsThisMonth = Post::where('created_at', '>=', $thisMonth)->count();
        $postsLastMonth = Post::whereBetween('created_at', [$lastMonth, $lastMonthEnd])->count();

        $orgsThisMonth = Organization::where('created_at', '>=', $thisMonth)->count();
        $orgsLastMonth = Organization::whereBetween('created_at', [$lastMonth, $lastMonthEnd])->count();

        return [
            'users' => $this->calculateGrowthRate($usersLastMonth, $usersThisMonth),
            'posts' => $this->calculateGrowthRate($postsLastMonth, $postsThisMonth),
            'organizations' => $this->calculateGrowthRate($orgsLastMonth, $orgsThisMonth),
        ];
    }

    /**
     * Get engagement metrics.
     *
     * @return array<string, mixed>
     */
    public function getEngagementMetrics(): array
    {
        $totalUsers = User::count();
        $activeUsers = User::where('updated_at', '>=', now()->subDays(7))->count();

        return [
            'engagementRate' => $totalUsers > 0 ? round(($activeUsers / $totalUsers) * 100, 1) : 0,
            'avgPostsPerUser' => $totalUsers > 0 ? round(Post::count() / $totalUsers, 1) : 0,
            'avgCommentsPerPost' => Post::count() > 0 ? round(Comment::count() / Post::count(), 1) : 0,
            'avgReactionsPerPost' => Post::count() > 0 ? round(Reaction::count() / Post::count(), 1) : 0,
        ];
    }

    /**
     * Get recent activity timeline.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getRecentActivity(int $limit = 20): array
    {
        $activities = collect();

        // Recent users
        $recentUsers = User::latest()->limit(5)->get()->map(fn (User $user) => [
            'type' => 'user_registered',
            'description' => "{$user->name} registered",
            'user' => ['id' => $user->id, 'name' => $user->name, 'avatar' => $user->avatar],
            'created_at' => $user->created_at->toISOString(),
        ]);
        $activities = $activities->merge($recentUsers);

        // Recent posts
        $recentPosts = Post::with('user:id,name,avatar')->latest()->limit(5)->get()->map(fn (Post $post) => [
            'type' => 'post_created',
            'description' => ($post->user?->name ?? 'Unknown').' created a post',
            'user' => $post->user ? ['id' => $post->user->id, 'name' => $post->user->name, 'avatar' => $post->user->avatar] : null,
            'created_at' => $post->created_at->toISOString(),
        ]);
        $activities = $activities->merge($recentPosts);

        // Recent organizations
        $recentOrgs = Organization::with('creator:id,name,avatar')->latest()->limit(5)->get()->map(fn (Organization $org) => [
            'type' => 'organization_created',
            'description' => "{$org->name} was created",
            'user' => $org->creator ? ['id' => $org->creator->id, 'name' => $org->creator->name, 'avatar' => $org->creator->avatar] : null,
            'created_at' => $org->created_at->toISOString(),
        ]);
        $activities = $activities->merge($recentOrgs);

        // Recent reports
        $recentReports = ReportedPost::with(['user:id,name,avatar'])->latest()->limit(5)->get()->map(fn (ReportedPost $report) => [
            'type' => 'post_reported',
            'description' => ($report->user?->name ?? 'Unknown').' reported a post',
            'user' => $report->user ? ['id' => $report->user->id, 'name' => $report->user->name, 'avatar' => $report->user->avatar] : null,
            'created_at' => $report->created_at->toISOString(),
        ]);
        $activities = $activities->merge($recentReports);

        return $activities
            ->sortByDesc('created_at')
            ->take($limit)
            ->values()
            ->toArray();
    }

    protected function calculateGrowthRate(int $previous, int $current): float
    {
        if ($previous === 0) {
            return $current > 0 ? 100.0 : 0.0;
        }

        return round((($current - $previous) / $previous) * 100, 1);
    }
}
