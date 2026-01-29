<?php

namespace App\Http\Requests\Post;

use App\Models\Post;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePostRequest extends FormRequest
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
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'organization_id' => $this->filled('organization_id') ? (int) $this->input('organization_id') : null,
            'group_id' => $this->filled('group_id') ? (int) $this->input('group_id') : null,
        ]);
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
