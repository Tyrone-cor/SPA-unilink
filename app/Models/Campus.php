<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Campus extends Model
{
    use HasFactory;

    protected $fillable = [
        'school_id',
        'name',
        'code',
        'description',
        'address',
        'status',
    ];

    public function school(): BelongsTo
    {
        return $this->belongsTo(School::class);
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function organizations(): HasMany
    {
        return $this->hasMany(Organization::class);
    }

    public function groups(): HasMany
    {
        return $this->hasMany(Group::class);
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /**
     * Get campus statistics
     */
    public function getStatistics(): array
    {
        return [
            'total_students' => $this->users()->count(),
            'total_organizations' => $this->organizations()->where('status', 'active')->count(),
            'total_groups' => $this->groups()->where('status', 'active')->count(),
            'recent_posts' => $this->getRecentPostsCount(),
        ];
    }

    /**
     * Get count of recent posts from campus users
     */
    public function getRecentPostsCount(): int
    {
        return Post::whereIn('user_id', $this->users()->pluck('id'))
            ->where('status', 'published')
            ->count();
    }

    /**
     * Get recent posts from campus users
     */
    public function getRecentPosts(int $limit = 10)
    {
        return Post::whereIn('user_id', $this->users()->pluck('id'))
            ->where('status', 'published')
            ->with(['user', 'tags', 'reactions'])
            ->withCount(['comments', 'reactions'])
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }
}
