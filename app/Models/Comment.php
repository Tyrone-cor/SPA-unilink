<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class Comment extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'content',
        'commentable_type',
        'commentable_id',
        'user_id',
        'parent_id',
    ];

    public function commentable(): MorphTo
    {
        return $this->morphTo();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(Comment::class, 'parent_id');
    }

    public function replies(): HasMany
    {
        return $this->hasMany(Comment::class, 'parent_id');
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

    public function isLikedBy(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->reactions()->where('user_id', $user->id)->where('type', 'like')->exists();
    }

    public function getUserReaction(?User $user): ?Reaction
    {
        if (! $user) {
            return null;
        }

        return $this->reactions()->where('user_id', $user->id)->first();
    }

    /**
     * Get the organization associated with this comment's context
     * (from the post or share that was commented on)
     */
    public function getOrganizationContext(): ?Organization
    {
        $commentable = $this->commentable;

        if (! $commentable) {
            return null;
        }

        // If the commentable is a Post, get its organization
        if ($commentable instanceof Post) {
            return $commentable->organization;
        }

        // If the commentable is a Share, get the original post's organization
        if ($commentable instanceof Share && $commentable->post) {
            return $commentable->post->organization;
        }

        return null;
    }

    /**
     * Check if the comment should display an organization role identifier
     * for a specific user
     */
    public function shouldShowOrganizationRole(User $user): bool
    {
        $organization = $this->getOrganizationContext();

        if (! $organization) {
            return false;
        }

        // Only show role if the user is an officer in the organization
        return $user->isOrganizationOfficer($organization);
    }

    /**
     * Get the organization role display for a specific user
     *
     * @return string|null Returns "Role of OrgName" format
     */
    public function getOrganizationRoleIdentifier(User $user, ?Organization $organization = null): ?string
    {
        if (! $organization) {
            $organization = $this->getOrganizationContext();
        }

        if (! $organization) {
            return null;
        }

        // Only show role if the user is an officer
        if (! $user->isOrganizationOfficer($organization)) {
            return null;
        }

        $roleDisplay = $user->getOrganizationRoleDisplay($organization);

        if (! $roleDisplay) {
            return null;
        }

        return $roleDisplay.' of '.$organization->name;
    }
}
