<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\AnalyticsService;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(public AnalyticsService $analytics) {}

    public function __invoke(): Response
    {
        return Inertia::render('admin/Dashboard', [
            'stats' => $this->analytics->getOverviewStats(),
            'growthRates' => $this->analytics->getGrowthRates(),
            'engagement' => $this->analytics->getEngagementMetrics(),
            'registrationTrends' => Inertia::defer(fn () => $this->analytics->getUserRegistrationTrends(30)),
            'contentActivity' => Inertia::defer(fn () => $this->analytics->getContentActivityTrends(30)),
            'topDepartments' => Inertia::defer(fn () => $this->analytics->getTopDepartments(10)),
            'recentActivity' => Inertia::defer(fn () => $this->analytics->getRecentActivity(15)),
        ]);
    }
}
