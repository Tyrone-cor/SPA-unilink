<?php

it('redirects visitors to the dashboard entry point', function () {
    $response = $this->get('/');

    $response->assertRedirect('/dashboard');
});
