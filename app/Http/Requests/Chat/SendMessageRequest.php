<?php

namespace App\Http\Requests\Chat;

use Illuminate\Foundation\Http\FormRequest;

class SendMessageRequest extends FormRequest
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
            'content' => 'nullable|string|max:5000',
            'type' => 'nullable|in:text,image,file,audio,video,system',
            'reply_to_id' => 'nullable|exists:chat_messages,id',
            'attachments' => 'nullable|array|max:10',
            'attachments.*' => 'file|max:102400', // 100MB per file
            'shared_post_id' => 'nullable|integer|exists:posts,id',  // For sharing posts to chat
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
            'content.max' => 'Message cannot exceed 5000 characters.',
            'attachments.max' => 'You can upload a maximum of 10 files.',
            'attachments.*.max' => 'Each file cannot exceed 100MB.',
        ];
    }

    /**
     * Configure the validator instance.
     */
    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $hasContent = ! empty($this->input('content'));
            $hasAttachments = $this->hasFile('attachments');

            if (! $hasContent && ! $hasAttachments) {
                $validator->errors()->add('content', 'Please provide a message or attach a file.');
            }
        });
    }
}
