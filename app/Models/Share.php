<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class Share extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'post_id',
        'scholarship_id',
        'message',
        'share_type',
        'privacy_scope',
        'visibility',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }

    public function scholarship(): BelongsTo
    {
        return $this->belongsTo(Scholarship::class);
    }

    public function comments(): MorphMany
    {
        return $this->morphMany(Comment::class, 'commentable')->latest();
    }

    public function reactions(): MorphMany
    {
        return $this->morphMany(Reaction::class, 'reactable');
    }

    public function likes(): MorphMany
    {
        return $this->morphMany(Reaction::class, 'reactable')->where('type', 'like');
    }

    public function isReactedBy(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->reactions()->where('user_id', $user->id)->exists();
    }

    public function getUserReaction(?User $user): ?Reaction
    {
        if (! $user) {
            return null;
        }

        return $this->reactions()->where('user_id', $user->id)->first();
    }

    public function scopeVisibleTo($query, ?User $user)
    {
        if (! $user) {
            return $query->where('privacy_scope', 'public');
        }

        return $query->where(function ($visibilityQuery) use ($user) {
            $visibilityQuery->where('privacy_scope', 'public')
                ->orWhere(function ($friendsQuery) use ($user) {
                    $friendsQuery->where('privacy_scope', 'friends')
                        ->where(function ($friendsUserQuery) use ($user) {
                            // Show the user their own shares OR shares from others
                            $friendsUserQuery->where('user_id', $user->id)
                                ->orWhere('user_id', '!=', $user->id);
                        });
                })
                ->orWhere(function ($onlyMeQuery) use ($user) {
                    $onlyMeQuery->where('privacy_scope', 'only_me')->where('user_id', $user->id);
                })
                ->orWhere(function ($customQuery) use ($user) {
                    $customQuery->where('privacy_scope', 'custom')->where('user_id', $user->id);
                });
        });
    }
}
