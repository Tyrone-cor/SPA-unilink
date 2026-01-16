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
        // Standard Laravel notification table (UUID-based)
        // Use Schema::hasTable check in case it already exists
        if (! Schema::hasTable('notifications')) {
            Schema::create('notifications', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->string('type'); // Notification class name
                $table->morphs('notifiable'); // polymorphic relation (user_id + type)
                $table->text('data'); // JSON payload
                $table->timestamp('read_at')->nullable();
                $table->timestamps();

                // Indexes for better query performance
                $table->index(['notifiable_type', 'notifiable_id', 'read_at']);
                $table->index(['notifiable_type', 'notifiable_id', 'created_at']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};
