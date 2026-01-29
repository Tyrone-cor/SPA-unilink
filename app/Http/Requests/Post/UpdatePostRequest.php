<?php

namespace App\Http\Requests\Post;

use App\Models\Post;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePostRequest extends FormRequest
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
            'title' => ['nullable', 'string', 'max:255'],
            'content' => ['required', 'string'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['integer', 'exists:tags,id'],
            'organization_id' => ['nullable', 'integer', 'exists:organizations,id'],
            'group_id' => ['nullable', 'integer', 'exists:groups,id'],
            'images' => ['nullable', 'array', 'max:15'],
            'images.*' => ['file', 'image', 'max:5120'],
            'attachments' => ['nullable', 'array', 'max:10'],
            'attachments.*' => ['file', 'max:51200'],
            'facebook_embed_url' => ['nullable', 'url'],
            'is_pinned' => ['sometimes', 'boolean'],
            'status' => ['nullable', Rule::in(['published', 'draft', 'archived'])],
            'visibility' => ['nullable', Rule::in(Post::visibilityOptions())],
            'remove_images' => ['nullable', 'array'],
            'remove_images.*' => ['string'],
            'remove_attachments' => ['nullable', 'array'],
            'remove_attachments.*' => ['integer', 'exists:attachments,id'],
        ];
    }

    protected function prepareForValidation(): void
    {
        // Only merge organization_id and group_id if they are explicitly provided in the request
        // This allows the controller to preserve existing values when not editing these fields
        $data = [];

        if ($this->filled('organization_id')) {
            $data['organization_id'] = (int) $this->input('organization_id');
        }

        if ($this->filled('group_id')) {
            $data['group_id'] = (int) $this->input('group_id');
        }

        if (! empty($data)) {
            $this->merge($data);
        }
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            if ($this->filled('organization_id') && $this->filled('group_id')) {
                $validator->errors()->add('organization_id', 'Post cannot belong to both an organization and a group.');
            }
        });
    }
}
