<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Support\Str;

class Post extends Model
{
    use HasFactory;

    public const VISIBILITY_OPTIONS = [
        'public',
        'private',
        'connections_only',
        'same_school_only',
        'same_campus_only',
        'organization_only',
        'officers_only',
        'group_members_only',
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'uuid',
        'title',
        'content',
        'type',
        'post_method_id',
        'images',
        'attachments',
        'facebook_embed_url',
        'is_pinned',
        'status',
        'visibility',
        'approval_status',
        'approved_at',
        'approved_by',
        'user_id',
        'organization_id',
        'group_id',
        'published_at',
    ];

    /**
     * Boot the model.
     */
    protected static function boot(): void
    {
        parent::boot();

        static::creating(function (Post $post) {
            if (empty($post->uuid)) {
                $post->uuid = Str::uuid()->toString();
            }
        });
    }

    /**
     * Get the route key for the model.
     */
    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    public static function visibilityOptions(): array
    {
        return self::VISIBILITY_OPTIONS;
    }

    public static function getDefaultVisibility(?string $context = null): string
    {
        return match ($context) {
            'group' => 'group_members_only',
            'organization' => 'organization_only',
            default => 'connections_only',
        };
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'images' => 'array',
            'attachments' => 'array',
            'is_pinned' => 'boolean',
            'published_at' => 'datetime',
            'approved_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function postMethod(): BelongsTo
    {
        return $this->belongsTo(PostMethod::class);
    }

    public function fileAttachments(): HasMany
    {
        return $this->hasMany(Attachment::class);
    }

    public function comments(): MorphMany
    {
        return $this->morphMany(Comment::class, 'commentable');
    }

    public function reactions(): MorphMany
    {
        return $this->morphMany(Reaction::class, 'reactable');
    }

    public function shares(): HasMany
    {
        return $this->hasMany(Share::class);
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class, 'post_tags');
    }

    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }

    public function scopePinned($query)
    {
        return $query->where('is_pinned', true);
    }

    public function scopeApproved($query)
    {
        return $query->where('approval_status', 'approved');
    }

    public function scopeByPostMethod($query, int $postMethodId)
    {
        return $query->where('post_method_id', $postMethodId);
    }

    public function scopeVisibleInFeed($query)
    {
        return $query->where(function ($visibilityQuery) {
            $visibilityQuery->whereNull('group_id')
                ->orWhere(function ($groupQuery) {
                    $groupQuery->whereNotNull('group_id')->where('approval_status', 'approved');
                });
        });
    }

    public function scopeVisibleInFeedForUser($query, ?User $user)
    {
        return $query->visibleInFeed()->where(function ($feedQuery) use ($user) {
            $feedQuery->whereNull('group_id')
                ->orWhere(function ($groupVisibility) {
                    $groupVisibility->whereHas('group', function ($groupQuery) {
                        $groupQuery->where('visibility', 'public');
                    });
                })
                ->orWhere(function ($privateGroupQuery) use ($user) {
                    if (! $user) {
                        return $privateGroupQuery->whereRaw('1 = 0');
                    }

                    $privateGroupQuery->whereHas('group', function ($groupQuery) use ($user) {
                        $groupQuery->where('visibility', 'private')
                            ->whereHas('members', function ($memberQuery) use ($user) {
                                $memberQuery->where('group_members.user_id', $user->id)
                                    ->where('group_members.status', 'active');
                            });
                    });
                });
        });
    }

    public function scopeVisibleToUser($query, ?User $user)
    {
        if (! $user) {
            return $query->where('visibility', 'public');
        }

        return $query->where(function ($visibilityQuery) use ($user) {
            $visibilityQuery->where('visibility', 'public')
                ->orWhere('user_id', $user->id)
                ->orWhere(function ($connectionsQuery) use ($user) {
                    $connectionsQuery->where('visibility', 'connections_only')
                        ->whereHas('user.connections', function ($connectionQuery) use ($user) {
                            $connectionQuery->where('user_connections.connector_id', $user->id);
                        });
                })
                ->orWhere(function ($orgQuery) use ($user) {
                    $orgQuery->where('visibility', 'organization_only')
                        ->whereHas('organization.members', function ($memberQuery) use ($user) {
                            $memberQuery->where('organization_members.user_id', $user->id)
                                ->where('organization_members.status', 'active');
                        });
                })
                ->orWhere(function ($officerQuery) use ($user) {
                    $officerQuery->where('visibility', 'officers_only')
                        ->whereHas('organization.members', function ($memberQuery) use ($user) {
                            $memberQuery->where('organization_members.user_id', $user->id)
                                ->whereIn('organization_members.role', ['officer', 'president'])
                                ->where('organization_members.status', 'active');
                        });
                })
                ->orWhere(function ($groupQuery) use ($user) {
                    $groupQuery->where('visibility', 'group_members_only')
                        ->whereHas('group.members', function ($memberQuery) use ($user) {
                            $memberQuery->where('group_members.user_id', $user->id)
                                ->where('group_members.status', 'active');
                        });
                });
        });
    }

    public function savedBy(): HasMany
    {
        return $this->hasMany(SavedPost::class);
    }

    public function reports(): HasMany
    {
        return $this->hasMany(ReportedPost::class);
    }

    public function isSavedBy(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->savedBy()
            ->where('user_id', $user->id)
            ->exists();
    }

    public function isReportedBy(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->reports()
            ->where('user_id', $user->id)
            ->exists();
    }
}
