<?php

use App\Models\User;

describe('username registration', function () {
    it('generates username automatically on registration', function () {
        $response = $this->post('/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertRedirect('/dashboard');

        $user = User::where('email', 'test@example.com')->first();
        expect($user)->not->toBeNull();
        expect($user->username)->not->toBeNull();
        expect($user->username)->toContain('test');
    });
});

describe('username confirmation', function () {
    it('can confirm username', function () {
        $user = User::factory()->unconfirmedUsername()->create([
            'username' => 'oldusername',
        ]);

        $this->actingAs($user);

        $response = $this->post('/username/confirm', [
            'username' => 'newusername',
        ]);

        $response->assertRedirect();
        $user->refresh();

        expect($user->username)->toBe('newusername');
        expect($user->hasConfirmedUsername())->toBeTrue();
    });

    it('rejects reserved usernames', function () {
        $user = User::factory()->unconfirmedUsername()->create();

        $this->actingAs($user);

        $response = $this->post('/username/confirm', [
            'username' => 'admin',
        ]);

        $response->assertSessionHasErrors('username');
    });

    it('rejects taken usernames', function () {
        User::factory()->create(['username' => 'takenname']);
        $user = User::factory()->unconfirmedUsername()->create();

        $this->actingAs($user);

        $response = $this->post('/username/confirm', [
            'username' => 'takenname',
        ]);

        $response->assertSessionHasErrors('username');
    });

    it('rejects invalid username formats', function () {
        $user = User::factory()->unconfirmedUsername()->create();

        $this->actingAs($user);

        // Too short
        $response = $this->post('/username/confirm', [
            'username' => 'ab',
        ]);
        $response->assertSessionHasErrors('username');

        // Starts with number
        $response = $this->post('/username/confirm', [
            'username' => '123test',
        ]);
        $response->assertSessionHasErrors('username');

        // Contains uppercase
        $response = $this->post('/username/confirm', [
            'username' => 'TestUser',
        ]);
        $response->assertSessionHasErrors('username');
    });
});

describe('username availability check', function () {
    it('returns available for valid usernames', function () {
        $user = User::factory()->create();

        $this->actingAs($user);

        $response = $this->getJson('/api/username/check?username=availableusername');

        $response->assertOk();
        $response->assertJson([
            'available' => true,
            'errors' => [],
        ]);
    });

    it('returns unavailable for taken usernames', function () {
        User::factory()->create(['username' => 'takenname']);
        $user = User::factory()->create();

        $this->actingAs($user);

        $response = $this->getJson('/api/username/check?username=takenname');

        $response->assertOk();
        $response->assertJson([
            'available' => false,
        ]);
    });

    it('returns unavailable for reserved usernames', function () {
        $user = User::factory()->create();

        $this->actingAs($user);

        $response = $this->getJson('/api/username/check?username=admin');

        $response->assertOk();
        $response->assertJson([
            'available' => false,
        ]);
    });
});

describe('username suggestions', function () {
    it('returns suggestions based on user name', function () {
        $user = User::factory()->create(['name' => 'John Doe']);

        $this->actingAs($user);

        $response = $this->getJson('/api/username/suggestions');

        $response->assertOk();
        $response->assertJsonStructure([
            'suggestions',
        ]);

        $suggestions = $response->json('suggestions');
        expect($suggestions)->toBeArray();
        expect(count($suggestions))->toBeGreaterThan(0);
    });
});

describe('profile routing', function () {
    it('can access profile by username', function () {
        $user = User::factory()->create(['username' => 'testuser']);

        $this->actingAs($user);

        $response = $this->get('/u/testuser');

        $response->assertOk();
    });

    it('redirects legacy id route to username route', function () {
        $user = User::factory()->create(['username' => 'testuser']);

        $this->actingAs($user);

        $response = $this->get('/user/'.$user->id);

        $response->assertRedirect('/u/testuser');
        $response->assertStatus(301);
    });

    it('returns 404 for non-existent username', function () {
        $user = User::factory()->create();

        $this->actingAs($user);

        $response = $this->get('/u/nonexistentuser');

        $response->assertNotFound();
    });

    it('returns 404 for non-existent id', function () {
        $user = User::factory()->create();

        $this->actingAs($user);

        $response = $this->get('/user/999999');

        $response->assertNotFound();
    });
});

describe('username confirmation middleware', function () {
    it('allows access for users with confirmed username', function () {
        $user = User::factory()->create(); // Has confirmed username by default

        $this->actingAs($user);

        // Test that confirmed users can access protected routes
        $response = $this->get('/dashboard');
        $response->assertOk();
    });
});
