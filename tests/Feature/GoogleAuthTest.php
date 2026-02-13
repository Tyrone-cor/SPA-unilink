<?php

use App\Models\User;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\GoogleProvider;
use Mockery\MockInterface;

beforeEach(function () {
    $this->faker = fake();
});

it('redirects to Google OAuth page', function () {
    $response = $this->get('/auth/google');

    $response->assertRedirect();
});

it('logs in existing user via Google', function () {
    // Create an existing user
    $user = User::factory()->create([
        'email' => 'existing@example.com',
        'google_id' => '123456789',
    ]);

    // Mock the Socialite Google user
    $abstractUser = Mockery::mock('Laravel\Socialite\Two\User');
    $abstractUser->shouldReceive('getId')
        ->andReturn('123456789');
    $abstractUser->shouldReceive('getEmail')
        ->andReturn('existing@example.com');
    $abstractUser->shouldReceive('getName')
        ->andReturn('Existing User');

    // Mock the Socialite provider
    Socialite::shouldReceive('driver')
        ->with('google')
        ->andReturn(
            Mockery::mock(GoogleProvider::class, function (MockInterface $mock) use ($abstractUser) {
                $mock->shouldReceive('user')->andReturn($abstractUser);
            })
        );

    $response = $this->get('/auth/google/callback');

    $response->assertRedirect('/');
    $this->assertAuthenticatedAs($user);
});

it('creates new user and logs them in via Google', function () {
    // Mock the Socialite Google user
    $abstractUser = Mockery::mock('Laravel\Socialite\Two\User');
    $abstractUser->shouldReceive('getId')
        ->andReturn('987654321');
    $abstractUser->shouldReceive('getEmail')
        ->andReturn('newuser@example.com');
    $abstractUser->shouldReceive('getName')
        ->andReturn('New User');

    // Mock the Socialite provider
    Socialite::shouldReceive('driver')
        ->with('google')
        ->andReturn(
            Mockery::mock(GoogleProvider::class, function (MockInterface $mock) use ($abstractUser) {
                $mock->shouldReceive('user')->andReturn($abstractUser);
            })
        );

    $response = $this->get('/auth/google/callback');

    $response->assertRedirect('/');

    // Check that user was created
    $this->assertDatabaseHas('users', [
        'email' => 'newuser@example.com',
        'name' => 'New User',
        'google_id' => '987654321',
    ]);

    // Check that user is authenticated
    $user = User::where('email', 'newuser@example.com')->first();
    $this->assertAuthenticatedAs($user);
    expect($user->email_verified_at)->not->toBeNull();
});

it('generates unique username from Google name', function () {
    // Create a user with a specific username
    User::factory()->create([
        'username' => 'john.doe',
        'email' => 'existing@example.com',
    ]);

    // Mock the Socialite Google user with the same name
    $abstractUser = Mockery::mock('Laravel\Socialite\Two\User');
    $abstractUser->shouldReceive('getId')
        ->andReturn('111222333');
    $abstractUser->shouldReceive('getEmail')
        ->andReturn('newjohn@example.com');
    $abstractUser->shouldReceive('getName')
        ->andReturn('John Doe');

    // Mock the Socialite provider
    Socialite::shouldReceive('driver')
        ->with('google')
        ->andReturn(
            Mockery::mock(GoogleProvider::class, function (MockInterface $mock) use ($abstractUser) {
                $mock->shouldReceive('user')->andReturn($abstractUser);
            })
        );

    $response = $this->get('/auth/google/callback');

    $response->assertRedirect('/');

    // Check that new user has username with suffix
    $newUser = User::where('email', 'newjohn@example.com')->first();
    expect($newUser->username)->toBe('john.doe.1');
});

it('logs in user with existing email instead of creating duplicate', function () {
    // Create an existing user without google_id
    $user = User::factory()->create([
        'email' => 'existing@example.com',
        'name' => 'Existing User',
    ]);

    // Mock the Socialite Google user with same email
    $abstractUser = Mockery::mock('Laravel\Socialite\Two\User');
    $abstractUser->shouldReceive('getId')
        ->andReturn('555666777');
    $abstractUser->shouldReceive('getEmail')
        ->andReturn('existing@example.com');
    $abstractUser->shouldReceive('getName')
        ->andReturn('Existing User');

    // Mock the Socialite provider
    Socialite::shouldReceive('driver')
        ->with('google')
        ->andReturn(
            Mockery::mock(GoogleProvider::class, function (MockInterface $mock) use ($abstractUser) {
                $mock->shouldReceive('user')->andReturn($abstractUser);
            })
        );

    $response = $this->get('/auth/google/callback');

    $response->assertRedirect('/');
    $this->assertAuthenticatedAs($user);

    // Ensure no duplicate user was created
    expect(User::where('email', 'existing@example.com')->count())->toBe(1);
});

it('handles Google OAuth errors gracefully', function () {
    // Mock a failed Socialite request
    Socialite::shouldReceive('driver')
        ->with('google')
        ->andReturn(
            Mockery::mock(GoogleProvider::class, function (MockInterface $mock) {
                $mock->shouldReceive('user')->andThrow(new \Exception('OAuth failed'));
            })
        );

    $response = $this->get('/auth/google/callback');

    $response->assertRedirect(route('login'));
    $this->assertGuest();
});

it('sets email as verified for Google authenticated users', function () {
    // Mock the Socialite Google user
    $abstractUser = Mockery::mock('Laravel\Socialite\Two\User');
    $abstractUser->shouldReceive('getId')
        ->andReturn('999888777');
    $abstractUser->shouldReceive('getEmail')
        ->andReturn('verified@example.com');
    $abstractUser->shouldReceive('getName')
        ->andReturn('Verified User');

    // Mock the Socialite provider
    Socialite::shouldReceive('driver')
        ->with('google')
        ->andReturn(
            Mockery::mock(GoogleProvider::class, function (MockInterface $mock) use ($abstractUser) {
                $mock->shouldReceive('user')->andReturn($abstractUser);
            })
        );

    $this->get('/auth/google/callback');

    $user = User::where('email', 'verified@example.com')->first();
    expect($user->email_verified_at)->not->toBeNull();
});
