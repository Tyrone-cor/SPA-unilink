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
        Schema::table('shares', function (Blueprint $table) {
            $table->foreignId('scholarship_id')->nullable()->after('post_id')->constrained()->cascadeOnDelete();

            // Make post_id nullable since shares can now be for either posts or scholarships
            $table->foreignId('post_id')->nullable()->change();

            // Add index for scholarship_id
            $table->index(['user_id', 'scholarship_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('shares', function (Blueprint $table) {
            $table->dropForeign(['scholarship_id']);
            $table->dropIndex(['user_id', 'scholarship_id']);
            $table->dropColumn('scholarship_id');

            // Revert post_id to not nullable
            $table->foreignId('post_id')->nullable(false)->change();
        });
    }
};
