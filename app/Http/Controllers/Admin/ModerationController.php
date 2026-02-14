<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\OrganizationRequest;
use App\Models\ReportedPost;
use App\Services\Admin\AuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ModerationController extends Controller
{
    public function index(Request $request): Response
    {
        $tab = $request->get('tab', 'reports');

        return Inertia::render('admin/Moderation/Index', [
            'tab' => $tab,
            'stats' => [
                'pendingReports' => ReportedPost::count(),
                'pendingRequests' => OrganizationRequest::pending()->count(),
            ],
            'reportedPosts' => Inertia::defer(fn () => $this->getReportedPosts($request)),
            'organizationRequests' => Inertia::defer(fn () => $this->getOrganizationRequests($request)),
        ]);
    }

    public function approveOrgRequest(Request $request, int $id): RedirectResponse
    {
        $orgRequest = OrganizationRequest::findOrFail($id);

        $orgRequest->update([
            'status' => 'approved',
            'admin_notes' => $request->input('notes'),
            'reviewed_by' => auth()->id(),
            'reviewed_at' => now(),
        ]);

        AuditService::log(
            'approve',
            "Approved organization request: {$orgRequest->organization_name}",
            OrganizationRequest::class,
            $orgRequest->id,
        );

        return back()->with('success', 'Organization request approved.');
    }

    public function rejectOrgRequest(Request $request, int $id): RedirectResponse
    {
        $orgRequest = OrganizationRequest::findOrFail($id);

        $request->validate([
            'notes' => ['required', 'string', 'max:500'],
        ]);

        $orgRequest->update([
            'status' => 'rejected',
            'admin_notes' => $request->input('notes'),
            'reviewed_by' => auth()->id(),
            'reviewed_at' => now(),
        ]);

        AuditService::log(
            'reject',
            "Rejected organization request: {$orgRequest->organization_name}",
            OrganizationRequest::class,
            $orgRequest->id,
        );

        return back()->with('success', 'Organization request rejected.');
    }

    public function dismissReport(Request $request, int $id): RedirectResponse
    {
        $report = ReportedPost::findOrFail($id);

        AuditService::log(
            'dismiss',
            "Dismissed report #{$report->id} for post #{$report->post_id}",
            ReportedPost::class,
            $report->id,
        );

        $report->delete();

        return back()->with('success', 'Report dismissed.');
    }

    /**
     * @return \Illuminate\Contracts\Pagination\LengthAwarePaginator<ReportedPost>
     */
    protected function getReportedPosts(Request $request): \Illuminate\Pagination\LengthAwarePaginator
    {
        return ReportedPost::with([
            'post:id,uuid,title,content,user_id',
            'post.user:id,name,username,avatar',
            'user:id,name,username,avatar',
        ])
            ->latest()
            ->paginate(15, ['*'], 'reports_page')
            ->withQueryString();
    }

    /**
     * @return \Illuminate\Contracts\Pagination\LengthAwarePaginator<OrganizationRequest>
     */
    protected function getOrganizationRequests(Request $request): \Illuminate\Pagination\LengthAwarePaginator
    {
        $query = OrganizationRequest::with(['user:id,name,username,avatar']);

        if ($status = $request->string('org_status')->trim()->toString()) {
            $query->where('status', $status);
        } else {
            $query->pending();
        }

        return $query->latest()
            ->paginate(15, ['*'], 'org_page')
            ->withQueryString();
    }
}
