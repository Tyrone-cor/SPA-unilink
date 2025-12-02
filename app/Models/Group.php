<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Group extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'slug',
        'description',
        'logo',
        'cover_image',
        'visibility',
        'post_approval',
        'allow_file_sharing',
        'allowed_file_types',
        'max_file_size_mb',
        'status',
        'created_by',
        'organization_id',
        'school_id',
        'campus_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'allowed_file_types' => 'array',
            'allow_file_sharing' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function school(): BelongsTo
    {
        return $this->belongsTo(School::class);
    }

    public function campus(): BelongsTo
    {
        return $this->belongsTo(Campus::class);
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'group_members')
            ->using(GroupMember::class)
            ->withPivot(['role', 'status', 'joined_at'])
            ->withTimestamps();
    }

    /**
     * Get active members only.
     */
    public function activeMembers(): BelongsToMany
    {
        return $this->members()->wherePivot('status', 'active');
    }

    /**
     * Get pending members.
     */
    public function pendingMembers(): BelongsToMany
    {
        return $this->members()->wherePivot('status', 'pending');
    }

    /**
     * Get group admins and moderators.
     */
    public function moderators(): BelongsToMany
    {
        return $this->activeMembers()->whereIn('group_members.role', ['admin', 'moderator']);
    }

    /**
     * Check if user is a member of this group.
     */
    public function hasMember(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->members()->where('group_members.user_id', $user->id)->exists();
    }

    /**
     * Check if user is an active member.
     */
    public function hasActiveMember(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->activeMembers()->where('group_members.user_id', $user->id)->exists();
    }

    /**
     * Check if user is a member (alias for isMember).
     */
    public function isMember(?User $user = null): bool
    {
        $user = $user ?? auth()->user();

        if (! $user) {
            return false;
        }

        return $this->hasActiveMember($user);
    }

    /**
     * Check if user can post in this group.
     */
    public function userCanPost(?User $user): bool
    {
        return $this->hasActiveMember($user);
    }

    /**
     * Check if user can moderate this group.
     */
    public function userCanModerate(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        if ($this->created_by === $user->id) {
            return true;
        }

        return $this->members()
            ->where('group_members.user_id', $user->id)
            ->whereIn('group_members.role', ['admin', 'moderator'])
            ->where('group_members.status', 'active')
            ->exists();
    }

    /**
     * Get the user's role in this group.
     */
    public function getMemberRole(?User $user): ?string
    {
        if (! $user) {
            return null;
        }

        $member = $this->members()
            ->where('group_members.user_id', $user->id)
            ->where('group_members.status', 'active')
            ->first();

        return $member?->pivot?->role;
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }

    /**
     * Get approved posts in this group.
     */
    public function approvedPosts(): HasMany
    {
        return $this->posts()->where('approval_status', 'approved');
    }

    /**
     * Get pending posts awaiting approval.
     */
    public function pendingPosts(): HasMany
    {
        return $this->posts()->where('approval_status', 'pending');
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopePublic($query)
    {
        return $query->where('visibility', 'public');
    }

    public function scopePrivate($query)
    {
        return $query->where('visibility', 'private');
    }

    /**
     * Generate unique slug from name.
     */
    public static function generateSlug(string $name): string
    {
        $slug = Str::slug($name);
        $originalSlug = $slug;
        $counter = 1;

        while (static::where('slug', $slug)->exists()) {
            $slug = $originalSlug.'-'.$counter;
            $counter++;
        }

        return $slug;
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }
}
