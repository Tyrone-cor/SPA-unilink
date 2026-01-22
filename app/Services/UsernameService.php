<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Str;

class UsernameService
{
    /**
     * Reserved usernames that cannot be used.
     * These include system routes, common reserved words, and potential security risks.
     *
     * @var array<string>
     */
    protected array $reservedUsernames = [
        // System routes
        'admin',
        'administrator',
        'api',
        'app',
        'auth',
        'dashboard',
        'help',
        'home',
        'login',
        'logout',
        'register',
        'settings',
        'profile',
        'account',
        'accounts',
        'user',
        'users',

        // Platform features
        'chat',
        'chats',
        'message',
        'messages',
        'notification',
        'notifications',
        'feed',
        'post',
        'posts',
        'comment',
        'comments',
        'share',
        'shares',
        'group',
        'groups',
        'organization',
        'organizations',
        'org',
        'orgs',
        'search',
        'explore',
        'discover',
        'saved',

        // Common reserved words
        'support',
        'contact',
        'about',
        'terms',
        'privacy',
        'legal',
        'copyright',
        'security',
        'report',
        'abuse',
        'spam',
        'null',
        'undefined',
        'root',
        'system',
        'www',
        'mail',
        'email',
        'ftp',

        // Platform-specific
        'unilink',
        'university',
        'campus',
        'school',
        'student',
        'teacher',
        'faculty',
        'staff',
        'alumni',
        'official',
        'verified',

        // Potentially confusing
        'me',
        'my',
        'self',
        'everyone',
        'all',
        'public',
        'private',
        'anonymous',
        'guest',
        'new',
        'edit',
        'create',
        'delete',
        'update',
    ];

    /**
     * Minimum username length.
     */
    protected int $minLength = 3;

    /**
     * Maximum username length.
     */
    protected int $maxLength = 30;

    /**
     * Generate a unique username from the user's name.
     */
    public function generateFromName(string $name): string
    {
        $baseUsername = $this->normalizeToUsername($name);

        // Ensure minimum length
        if (strlen($baseUsername) < $this->minLength) {
            $baseUsername = str_pad($baseUsername, $this->minLength, '0');
        }

        // Truncate if too long (leaving room for numbers)
        if (strlen($baseUsername) > $this->maxLength - 4) {
            $baseUsername = substr($baseUsername, 0, $this->maxLength - 4);
        }

        // If base username is reserved or exists, add a number
        $username = $baseUsername;
        $counter = 1;

        while ($this->isReserved($username) || $this->exists($username)) {
            $username = $baseUsername.$counter;
            $counter++;

            // Safety check to prevent infinite loops
            if ($counter > 9999) {
                $username = $baseUsername.Str::random(4);
                break;
            }
        }

        return $username;
    }

    /**
     * Normalize a name string to a valid username format.
     * Converts to lowercase, replaces spaces with dots, removes invalid characters.
     */
    public function normalizeToUsername(string $name): string
    {
        // Convert to lowercase
        $username = Str::lower($name);

        // Replace spaces with dots
        $username = str_replace(' ', '.', $username);

        // Remove any accents/diacritics
        $username = Str::ascii($username);

        // Keep only allowed characters: a-z, 0-9, dots, underscores
        $username = preg_replace('/[^a-z0-9._]/', '', $username);

        // Remove consecutive dots or underscores
        $username = preg_replace('/[._]{2,}/', '.', $username);

        // Remove leading/trailing dots or underscores
        $username = trim($username, '._');

        // Ensure it doesn't start with a number
        if (preg_match('/^[0-9]/', $username)) {
            $username = 'u'.$username;
        }

        return $username;
    }

    /**
     * Check if a username is reserved.
     */
    public function isReserved(string $username): bool
    {
        return in_array(Str::lower($username), $this->reservedUsernames, true);
    }

    /**
     * Check if a username already exists in the database.
     */
    public function exists(string $username, ?int $excludeUserId = null): bool
    {
        $query = User::query()->where('username', $username);

        if ($excludeUserId !== null) {
            $query->where('id', '!=', $excludeUserId);
        }

        return $query->exists();
    }

    /**
     * Validate a username.
     *
     * @return array{valid: bool, errors: array<string>}
     */
    public function validate(string $username, ?int $excludeUserId = null): array
    {
        $errors = [];

        // Check length
        if (strlen($username) < $this->minLength) {
            $errors[] = "Username must be at least {$this->minLength} characters.";
        }

        if (strlen($username) > $this->maxLength) {
            $errors[] = "Username must be no more than {$this->maxLength} characters.";
        }

        // Check format (lowercase, alphanumeric, dots, underscores)
        if (! preg_match('/^[a-z][a-z0-9._]*$/', $username)) {
            $errors[] = 'Username must start with a letter and contain only lowercase letters, numbers, dots, and underscores.';
        }

        // Check for consecutive dots or underscores
        if (preg_match('/[._]{2,}/', $username)) {
            $errors[] = 'Username cannot contain consecutive dots or underscores.';
        }

        // Check for trailing dots or underscores
        if (preg_match('/[._]$/', $username)) {
            $errors[] = 'Username cannot end with a dot or underscore.';
        }

        // Check if reserved
        if ($this->isReserved($username)) {
            $errors[] = 'This username is reserved and cannot be used.';
        }

        // Check if exists
        if ($this->exists($username, $excludeUserId)) {
            $errors[] = 'This username is already taken.';
        }

        return [
            'valid' => empty($errors),
            'errors' => $errors,
        ];
    }

    /**
     * Get the validation rules for username.
     *
     * @return array<string, mixed>
     */
    public function getValidationRules(?int $excludeUserId = null): array
    {
        return [
            'username' => [
                'required',
                'string',
                'min:'.$this->minLength,
                'max:'.$this->maxLength,
                'regex:/^[a-z][a-z0-9._]*$/',
                'not_regex:/[._]{2,}/',
                'not_regex:/[._]$/',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if ($this->isReserved($value)) {
                        $fail('This username is reserved and cannot be used.');
                    }
                },
                'unique:users,username'.($excludeUserId ? ','.$excludeUserId : ''),
            ],
        ];
    }

    /**
     * Get the list of reserved usernames.
     *
     * @return array<string>
     */
    public function getReservedUsernames(): array
    {
        return $this->reservedUsernames;
    }

    /**
     * Find a user by username.
     */
    public function findByUsername(string $username): ?User
    {
        return User::query()->where('username', $username)->first();
    }
}
