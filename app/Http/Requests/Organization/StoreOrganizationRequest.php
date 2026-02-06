<?php

namespace App\Http\Requests\Organization;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class StoreOrganizationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => [
                'required',
                'string',
                'max:255',
                'unique:organizations,name',
                function ($attribute, $value, $fail) {
                    // Check if the name can generate a valid slug
                    $slug = Str::slug($value);
                    if (empty($slug)) {
                        // Try with iconv transliteration
                        if (function_exists('iconv')) {
                            $transliterated = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $value);
                            $slug = $transliterated ? Str::slug($transliterated) : '';
                        }
                    }
                    if (empty($slug)) {
                        $fail('The organization name must contain at least some standard letters or numbers. Please avoid using only special Unicode characters (like fancy/stylized text).');
                    }
                },
            ],
            'description' => ['required', 'string', 'max:1000'],
            'about' => ['nullable', 'string', 'max:5000'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:20'],
            'website' => ['nullable', 'url', 'max:255'],
            'founded_date' => ['nullable', 'date'],
            'contact_info' => ['nullable', 'string', 'max:500'],
            'social_links' => ['nullable', 'array'],
            'social_links.*' => ['nullable', 'url', 'max:255'],
            'is_page_mode' => ['nullable', 'boolean'],
            'school_id' => ['required', 'exists:schools,id'],
            'campus_id' => ['required', 'exists:campuses,id'],
            'logo' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif', 'max:2048'],
            'cover_image' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif', 'max:5120'],
            'organization_request_id' => ['nullable', 'exists:organization_requests,id'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Organization name is required.',
            'name.unique' => 'An organization with this name already exists.',
            'description.required' => 'Please provide a description for the organization.',
            'school_id.required' => 'Please select a school.',
            'campus_id.required' => 'Please select a campus.',
            'logo.max' => 'Logo must not exceed 2MB.',
            'cover_image.max' => 'Cover image must not exceed 5MB.',
        ];
    }
}
