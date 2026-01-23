<?php

namespace App\Http\Requests;

use App\Models\Scholarship;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateScholarshipRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $scholarship = $this->route('scholarship');
        $user = $this->user();

        // Check if user can manage this scholarship
        if ($user->isAdmin()) {
            return true;
        }

        if ($scholarship->created_by === $user->id) {
            return true;
        }

        if ($user->hasManagementAccess()) {
            return true;
        }

        return false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:2000'],
            'amount' => ['nullable', 'numeric', 'min:0', 'max:999999.99'],
            'provider' => ['required', 'string', 'max:255'],
            'requirements' => ['required', 'string', 'max:2000'],
            'application_process' => ['required', 'string', 'max:2000'],
            'application_url' => ['nullable', 'url', 'max:255'],
            'deadline' => ['required', 'date', 'after:today'],
            'eligibility_criteria' => ['nullable', 'array'],
            'eligibility_criteria.*' => ['string', 'max:255'],
            'required_documents' => ['nullable', 'array'],
            'required_documents.*' => ['string', 'max:255'],
            'visibility' => ['nullable', Rule::in(Scholarship::VISIBILITY_OPTIONS)],
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.required' => 'Please enter a scholarship title.',
            'description.required' => 'Please provide a description for the scholarship.',
            'provider.required' => 'Please enter the provider/organization name.',
            'requirements.required' => 'Please list the general requirements.',
            'application_process.required' => 'Please describe the application process.',
            'deadline.required' => 'Please set an application deadline.',
            'deadline.after' => 'The deadline must be a future date.',
            'application_url.url' => 'Please enter a valid URL for the application link.',
        ];
    }
}
