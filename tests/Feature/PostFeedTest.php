<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia;

it('redirects guests to login', function () {
    $this->get(route('posts.index'))
        ->assertRedirect(route('login'));
});

it('renders the posts feed for authenticated users', function () {
    $this->actingAs(User::factory()->create());

    $response = $this->get(route('posts.index'));

    $response->assertOk();

    $response->assertInertia(function (AssertableInertia $page) {
        $page->component('posts/index')
            ->has('feed')
            ->has('meta', fn (AssertableInertia $meta) => $meta
                ->where('current_page', 1)
                ->where('per_page', 10)
                ->etc());
    });
});
