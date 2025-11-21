<?php

use App\Models\Post;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\post;

it('creates a personal post from the dashboard composer', function (): void {
    $user = User::factory()->create();

    actingAs($user);

    $response = post(route('posts.store'), [
        'content' => 'Hello UniLink!',
    ]);

    $response->assertRedirect(route('dashboard'));

    $post = Post::query()->first();

    expect($post)
        ->not->toBeNull()
        ->content->toBe('Hello UniLink!')
        ->visibility->toBe('connections_only')
        ->user_id->toBe($user->id);
});

it('stores uploaded media alongside the post', function (): void {
    Storage::fake('public');

    $user = User::factory()->create();
    actingAs($user);

    $response = post(route('posts.store'), [
        'content' => 'Media-rich update',
        'images' => [UploadedFile::fake()->image('campus.jpg', 800, 600)],
        'attachments' => [UploadedFile::fake()->create('syllabus.pdf', 512)],
    ]);

    $response->assertRedirect(route('dashboard'));

    $post = Post::with('fileAttachments')->first();

    expect($post)->not->toBeNull();
    expect($post->images)->toHaveCount(1);
    expect(Storage::disk('public')->exists($post->images[0]))->toBeTrue();

    $attachment = $post->fileAttachments->first();
    expect($attachment)->not->toBeNull();
    expect(Storage::disk('public')->exists($attachment->file_path))->toBeTrue();
});
