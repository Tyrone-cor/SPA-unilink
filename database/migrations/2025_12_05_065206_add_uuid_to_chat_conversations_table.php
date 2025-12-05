<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('chat_conversations', function (Blueprint $table) {
            $table->uuid('uuid')->nullable()->after('id');
        });

        // Generate UUIDs for existing conversations
        DB::table('chat_conversations')->whereNull('uuid')->cursor()->each(function ($conversation) {
            DB::table('chat_conversations')
                ->where('id', $conversation->id)
                ->update(['uuid' => Str::uuid()->toString()]);
        });

        // Make UUID required and unique
        Schema::table('chat_conversations', function (Blueprint $table) {
            $table->uuid('uuid')->nullable(false)->unique()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('chat_conversations', function (Blueprint $table) {
            $table->dropColumn('uuid');
        });
    }
};
