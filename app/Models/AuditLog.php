<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AuditLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'action',
        'model_type',
        'model_id',
        'description',
        'old_values',
        'new_values',
        'ip_address',
        'user_agent',
    ];

    protected function casts(): array
    {
        return [
            'old_values' => 'array',
            'new_values' => 'array',
        ];
    }

    /**
     * Protect audit logs from being updated.
     */
    public static function booted(): void
    {
        static::updating(function (): bool {
            return false;
        });

        static::deleting(function (): bool {
            return false;
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the auditable model.
     */
    public function auditable(): ?\Illuminate\Database\Eloquent\Relations\MorphTo
    {
        if ($this->model_type && $this->model_id) {
            return $this->morphTo('auditable', 'model_type', 'model_id');
        }

        return null;
    }

    /**
     * Get a short label for the model type.
     */
    public function getModelLabelAttribute(): string
    {
        if (! $this->model_type) {
            return 'System';
        }

        return class_basename($this->model_type);
    }
}
