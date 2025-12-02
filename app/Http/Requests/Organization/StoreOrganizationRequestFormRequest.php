<?php

namespace App\Http\Requests\Organization;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrganizationRequestFormRequest extends FormRequest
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
            'organization_name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('organizations', 'name'),
                Rule::unique('organization_requests', 'organization_name')
                    ->where('status', 'pending'),
            ],
            'description' => ['required', 'string', 'min:10', 'max:1000'],
            'proof_document' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'organization_name.required' => 'Organization name is required.',
            'organization_name.unique' => 'An organization or pending request with this name already exists.',
            'description.required' => 'Please provide a description for the organization.',
            'description.min' => 'Description must be at least 10 characters.',
            'proof_document.required' => 'Please upload a proof document.',
            'proof_document.mimes' => 'Proof document must be a PDF, JPG, JPEG, or PNG file.',
            'proof_document.max' => 'Proof document must not exceed 5MB.',
        ];
    }
}
