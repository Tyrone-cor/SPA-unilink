<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class Attachment extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'post_id',
        'filename',
        'original_filename',
        'file_path',
        'file_size',
        'mime_type',
        'file_type',
    ];

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }

    public function getUrlAttribute(): string
    {
        return Storage::disk('public')->url($this->file_path);
    }

    public function getFormattedSizeAttribute(): string
    {
        $bytes = $this->file_size;
        $units = ['B', 'KB', 'MB', 'GB'];

        for ($i = 0; $bytes > 1024 && $i < count($units) - 1; $i++) {
            $bytes /= 1024;
        }

        return round($bytes, 2).' '.$units[$i];
    }

    public function isImage(): bool
    {
        return in_array($this->file_type, ['jpg', 'jpeg', 'png', 'gif', 'webp']);
    }

    public function isPdf(): bool
    {
        return $this->file_type === 'pdf';
    }

    public function isDocument(): bool
    {
        return in_array($this->file_type, ['pdf', 'doc', 'docx', 'txt', 'rtf']);
    }

    public function getIconAttribute(): string
    {
        $iconMap = [
            'pdf' => 'document-text',
            'doc' => 'document-text',
            'docx' => 'document-text',
            'txt' => 'document-text',
            'rtf' => 'document-text',
            'jpg' => 'photograph',
            'jpeg' => 'photograph',
            'png' => 'photograph',
            'gif' => 'photograph',
            'webp' => 'photograph',
            'mp4' => 'film',
            'avi' => 'film',
            'mov' => 'film',
            'zip' => 'archive',
            'rar' => 'archive',
            '7z' => 'archive',
        ];

        return $iconMap[$this->file_type] ?? 'document';
    }

    protected static function boot()
    {
        parent::boot();

        static::deleting(function (Attachment $attachment) {
            if (Storage::disk('public')->exists($attachment->file_path)) {
                Storage::disk('public')->delete($attachment->file_path);
            }
        });
    }
}
