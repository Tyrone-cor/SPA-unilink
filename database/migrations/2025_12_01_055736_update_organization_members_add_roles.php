<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('organization_members', function (Blueprint $table) {
            $table->string('custom_role_title')->nullable()->after('role');
        });

        // Update role column - only run MySQL-specific ENUM modification for MySQL/MariaDB
        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE organization_members MODIFY COLUMN role ENUM('member', 'officer', 'secretary', 'treasurer', 'vice_president', 'president') DEFAULT 'member'");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('organization_members', function (Blueprint $table) {
            $table->dropColumn('custom_role_title');
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE organization_members MODIFY COLUMN role ENUM('member', 'officer', 'president') DEFAULT 'member'");
        }
    }
};
