<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\QrCodeController;
use App\Http\Controllers\ReportedPostController;
use App\Http\Controllers\SavedPostController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/dashboard')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('posts', [PostController::class, 'index'])->name('posts.index');
    Route::post('posts', [PostController::class, 'store'])->name('posts.store');
    Route::get('posts/{post}', [PostController::class, 'show'])->name('posts.show');
    Route::put('posts/{post}', [PostController::class, 'update'])->name('posts.update');
    Route::delete('posts/{post}', [PostController::class, 'destroy'])->name('posts.destroy');

    // Profile routes
    Route::get('profile/{user?}', [ProfileController::class, 'show'])->name('profile.show');
    Route::patch('profile/background-photo', [ProfileController::class, 'uploadBackgroundPhoto'])->name('profile.background-photo.upload');
    Route::delete('profile/background-photo', [ProfileController::class, 'deleteBackgroundPhoto'])->name('profile.background-photo.delete');
    Route::post('profile/qr-code/generate', [QrCodeController::class, 'generate'])->name('profile.qr-code.generate');
    Route::get('profile/qr-code/download', [QrCodeController::class, 'download'])->name('profile.qr-code.download');

    // API Routes for School and Campus
    Route::get('api/schools/{school}/campuses', function ($schoolId) {
        return \App\Models\Campus::where('school_id', $schoolId)->active()->get();
    });

    // Reactions
    Route::post('reactions/toggle', [\App\Http\Controllers\ReactionController::class, 'toggle'])->name('reactions.toggle');

    // Saved posts
    Route::get('saved-posts', [SavedPostController::class, 'index'])->name('saved-posts.index');
    Route::post('posts/{post}/save', [SavedPostController::class, 'toggle'])->name('posts.save');

    // Reported posts
    Route::post('posts/{post}/report', [ReportedPostController::class, 'store'])->name('posts.report');

    // Comment routes
    Route::get('posts/{post}/comments', [\App\Http\Controllers\CommentController::class, 'index'])->name('posts.comments.index');
    Route::post('posts/{post}/comments', [\App\Http\Controllers\CommentController::class, 'store'])->name('posts.comments.store');
    Route::put('comments/{comment}', [\App\Http\Controllers\CommentController::class, 'update'])->name('comments.update');
    Route::delete('comments/{comment}', [\App\Http\Controllers\CommentController::class, 'destroy'])->name('comments.destroy');
    Route::post('comments/{comment}/like', [\App\Http\Controllers\CommentController::class, 'toggleLike'])->name('comments.like');
});

require __DIR__.'/settings.php';
