<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\Pivot;

class OrganizationMember extends Pivot
{
    protected $table = 'organization_members';

    public $timestamps = true;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'role',
        'custom_role_title',
        'status',
        'joined_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'joined_at' => 'datetime',
        ];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getRoleDisplayName(): string
    {
        if ($this->custom_role_title) {
            return $this->custom_role_title;
        }

        return match ($this->role) {
            'president' => 'President',
            'vice_president' => 'Vice President',
            'secretary' => 'Secretary',
            'treasurer' => 'Treasurer',
            'officer' => 'Officer',
            'member' => 'Member',
            default => ucfirst(str_replace('_', ' ', $this->role)),
        };
    }

    public function isOfficer(): bool
    {
        return in_array($this->role, ['president', 'vice_president', 'secretary', 'treasurer', 'officer']);
    }

    public function isPresident(): bool
    {
        return $this->role === 'president';
    }
}
