<?php

namespace App\Services\Admin;

use App\Models\AuditLog;
use Illuminate\Http\Request;

class AuditService
{
    /**
     * Log an admin action.
     *
     * @param  array<string, mixed>|null  $oldValues
     * @param  array<string, mixed>|null  $newValues
     */
    public static function log(
        string $action,
        string $description,
        ?string $modelType = null,
        ?int $modelId = null,
        ?array $oldValues = null,
        ?array $newValues = null,
    ): AuditLog {
        $request = app(Request::class);

        return AuditLog::create([
            'user_id' => auth()->id(),
            'action' => $action,
            'model_type' => $modelType,
            'model_id' => $modelId,
            'description' => $description,
            'old_values' => $oldValues,
            'new_values' => $newValues,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);
    }

    /**
     * Log a create action.
     *
     * @param  array<string, mixed>|null  $newValues
     */
    public static function logCreate(
        \Illuminate\Database\Eloquent\Model $model,
        string $description,
        ?array $newValues = null,
    ): AuditLog {
        return static::log(
            action: 'create',
            description: $description,
            modelType: $model::class,
            modelId: $model->getKey(),
            newValues: $newValues ?? $model->toArray(),
        );
    }

    /**
     * Log an update action.
     *
     * @param  array<string, mixed>|null  $oldValues
     * @param  array<string, mixed>|null  $newValues
     */
    public static function logUpdate(
        \Illuminate\Database\Eloquent\Model $model,
        string $description,
        ?array $oldValues = null,
        ?array $newValues = null,
    ): AuditLog {
        return static::log(
            action: 'update',
            description: $description,
            modelType: $model::class,
            modelId: $model->getKey(),
            oldValues: $oldValues ?? $model->getOriginal(),
            newValues: $newValues ?? $model->getChanges(),
        );
    }

    /**
     * Log a delete action.
     *
     * @param  array<string, mixed>|null  $oldValues
     */
    public static function logDelete(
        \Illuminate\Database\Eloquent\Model $model,
        string $description,
        ?array $oldValues = null,
    ): AuditLog {
        return static::log(
            action: 'delete',
            description: $description,
            modelType: $model::class,
            modelId: $model->getKey(),
            oldValues: $oldValues ?? $model->toArray(),
        );
    }
}
