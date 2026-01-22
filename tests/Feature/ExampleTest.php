<?php

it('redirects visitors to login when not authenticated', function () {
    $response = $this->get('/');

    $response->assertRedirect(route('login'));
});
