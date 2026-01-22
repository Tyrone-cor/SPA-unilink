<?php

namespace App\Http\Requests;

use App\Services\UsernameService;
use Illuminate\Foundation\Http\FormRequest;

class ConfirmUsernameRequest extends FormRequest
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
        $usernameService = app(UsernameService::class);

        return $usernameService->getValidationRules($this->user()?->id);
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'username.required' => 'Please enter a username.',
            'username.min' => 'Username must be at least :min characters.',
            'username.max' => 'Username must be no more than :max characters.',
            'username.regex' => 'Username must start with a letter and contain only lowercase letters, numbers, dots, and underscores.',
            'username.not_regex' => 'Username cannot contain consecutive dots or underscores, or end with a dot or underscore.',
            'username.unique' => 'This username is already taken.',
        ];
    }
}
