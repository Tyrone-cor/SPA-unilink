<?php

namespace App\Http\Requests\Chat;

use Illuminate\Foundation\Http\FormRequest;

class CreateGroupRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => 'required|string|min:2|max:100',
            'description' => 'nullable|string|max:500',
            'avatar' => 'nullable|image|max:5120', // 5MB
            'members' => 'required|array|min:1',
            'members.*' => 'exists:users,id',
        ];
    }

    /**
     * Get custom error messages for validation rules.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Group name is required.',
            'name.min' => 'Group name must be at least 2 characters.',
            'name.max' => 'Group name cannot exceed 100 characters.',
            'description.max' => 'Description cannot exceed 500 characters.',
            'avatar.image' => 'Avatar must be an image file.',
            'avatar.max' => 'Avatar cannot exceed 5MB.',
            'members.required' => 'Please select at least one member.',
            'members.min' => 'Please select at least one member.',
        ];
    }
}
