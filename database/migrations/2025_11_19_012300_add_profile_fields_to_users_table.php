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
            // Add missing base columns that may have been added manually
            if (! Schema::hasColumn('users', 'username')) {
                $table->string('username')->unique()->nullable()->after('name');
            }
            if (! Schema::hasColumn('users', 'bio')) {
                $table->text('bio')->nullable()->after('email');
            }
            if (! Schema::hasColumn('users', 'avatar')) {
                $table->string('avatar')->nullable()->after('bio');
            }
            if (! Schema::hasColumn('users', 'background_photo')) {
                $table->string('background_photo')->nullable()->after('avatar');
            }
            if (! Schema::hasColumn('users', 'phone')) {
                $table->string('phone', 20)->nullable()->after('background_photo');
            }
            if (! Schema::hasColumn('users', 'student_id')) {
                $table->string('student_id')->unique()->nullable()->after('phone');
            }
            if (! Schema::hasColumn('users', 'role')) {
                $table->enum('role', ['student', 'teacher', 'admin'])->default('student')->after('student_id');
            }
            if (! Schema::hasColumn('users', 'qr_code_path')) {
                $table->string('qr_code_path')->nullable()->after('role');
            }
            if (! Schema::hasColumn('users', 'school_id')) {
                $table->foreignId('school_id')->nullable()->constrained()->nullOnDelete()->after('qr_code_path');
            }

            // Academic Information
            if (! Schema::hasColumn('users', 'campus_id')) {
                $table->foreignId('campus_id')->nullable()->constrained()->nullOnDelete()->after('school_id');
            }
            if (! Schema::hasColumn('users', 'campus')) {
                $table->string('campus')->nullable()->after('campus_id'); // Backward compatibility
            }
            if (! Schema::hasColumn('users', 'course_program')) {
                $table->string('course_program')->nullable()->after('campus');
            }
            if (! Schema::hasColumn('users', 'year_level')) {
                $table->string('year_level', 50)->nullable()->after('course_program');
            }
            if (! Schema::hasColumn('users', 'section')) {
                $table->string('section', 10)->nullable()->after('year_level');
            }
            if (! Schema::hasColumn('users', 'enrollment_status')) {
                $table->enum('enrollment_status', ['active', 'loa', 'graduated'])->nullable()->after('section');
            }
            if (! Schema::hasColumn('users', 'college_department')) {
                $table->string('college_department')->nullable()->after('enrollment_status');
            }

            // Personal Information
            if (! Schema::hasColumn('users', 'contact_number')) {
                $table->string('contact_number', 20)->nullable()->after('college_department');
            }
            if (! Schema::hasColumn('users', 'address')) {
                $table->text('address')->nullable()->after('contact_number');
            }
            if (! Schema::hasColumn('users', 'birthdate')) {
                $table->date('birthdate')->nullable()->after('address');
            }

            // Teacher Information
            if (! Schema::hasColumn('users', 'faculty_id')) {
                $table->string('faculty_id')->nullable()->after('birthdate');
            }

            // Platform-Specific Info
            if (! Schema::hasColumn('users', 'skills_interests')) {
                $table->json('skills_interests')->nullable()->after('faculty_id');
            }
            if (! Schema::hasColumn('users', 'social_links')) {
                $table->json('social_links')->nullable()->after('skills_interests');
            }
            if (! Schema::hasColumn('users', 'achievements')) {
                $table->json('achievements')->nullable()->after('social_links');
            }

            // Privacy Settings
            if (! Schema::hasColumn('users', 'profile_visibility')) {
                $table->json('profile_visibility')->nullable()->after('achievements');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Drop foreign keys first
            if (Schema::hasColumn('users', 'campus_id')) {
                $table->dropForeign(['campus_id']);
            }
            if (Schema::hasColumn('users', 'school_id')) {
                $table->dropForeign(['school_id']);
            }

            // Drop columns if they exist
            $columnsToCheck = [
                'username',
                'bio',
                'avatar',
                'background_photo',
                'phone',
                'student_id',
                'role',
                'qr_code_path',
                'school_id',
                'campus_id',
                'campus',
                'course_program',
                'year_level',
                'section',
                'enrollment_status',
                'college_department',
                'contact_number',
                'address',
                'birthdate',
                'faculty_id',
                'skills_interests',
                'social_links',
                'achievements',
                'profile_visibility',
            ];

            foreach ($columnsToCheck as $column) {
                if (Schema::hasColumn('users', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
