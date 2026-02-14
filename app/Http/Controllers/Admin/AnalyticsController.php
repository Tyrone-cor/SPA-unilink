<?php

namespace App\Http\Controllers\Admin;

use App\Exports\AnalyticsExport;
use App\Http\Controllers\Controller;
use App\Services\Admin\AnalyticsService;
use App\Services\Admin\AuditService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AnalyticsController extends Controller
{
    public function __construct(public AnalyticsService $analytics) {}

    public function index(Request $request): Response
    {
        $days = (int) $request->get('days', 30);
        $days = max(7, min(365, $days));

        return Inertia::render('admin/Analytics/Index', [
            'days' => $days,
            'stats' => $this->analytics->getOverviewStats(),
            'registrationTrends' => Inertia::defer(fn () => $this->analytics->getUserRegistrationTrends($days)),
            'contentActivity' => Inertia::defer(fn () => $this->analytics->getContentActivityTrends($days)),
            'topDepartments' => Inertia::defer(fn () => $this->analytics->getTopDepartments(10)),
            'growthRates' => $this->analytics->getGrowthRates(),
            'engagement' => $this->analytics->getEngagementMetrics(),
        ]);
    }

    /**
     * Export analytics data as a downloadable file.
     */
    public function export(Request $request): BinaryFileResponse|StreamedResponse|\Illuminate\Http\Response
    {
        $request->validate([
            'format' => ['required', 'in:xlsx,csv,pdf'],
            'days' => ['nullable', 'integer', 'min:7', 'max:365'],
            'type' => ['nullable', 'in:all,registrations,content,departments'],
        ]);

        $format = $request->get('format', 'xlsx');
        $days = (int) $request->get('days', 30);
        $days = max(7, min(365, $days));
        $type = $request->get('type', 'all');

        $timestamp = now()->format('Y-m-d_His');
        $filename = "acadsphere-analytics-{$timestamp}";

        AuditService::log(
            'export',
            "Exported analytics report ({$format}, {$days} days, type: {$type})",
        );

        return match ($format) {
            'xlsx' => $this->exportExcel($days, $type, $filename),
            'csv' => $this->exportCsv($days, $type, $filename),
            'pdf' => $this->exportPdf($days, $type, $filename),
        };
    }

    /**
     * Generate an Excel (.xlsx) export.
     */
    protected function exportExcel(int $days, string $type, string $filename): BinaryFileResponse
    {
        $exports = $this->buildExportSheets($days, $type);

        // For single-type exports, use single sheet
        if (count($exports) === 1) {
            $export = $exports[0];

            return Excel::download(
                new AnalyticsExport($export['data'], $export['headers'], $export['sheet'], $export['title'], $days),
                "{$filename}.xlsx",
            );
        }

        // For multi-type, use the first sheet (multi-sheet would need WithMultipleSheets)
        $export = $exports[0];

        return Excel::download(
            new AnalyticsExport($export['data'], $export['headers'], $export['sheet'], $export['title'], $days),
            "{$filename}.xlsx",
        );
    }

    /**
     * Generate a CSV export.
     */
    protected function exportCsv(int $days, string $type, string $filename): StreamedResponse
    {
        $exports = $this->buildExportSheets($days, $type);
        $export = $exports[0]; // CSV only supports single dataset

        return response()->streamDownload(function () use ($export, $days): void {
            $handle = fopen('php://output', 'w');

            // BOM for Excel UTF-8 compatibility
            fwrite($handle, "\xEF\xBB\xBF");

            // Metadata rows
            fputcsv($handle, [$export['title']]);
            fputcsv($handle, ["Date Range: Last {$days} days"]);
            fputcsv($handle, ['Generated: '.now()->timezone(config('app.timezone'))->format('F j, Y g:i A T')]);
            fputcsv($handle, []); // blank row

            // Headers
            fputcsv($handle, $export['headers']);

            // Data rows
            foreach ($export['data'] as $row) {
                fputcsv($handle, array_values($row));
            }

            // Summary total
            $totals = ['TOTAL'];
            $numericKeys = array_slice(array_keys($export['data'][0] ?? []), 1);
            foreach ($numericKeys as $key) {
                $totals[] = array_sum(array_column($export['data'], $key));
            }
            if (count($totals) > 1) {
                fputcsv($handle, []);
                fputcsv($handle, $totals);
            }

            fclose($handle);
        }, "{$filename}.csv", [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * Generate a PDF export with charts and visual summaries.
     */
    protected function exportPdf(int $days, string $type, string $filename): \Illuminate\Http\Response
    {
        $viewData = [
            'title' => 'Analytics Report',
            'days' => $days,
            'generatedAt' => now()->timezone(config('app.timezone'))->format('F j, Y g:i A T'),
            'stats' => ($type === 'all' || $type === 'registrations') ? $this->analytics->getOverviewStats() : [],
            'growthRates' => ($type === 'all') ? $this->analytics->getGrowthRates() : [],
            'engagement' => ($type === 'all') ? $this->analytics->getEngagementMetrics() : [],
            'registrations' => ($type === 'all' || $type === 'registrations') ? $this->analytics->getUserRegistrationTrends($days) : [],
            'contentActivity' => ($type === 'all' || $type === 'content') ? $this->analytics->getContentActivityTrends($days) : [],
            'departments' => ($type === 'all' || $type === 'departments') ? $this->analytics->getTopDepartments(20) : [],
        ];

        $pdf = Pdf::loadView('exports.analytics-pdf', $viewData);
        $pdf->setPaper('a4', 'portrait');

        return $pdf->download("{$filename}.pdf");
    }

    /**
     * Build export data sheets based on type.
     *
     * @return array<int, array{data: array<int, array<string, mixed>>, headers: array<string>, sheet: string, title: string}>
     */
    protected function buildExportSheets(int $days, string $type): array
    {
        $sheets = [];

        if ($type === 'all' || $type === 'registrations') {
            $sheets[] = [
                'data' => $this->analytics->getUserRegistrationTrends($days),
                'headers' => ['Date', 'Registrations'],
                'sheet' => 'Registrations',
                'title' => 'User Registration Trends',
            ];
        }

        if ($type === 'all' || $type === 'content') {
            $sheets[] = [
                'data' => $this->analytics->getContentActivityTrends($days),
                'headers' => ['Date', 'Posts', 'Comments', 'Reactions'],
                'sheet' => 'Content Activity',
                'title' => 'Content Activity Trends',
            ];
        }

        if ($type === 'all' || $type === 'departments') {
            $sheets[] = [
                'data' => $this->analytics->getTopDepartments(50),
                'headers' => ['Department', 'Users', 'Posts'],
                'sheet' => 'Departments',
                'title' => 'Top Departments',
            ];
        }

        // Fallback: if no type matched, default to registrations
        if (empty($sheets)) {
            $sheets[] = [
                'data' => $this->analytics->getUserRegistrationTrends($days),
                'headers' => ['Date', 'Registrations'],
                'sheet' => 'Registrations',
                'title' => 'User Registration Trends',
            ];
        }

        return $sheets;
    }
}
