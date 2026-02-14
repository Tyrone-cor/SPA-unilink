<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Fortify\TwoFactorAuthenticatable;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, TwoFactorAuthenticatable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
        'google_id',
        'bio',
        'avatar',
        'background_photo',
        'phone',
        'student_id',
        'role',

        'school_id',
        'campus_id',
        'campus',
        'course_program',
        'year_level',
        'section',
        'enrollment_status',
        'college_department',
        'contact_number',
        'address',
        'birthdate',
        'faculty_id',
        'skills_interests',
        'social_links',
        'achievements',
        'profile_visibility',
        'notification_preferences',
        'notifications_enabled',
        'browser_notifications_enabled',
        'suspended_at',
        'suspension_reason',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'two_factor_secret',
        'two_factor_recovery_codes',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'username_confirmed_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'birthdate' => 'date',
            'skills_interests' => 'array',
            'social_links' => 'array',
            'achievements' => 'array',
            'profile_visibility' => 'array',
            'notification_preferences' => 'array',
            'notifications_enabled' => 'boolean',
            'browser_notifications_enabled' => 'boolean',
            'suspended_at' => 'datetime',
        ];
    }

    /**
     * Check if the user has confirmed their username.
     */
    public function hasConfirmedUsername(): bool
    {
        return $this->username_confirmed_at !== null;
    }

    /**
     * Mark the username as confirmed.
     */
    public function confirmUsername(): bool
    {
        return $this->forceFill([
            'username_confirmed_at' => now(),
        ])->save();
    }

    /**
     * Get the public profile URL for this user.
     */
    public function getProfileUrlAttribute(): string
    {
        return $this->username
            ? route('profile.username', ['username' => $this->username])
            : route('profile.show', ['user' => $this->id]);
    }

    /**
     * Get the route key for the model.
     * This allows route model binding to use username.
     */
    public function getRouteKeyName(): string
    {
        return 'username';
    }

    /**
     * Retrieve the model for a bound value.
     * Supports both username and ID for backward compatibility.
     */
    public function resolveRouteBinding($value, $field = null): ?self
    {
        // If field is explicitly set, use parent behavior
        if ($field !== null) {
            return parent::resolveRouteBinding($value, $field);
        }

        // Try to find by username first (if value is not numeric)
        if (! is_numeric($value)) {
            return $this->where('username', $value)->first();
        }

        // Fall back to ID for backward compatibility
        return $this->where('id', $value)->first();
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }

    public function savedPosts(): HasMany
    {
        return $this->hasMany(SavedPost::class);
    }

    public function organizations(): BelongsToMany
    {
        return $this->belongsToMany(Organization::class, 'organization_members')
            ->using(OrganizationMember::class)
            ->withPivot(['role', 'status', 'joined_at'])
            ->withTimestamps();
    }

    public function activeOrganizations(): BelongsToMany
    {
        return $this->organizations()->wherePivot('status', 'active');
    }

    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(Group::class, 'group_members')
            ->using(GroupMember::class)
            ->withPivot(['role', 'status', 'joined_at'])
            ->withTimestamps();
    }

    public function activeGroups(): BelongsToMany
    {
        return $this->groups()->wherePivot('status', 'active');
    }

    /**
     * Get users who are connected with this user (connections)
     */
    public function connections(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_connections', 'connected_id', 'connector_id')
            ->withTimestamps();
    }

    /**
     * Alias for connections() - for backward compatibility
     */
    public function followers(): BelongsToMany
    {
        return $this->connections();
    }

    /**
     * Get users this user is connected with (connected users)
     */
    public function connectedWith(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_connections', 'connector_id', 'connected_id')
            ->withTimestamps();
    }

    /**
     * Alias for connectedWith() - for backward compatibility
     */
    public function following(): BelongsToMany
    {
        return $this->connectedWith();
    }

    /**
     * Check if this user is connected with another user
     */
    public function isConnectedWith(User $user): bool
    {
        return $this->connectedWith()->where('connected_id', $user->id)->exists();
    }

    /**
     * Alias for isConnectedWith() - for backward compatibility
     */
    public function isFollowingUser(User $user): bool
    {
        return $this->isConnectedWith($user);
    }

    /**
     * Check if this user is connected with by another user
     */
    public function isConnectedBy(User $user): bool
    {
        return $this->connections()->where('connector_id', $user->id)->exists();
    }

    /**
     * Alias for isConnectedBy() - for backward compatibility
     */
    public function isFollowedByUser(User $user): bool
    {
        return $this->isConnectedBy($user);
    }

    /**
     * Connect with another user
     */
    public function connectWith(User $user): bool
    {
        if ($this->id === $user->id) {
            return false; // Can't connect with yourself
        }

        if ($this->isConnectedWith($user)) {
            return false; // Already connected
        }

        $this->connectedWith()->attach($user->id);

        return true;
    }

    /**
     * Alias for connectWith() - for backward compatibility
     */
    public function followUser(User $user): bool
    {
        return $this->connectWith($user);
    }

    /**
     * Disconnect from another user
     */
    public function disconnectFrom(User $user): bool
    {
        if (! $this->isConnectedWith($user)) {
            return false; // Not connected
        }

        $this->connectedWith()->detach($user->id);

        return true;
    }

    /**
     * Alias for disconnectFrom() - for backward compatibility
     */
    public function unfollowUser(User $user): bool
    {
        return $this->disconnectFrom($user);
    }

    /**
     * Check if user has a complete profile beyond basic info
     */
    public function hasCompleteProfile(): bool
    {
        return ! empty($this->bio) ||
               ! empty($this->student_id) ||
               ! empty($this->campus) ||
               ! empty($this->course_program) ||
               ! empty($this->year_level) ||
               ! empty($this->college_department) ||
               ! empty($this->contact_number) ||
               ! empty($this->address) ||
               ! empty($this->birthdate) ||
               (! empty($this->skills_interests) && count($this->skills_interests) > 0) ||
               (! empty($this->social_links) && count($this->social_links) > 0) ||
               (! empty($this->achievements) && count($this->achievements) > 0);
    }

    public function shares(): HasMany
    {
        return $this->hasMany(Share::class);
    }

    public function createdOrganizations(): HasMany
    {
        return $this->hasMany(Organization::class, 'created_by');
    }

    public function organizationRequests(): HasMany
    {
        return $this->hasMany(OrganizationRequest::class);
    }

    /**
     * Get scholarships created by this user
     */
    public function scholarships(): HasMany
    {
        return $this->hasMany(Scholarship::class, 'created_by');
    }

    /**
     * Check if user is an admin
     */
    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    /**
     * Check if user has management access (admin privileges)
     */
    public function hasManagementAccess(): bool
    {
        return in_array($this->role, ['admin']);
    }

    /**
     * Get the RBAC roles assigned to this user.
     */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class)->withTimestamps();
    }

    /**
     * Check if user has a specific RBAC role by slug.
     */
    public function hasRole(string $roleSlug): bool
    {
        return $this->roles()->where('slug', $roleSlug)->exists();
    }

    /**
     * Check if user has a specific permission via any role.
     */
    public function hasPermission(string $permissionSlug): bool
    {
        return $this->roles()
            ->whereHas('permissions', fn ($q) => $q->where('slug', $permissionSlug))
            ->exists();
    }

    /**
     * Check if user has two-factor authentication enabled.
     */
    public function hasTwoFactorEnabled(): bool
    {
        return $this->two_factor_confirmed_at !== null;
    }

    public function school()
    {
        return $this->belongsTo(School::class);
    }

    public function campusRelation()
    {
        return $this->belongsTo(Campus::class, 'campus_id');
    }

    /**
     * Check if the user is an officer (president, VP, secretary, treasurer, or officer) of the given organization.
     */
    public function isOrganizationOfficer(Organization $organization): bool
    {
        return $this->organizations()
            ->where('organizations.id', $organization->id)
            ->wherePivot('status', 'active')
            ->wherePivotIn('role', ['president', 'vice_president', 'secretary', 'treasurer', 'officer'])
            ->exists();
    }

    /**
     * Get the display name for the user's role in the given organization.
     *
     * @return string|null Role display name or null if not an officer
     */
    public function getOrganizationRoleDisplay(Organization $organization): ?string
    {
        $membership = $this->organizations()
            ->where('organizations.id', $organization->id)
            ->wherePivot('status', 'active')
            ->first();

        if (! $membership) {
            return null;
        }

        $role = $membership->pivot->role;
        $customTitle = $membership->pivot->custom_role_title;

        // If there's a custom title, return it
        if (! empty($customTitle)) {
            return $customTitle;
        }

        // Only return role display for officers
        $roleDisplays = [
            'president' => 'President',
            'vice_president' => 'Vice President',
            'secretary' => 'Secretary',
            'treasurer' => 'Treasurer',
            'officer' => 'Officer',
        ];

        return $roleDisplays[$role] ?? null;
    }

    public function getProfileVisibility(): array
    {
        return $this->profile_visibility ?? [
            'academic_info' => true,
            'personal_info' => true,
            'skills_interests' => true,
            'social_links' => true,
            'achievements' => true,
        ];
    }

    /**
     * Check if user profile is complete for QR code generation
     */
    public function isProfileComplete(): bool
    {
        // Check all required fields for QR code generation
        return ! empty($this->name)
            && ! empty($this->email)
            && ! empty($this->student_id)
            && (! empty($this->school_id) || ! empty($this->campus) || ! empty($this->campus_id));
    }

    /**
     * Return a list of human-readable profile fields that are missing.
     *
     * @return array<int, string>
     */
    public function getMissingProfileFields(): array
    {
        $missing = [];

        if (empty($this->name)) {
            $missing[] = 'Name';
        }
        if (empty($this->email)) {
            $missing[] = 'Email';
        }
        if (empty($this->student_id)) {
            $missing[] = 'Student ID';
        }
        if (empty($this->phone) && empty($this->contact_number)) {
            $missing[] = 'Phone';
        }
        if (empty($this->school_id) && empty($this->campus) && empty($this->campus_id)) {
            $missing[] = 'School / Campus';
        }

        return $missing;
    }

    /**
     * Check if user has a QR code
     */
    public function hasQrCode(): bool
    {
        return $this->getQrCodePath() !== null;
    }

    /**
     * Get relative storage path (under storage/app/public) for the user's QR code.
     */
    public function getQrCodePath(): ?string
    {
        $filename = 'qrcodes/qr_'.$this->id.'.png';
        $full = storage_path('app/public/'.$filename);

        return file_exists($full) ? $filename : null;
    }

    /**
     * Get public URL for the user's QR code (or null when missing).
     */
    public function getQrCodeUrl(): ?string
    {
        $path = $this->getQrCodePath();
        if (! $path) {
            return null;
        }

        return asset('storage/'.$path);
    }

    /**
     * Generate QR code for user profile with custom logo
     *
     * @return string|null Path to generated QR code (relative to storage/app/public) or null on failure
     */
    public function generateQrCode(): ?string
    {
        if (! $this->isProfileComplete()) {
            \Log::warning('QR Code generation skipped for user '.$this->id.': Profile not complete');

            return null;
        }

        try {
            // Use username-based profile URL for QR code
            $url = $this->profile_url;

            $logoPath = public_path('qr-code-logo.png');
            $hasLogo = file_exists($logoPath);

            \Log::info('QR generation: initializing builder for user '.$this->id);
            $builder = new \Endroid\QrCode\Builder\Builder(
                writer: new \Endroid\QrCode\Writer\PngWriter,
                writerOptions: [],
                validateResult: false,
                data: $url,
                encoding: new \Endroid\QrCode\Encoding\Encoding('UTF-8'),
                errorCorrectionLevel: \Endroid\QrCode\ErrorCorrectionLevel::High,
                size: 600,
                margin: 30,
                roundBlockSizeMode: \Endroid\QrCode\RoundBlockSizeMode::Margin,
                foregroundColor: new \Endroid\QrCode\Color\Color(0, 0, 0),
                backgroundColor: new \Endroid\QrCode\Color\Color(255, 255, 255),
            );

            $result = $builder->build();
            \Log::info('QR generation: builder->build() completed for user '.$this->id);

            // Ensure directory exists
            $qrDirectory = storage_path('app/public/qrcodes');
            if (! file_exists($qrDirectory)) {
                mkdir($qrDirectory, 0755, true);
                \Log::info('QR generation: created directory '.$qrDirectory);
            }

            $filename = 'qr_'.$this->id.'.png';
            $path = storage_path('app/public/qrcodes/'.$filename);

            // Delete old QR code if exists
            if (file_exists($path)) {
                @unlink($path);
                \Log::info('QR generation: deleted old QR at '.$path);
            }

            $result->saveToFile($path);
            \Log::info('QR generation: saved QR to file '.$path);

            // Attempt to post-process with Intervention Image to add a centered logo
            if ($hasLogo) {
                if (class_exists(\Intervention\Image\ImageManager::class)) {
                    // Use the library's static constructor for GD driver
                    $manager = \Intervention\Image\ImageManager::gd();

                    // Load images using read()
                    $qrImage = $manager->read($path);
                    $logo = $manager->read($logoPath);

                    $qrWidth = $qrImage->width();
                    // Increase logo to ~22% so it's more prominent
                    $logoSize = (int) ($qrWidth * 0.15);
                    $newHeight = (int) ($logo->height() * ($logoSize / max($logo->width(), 1)));
                    // Resize maintaining aspect ratio by computing height
                    $logo->resize($logoSize, $newHeight);

                    // Create white center with inner and outer borders behind the logo
                    // Increase padding so the white center fully covers the logo area
                    $squarePadding = 5; // space between logo and white center edge
                    $innerWhiteSize = $logoSize + ($squarePadding * 2);

                    $innerBorderWidth = 6; // inner (thin) border width
                    $outerBorderWidth = 10; // outer (thicker) border width

                    // Use stronger colors so borders are clearly visible on white QR backgrounds
                    $middleBorderColor = '#e5e7eb'; // light gray (inner border)
                    // Force outer border to pure black for maximum contrast
                    $outerBorderColor = '#000000'; // black (outer border)

                    // Sizes for each layer
                    $middleSize = $innerWhiteSize + ($innerBorderWidth * 2);
                    $outerSize = $middleSize + ($outerBorderWidth * 2);

                    // Build outer border, middle border, and white center
                    $outer = $manager->create($outerSize, $outerSize, $outerBorderColor);
                    $middle = $manager->create($middleSize, $middleSize, $middleBorderColor);
                    $inner = $manager->create($innerWhiteSize, $innerWhiteSize, '#ffffff');

                    // Compose borders and white center, then place the logo
                    $outer->place($middle, 'center');
                    $outer->place($inner, 'center');
                    $outer->place($logo, 'center');

                    // Compose on a truecolor canvas to avoid palette/1-bit issues
                    $qrCanvas = $manager->create($qrWidth, $qrImage->height(), '#ffffff');
                    $qrCanvas->place($qrImage, 'center');
                    // Place overlay using exact top-left offsets to avoid any centering discrepancies
                    $offsetX = (int) (($qrWidth - $outerSize) / 2);
                    $offsetY = (int) (($qrImage->height() - $outerSize) / 2);
                    $qrCanvas->place($outer, 'top-left', $offsetX, $offsetY);

                    // Save final image (force PNG)
                    $qrCanvas->save($path);

                    // Post-process with GD to add an unmistakable white center + inner/outer borders and the logo
                    if ($hasLogo) {
                        try {
                            if (function_exists('imagecreatefrompng')) {
                                // Load QR and logo via GD
                                $qrIm = imagecreatefrompng($path);
                                imagesavealpha($qrIm, true);
                                $w = imagesx($qrIm);
                                $h = imagesy($qrIm);

                                $logoIm = imagecreatefrompng($logoPath);
                                imagesavealpha($logoIm, true);
                                $logoW = imagesx($logoIm);
                                $logoH = imagesy($logoIm);

                                // Target logo width as percentage of QR width
                                $targetLogoW = (int) ($w * 0.12);
                                $targetLogoH = (int) ($logoH * ($targetLogoW / max($logoW, 1)));

                                // Resize logo into a truecolor canvas with alpha
                                $resizedLogo = imagecreatetruecolor($targetLogoW, $targetLogoH);
                                imagesavealpha($resizedLogo, true);
                                $trans = imagecolorallocatealpha($resizedLogo, 0, 0, 0, 127);
                                imagefill($resizedLogo, 0, 0, $trans);
                                imagecopyresampled($resizedLogo, $logoIm, 0, 0, 0, 0, $targetLogoW, $targetLogoH, $logoW, $logoH);

                                // Define sizes for white center and borders
                                $squarePadding = (int) ($targetLogoW * 0.08); // generous padding
                                $innerWhiteSize = $targetLogoW + ($squarePadding * 2);
                                $innerBorderW = 6;
                                $outerBorderW = 15;

                                $middleSize = $innerWhiteSize + ($innerBorderW * 2);
                                $outerSize = $middleSize + ($outerBorderW * 2);

                                // Coordinates to center the outer block
                                $outerX = (int) (($w - $outerSize) / 2);
                                $outerY = (int) (($h - $outerSize) / 2);

                                // Colors
                                $outerColor = imagecolorallocate($qrIm, 255, 255, 255); // white outer border
                                $middleColor = imagecolorallocate($qrIm, 126, 182, 55); // primary inner border
                                $white = imagecolorallocate($qrIm, 255, 255, 255);

                                // Draw outer border (filled)
                                imagefilledrectangle($qrIm, $outerX, $outerY, $outerX + $outerSize - 1, $outerY + $outerSize - 1, $outerColor);

                                // Draw middle border inset by outerBorderW
                                $midX = $outerX + $outerBorderW;
                                $midY = $outerY + $outerBorderW;
                                imagefilledrectangle($qrIm, $midX, $midY, $midX + $middleSize - 1, $midY + $middleSize - 1, $middleColor);

                                // Draw inner white square inset by outer+inner border widths
                                $inX = $midX + $innerBorderW;
                                $inY = $midY + $innerBorderW;
                                imagefilledrectangle($qrIm, $inX, $inY, $inX + $innerWhiteSize - 1, $inY + $innerWhiteSize - 1, $white);

                                // Paste resized logo centered inside inner white
                                $logoDestX = $inX + (int) (($innerWhiteSize - $targetLogoW) / 2);
                                $logoDestY = $inY + (int) (($innerWhiteSize - $targetLogoH) / 2);
                                imagecopy($qrIm, $resizedLogo, $logoDestX, $logoDestY, 0, 0, $targetLogoW, $targetLogoH);

                                // Save PNG (preserve alpha)
                                imagepng($qrIm, $path);

                                imagedestroy($qrIm);
                                imagedestroy($logoIm);
                                imagedestroy($resizedLogo);

                                \Log::info('QR generation: GD logo overlay applied for user '.$this->id);
                            } else {
                                \Log::warning('GD functions not available; skipping logo overlay');
                            }
                        } catch (\Exception $e) {
                            \Log::warning('Could not add GD logo overlay: '.$e->getMessage());
                        }
                    }
                } // end if function_exists(imagecreatefrompng)
            } // end if class_exists(Intervention\Image\ImageManager)

            // Return relative path on success
            return 'qrcodes/'.$filename;

        } catch (\Exception $e) {
            \Log::error('QR generation failed for user '.$this->id.': '.$e->getMessage());

            return null;
        }
    }

    /**
     * Get all chat conversations for this user
     */
    public function chatConversations(): BelongsToMany
    {
        return $this->belongsToMany(ChatConversation::class, 'chat_participants', 'user_id', 'conversation_id')
            ->using(ChatParticipant::class)
            ->withPivot(['role', 'last_read_at', 'muted_until', 'notifications_enabled', 'joined_at', 'left_at'])
            ->withTimestamps();
    }

    /**
     * Get active chat conversations (not left)
     */
    public function activeChatConversations(): BelongsToMany
    {
        return $this->chatConversations()->wherePivotNull('left_at');
    }

    /**
     * Get chat messages sent by this user
     */
    public function chatMessages(): HasMany
    {
        return $this->hasMany(ChatMessage::class);
    }

    /**
     * Get users blocked by this user
     */
    public function blockedUsers(): HasMany
    {
        return $this->hasMany(BlockedUser::class);
    }

    /**
     * Get users who have blocked this user
     */
    public function blockedBy(): HasMany
    {
        return $this->hasMany(BlockedUser::class, 'blocked_user_id');
    }

    /**
     * Check if this user has blocked another user
     */
    public function hasBlocked(User $user): bool
    {
        return $this->blockedUsers()->where('blocked_user_id', $user->id)->exists();
    }

    /**
     * Check if this user is blocked by another user
     */
    public function isBlockedBy(User $user): bool
    {
        return $this->blockedBy()->where('user_id', $user->id)->exists();
    }

    /**
     * Block another user
     */
    public function block(User $user, ?string $reason = null): bool
    {
        if ($this->id === $user->id) {
            return false;
        }

        if ($this->hasBlocked($user)) {
            return false;
        }

        $this->blockedUsers()->create([
            'blocked_user_id' => $user->id,
            'reason' => $reason,
        ]);

        return true;
    }

    /**
     * Unblock another user
     */
    public function unblock(User $user): bool
    {
        return $this->blockedUsers()->where('blocked_user_id', $user->id)->delete() > 0;
    }

    /**
     * Get the default notification preferences.
     *
     * @return array<string, bool>
     */
    public function getDefaultNotificationPreferences(): array
    {
        return [
            // Post interactions
            'post_reactions' => true,
            'post_comments' => true,
            'post_shares' => true,

            // Comment interactions
            'comment_reactions' => true,
            'comment_replies' => true,

            // Share interactions
            'share_reactions' => true,
            'share_comments' => true,

            // Social
            'user_connections' => true,

            // Groups
            'group_posts' => true,
            'group_membership' => true,
            'group_mentions' => true,

            // Organizations
            'organization_posts' => true,
            'organization_membership' => true,
            'organization_mentions' => true,

            // Messages
            'chat_messages' => true,

            // System
            'system_announcements' => true,
        ];
    }

    /**
     * Get the user's notification preferences merged with defaults.
     *
     * @return array<string, bool>
     */
    public function getNotificationPreferences(): array
    {
        return array_merge(
            $this->getDefaultNotificationPreferences(),
            $this->notification_preferences ?? []
        );
    }

    /**
     * Check if the user wants to receive a specific type of notification.
     */
    public function wantsNotification(string $type): bool
    {
        // Master toggle check
        if (! $this->notifications_enabled) {
            return false;
        }

        $preferences = $this->getNotificationPreferences();

        return $preferences[$type] ?? true;
    }

    /**
     * Check if the user wants browser notifications.
     */
    public function wantsBrowserNotifications(): bool
    {
        return $this->notifications_enabled && $this->browser_notifications_enabled;
    }

    /**
     * Get the URL for the user's notification avatar.
     */
    public function getNotificationAvatarUrl(): string
    {
        if ($this->avatar) {
            return \Illuminate\Support\Facades\Storage::disk('public')->url($this->avatar);
        }

        return '/default-avatar.svg';
    }
}
