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
        Schema::create('shares', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('post_id')->constrained()->cascadeOnDelete();
            $table->text('message')->nullable();
            $table->enum('privacy_scope', ['public', 'friends', 'only_me', 'custom'])->default('public');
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
            $table->enum('share_type', ['direct', 'facebook', 'twitter', 'linkedin', 'copy_link'])->default('direct');
            $table->timestamps();

            $table->index(['user_id', 'post_id']);
            $table->index('share_type');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('shares');
    }
};
