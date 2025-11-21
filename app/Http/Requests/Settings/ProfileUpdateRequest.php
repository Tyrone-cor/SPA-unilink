<?php

namespace App\Http\Requests\Settings;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProfileUpdateRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'username' => [
                'nullable',
                'string',
                'max:255',
                'alpha_dash',
                Rule::unique(User::class)->ignore($this->user()->id),
            ],
            'email' => [
                'required',
                'string',
                'lowercase',
                'email',
                'max:255',
                Rule::unique(User::class)->ignore($this->user()->id),
            ],
            'bio' => ['nullable', 'string', 'max:500'],
            'phone' => ['nullable', 'string', 'max:20'],
            'student_id' => ['nullable', 'string', 'max:20'],
            'avatar' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif', 'max:2048'],
            'background_photo' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif', 'max:5120'],

            // Academic Information
            'school_id' => ['nullable', 'exists:schools,id'],
            'campus_id' => ['nullable', 'exists:campuses,id'],
            'campus' => ['nullable', 'string', 'max:255'],
            'course_program' => ['nullable', 'string', 'max:255'],
            'year_level' => ['nullable', 'string', 'max:50'],
            'section' => ['nullable', 'string', 'max:10'],
            'enrollment_status' => ['nullable', 'in:active,loa,graduated'],
            'college_department' => ['nullable', 'string', 'max:255'],

            // Personal Information
            'contact_number' => ['nullable', 'string', 'max:20'],
            'address' => ['nullable', 'string', 'max:500'],
            'birthdate' => ['nullable', 'date', 'before:today'],

            // Teacher Information
            'faculty_id' => ['nullable', 'string', 'max:255'],

            // Platform-Specific Info
            'skills_interests' => ['nullable', 'array'],
            'skills_interests.*' => ['string', 'max:100'],

            // Social Links
            'social_links' => ['nullable', 'array'],
            'social_links.*.platform' => ['string', 'max:50'],
            'social_links.*.url' => ['url', 'max:255'],

            // Achievements
            'achievements' => ['nullable', 'array'],
            'achievements.*' => ['string', 'max:255'],

            // Privacy Settings
            'profile_visibility' => ['nullable', 'array'],
            'profile_visibility.*' => ['boolean'],
        ];
    }
}
