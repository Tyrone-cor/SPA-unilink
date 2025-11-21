<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('posts', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->longText('content');
            $table->enum('type', ['announcement', 'event', 'financial_report', 'general'])->default('general');
            $table->foreignId('post_method_id')->nullable()->constrained()->nullOnDelete();
            $table->json('images')->nullable();
            $table->json('attachments')->nullable();
            $table->string('facebook_embed_url')->nullable();
            $table->boolean('is_pinned')->default(false);
            $table->enum('status', ['published', 'draft', 'archived'])->default('published');
            $table->enum('visibility', [
                'public',
                'private',
                'connections_only',
                'same_school_only',
                'same_campus_only',
                'organization_only',
                'officers_only',
                'group_members_only',
            ])->default('public');
            $table->enum('approval_status', ['approved', 'pending', 'rejected'])->default('approved');
            $table->timestamp('approved_at')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('organization_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('group_id')->nullable()->constrained()->cascadeOnDelete();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            $table->index('post_method_id');
            $table->index(['organization_id', 'group_id']);
            $table->index('visibility');
            $table->index(['approval_status', 'group_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('posts');
    }
};
