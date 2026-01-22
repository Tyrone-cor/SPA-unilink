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
        Schema::table('users', function (Blueprint $table) {
            // Add username_confirmed_at to track when user confirmed their username
            if (! Schema::hasColumn('users', 'username_confirmed_at')) {
                $table->timestamp('username_confirmed_at')->nullable()->after('username');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'username_confirmed_at')) {
                $table->dropColumn('username_confirmed_at');
            }
        });
    }
};
