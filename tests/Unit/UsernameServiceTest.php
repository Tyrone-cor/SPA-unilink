<?php

use App\Services\UsernameService;

beforeEach(function () {
    $this->usernameService = new UsernameService;
});

describe('normalizeToUsername', function () {
    it('converts name to lowercase', function () {
        expect($this->usernameService->normalizeToUsername('John Doe'))
            ->toBe('john.doe');
    });

    it('replaces spaces with dots', function () {
        expect($this->usernameService->normalizeToUsername('Jane Smith'))
            ->toBe('jane.smith');
    });

    it('removes special characters', function () {
        expect($this->usernameService->normalizeToUsername('José García'))
            ->toBe('jose.garcia');
    });

    it('removes invalid characters', function () {
        // @ and # are removed, no space so no dot
        expect($this->usernameService->normalizeToUsername('John@Doe#123'))
            ->toBe('johndoe123');
    });

    it('removes consecutive dots', function () {
        expect($this->usernameService->normalizeToUsername('John  Doe'))
            ->toBe('john.doe');
    });

    it('removes leading and trailing dots', function () {
        expect($this->usernameService->normalizeToUsername('.John Doe.'))
            ->toBe('john.doe');
    });

    it('prefixes username starting with number', function () {
        expect($this->usernameService->normalizeToUsername('123John'))
            ->toBe('u123john');
    });
});

describe('isReserved', function () {
    it('returns true for reserved usernames', function () {
        expect($this->usernameService->isReserved('admin'))->toBeTrue();
        expect($this->usernameService->isReserved('login'))->toBeTrue();
        expect($this->usernameService->isReserved('api'))->toBeTrue();
        expect($this->usernameService->isReserved('settings'))->toBeTrue();
        expect($this->usernameService->isReserved('profile'))->toBeTrue();
    });

    it('returns false for non-reserved usernames', function () {
        expect($this->usernameService->isReserved('john.doe'))->toBeFalse();
        expect($this->usernameService->isReserved('jane_smith'))->toBeFalse();
        expect($this->usernameService->isReserved('user123'))->toBeFalse();
    });

    it('is case insensitive', function () {
        expect($this->usernameService->isReserved('ADMIN'))->toBeTrue();
        expect($this->usernameService->isReserved('Admin'))->toBeTrue();
    });
});

describe('getReservedUsernames', function () {
    it('returns array of reserved usernames', function () {
        $reserved = $this->usernameService->getReservedUsernames();

        expect($reserved)->toBeArray();
        expect($reserved)->toContain('admin');
        expect($reserved)->toContain('login');
        expect($reserved)->toContain('api');
    });
});
