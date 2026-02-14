<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    public function index(Request $request): Response
    {
        $query = AuditLog::query()->with(['user:id,name,username,avatar']);

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('description', 'like', "%{$search}%")
                    ->orWhere('action', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$search}%"));
            });
        }

        if ($action = $request->string('action')->trim()->toString()) {
            $query->where('action', $action);
        }

        if ($model = $request->string('model_type')->trim()->toString()) {
            $query->where('model_type', 'like', "%{$model}%");
        }

        $logs = $query->latest()->paginate(25)->withQueryString();

        // Get unique action types for filter
        $actionTypes = AuditLog::select('action')->distinct()->pluck('action');

        return Inertia::render('admin/AuditLogs/Index', [
            'logs' => $logs,
            'actionTypes' => $actionTypes,
            'filters' => $request->only(['search', 'action', 'model_type']),
        ]);
    }

    public function show(int $id): Response
    {
        $log = AuditLog::with(['user:id,name,username,avatar'])->findOrFail($id);

        return Inertia::render('admin/AuditLogs/Show', ['log' => $log]);
    }
}
