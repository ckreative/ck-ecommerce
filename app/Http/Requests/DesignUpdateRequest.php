<?php

namespace App\Http\Requests;

use App\Http\Requests\BaseFormRequest;
use App\Models\Design;

class DesignUpdateRequest extends BaseFormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $design = $this->route('design');
        
        if (auth()->user()->isSuperAdmin()) {
            return true;
        }

        // Check if user has permission to manage all designs
        if (auth()->user()->hasPermission('designs.manage_all')) {
            return true;
        }

        // Check if user can manage their own designs and this is their design
        if (auth()->user()->hasPermission('designs.manage_own') && $design->designer_id === auth()->id()) {
            return true;
        }

        return false;
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        $design = $this->route('design');

        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'file' => ['nullable', 'file', 'mimes:jpg,jpeg,png,gif,svg,pdf,ai,eps,psd', 'max:10240'], // 10MB max
            'commission_percentage' => ['nullable', 'numeric', 'between:0,100'],
            'flat_fee' => ['nullable', 'numeric', 'min:0'],
            'commission_type' => ['nullable', 'in:percentage,flat,both'],
            'license_type' => ['sometimes', 'required', 'in:exclusive,non_exclusive,royalty_free'],
            'tags' => ['nullable', 'array', 'max:20'],
            'tags.*' => ['string', 'max:50'],
            'dimensions' => ['nullable', 'array'],
            'dimensions.width' => ['nullable', 'integer', 'min:1'],
            'dimensions.height' => ['nullable', 'integer', 'min:1'],
            'dimensions.unit' => ['nullable', 'in:px,in,cm,mm'],
            'colors' => ['nullable', 'array', 'max:20'],
            'colors.*' => ['string', 'regex:/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/'],
            'metadata' => ['nullable', 'array'],
            'settings' => ['nullable', 'array'],
            'status' => ['nullable', 'in:draft,pending_approval'],
        ];
    }

    /**
     * Get custom attributes for validator errors.
     */
    public function attributes(): array
    {
        return [
            'name' => 'design name',
            'description' => 'design description',
            'file' => 'design file',
            'commission_percentage' => 'commission percentage',
            'flat_fee' => 'flat fee',
            'commission_type' => 'commission type',
            'license_type' => 'license type',
            'tags' => 'tags',
            'tags.*' => 'tag',
            'dimensions' => 'dimensions',
            'dimensions.width' => 'width',
            'dimensions.height' => 'height',
            'dimensions.unit' => 'unit',
            'colors' => 'colors',
            'colors.*' => 'color',
            'metadata' => 'metadata',
            'settings' => 'settings',
            'status' => 'status',
        ];
    }

    /**
     * Get the error messages for the defined validation rules.
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Design name is required.',
            'name.max' => 'Design name cannot exceed 255 characters.',
            'description.max' => 'Design description cannot exceed 1000 characters.',
            'file.mimes' => 'Design file must be a valid image or design file (JPG, PNG, GIF, SVG, PDF, AI, EPS, PSD).',
            'file.max' => 'Design file size cannot exceed 10MB.',
            'commission_percentage.between' => 'Commission percentage must be between 0 and 100.',
            'flat_fee.min' => 'Flat fee must be a positive amount.',
            'commission_type.in' => 'Commission type must be percentage, flat, or both.',
            'license_type.required' => 'License type is required.',
            'license_type.in' => 'License type must be exclusive, non_exclusive, or royalty_free.',
            'tags.max' => 'Maximum 20 tags allowed.',
            'tags.*.max' => 'Each tag cannot exceed 50 characters.',
            'dimensions.width.integer' => 'Width must be a whole number.',
            'dimensions.height.integer' => 'Height must be a whole number.',
            'dimensions.unit.in' => 'Unit must be px, in, cm, or mm.',
            'colors.max' => 'Maximum 20 colors allowed.',
            'colors.*.regex' => 'Each color must be a valid hex color code.',
            'status.in' => 'Status must be draft or pending_approval.',
        ];
    }

    /**
     * Configure the validator instance.
     */
    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            if (!$this->hasValidationErrors()) {
                $this->validateDesignEditability($validator);
                $this->validateCommissionSettings($validator);
                $this->validateFileType($validator);
            }
        });
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        // Parse JSON fields if they come as strings
        if ($this->has('tags') && is_string($this->input('tags'))) {
            $this->merge(['tags' => json_decode($this->input('tags'), true) ?: []]);
        }

        if ($this->has('colors') && is_string($this->input('colors'))) {
            $this->merge(['colors' => json_decode($this->input('colors'), true) ?: []]);
        }

        if ($this->has('dimensions') && is_string($this->input('dimensions'))) {
            $this->merge(['dimensions' => json_decode($this->input('dimensions'), true) ?: []]);
        }

        if ($this->has('metadata') && is_string($this->input('metadata'))) {
            $this->merge(['metadata' => json_decode($this->input('metadata'), true) ?: []]);
        }

        if ($this->has('settings') && is_string($this->input('settings'))) {
            $this->merge(['settings' => json_decode($this->input('settings'), true) ?: []]);
        }
    }

    /**
     * Validate if design can be edited.
     */
    protected function validateDesignEditability($validator): void
    {
        $design = $this->route('design');

        if (!$design->isEditable()) {
            $validator->errors()->add(
                'status',
                'This design cannot be modified in its current status.'
            );
        }

        // Additional restrictions for non-admin users
        if (!auth()->user()->isSuperAdmin() && !auth()->user()->hasPermission('designs.manage_all')) {
            // Only allow editing of own designs
            if ($design->designer_id !== auth()->id()) {
                $validator->errors()->add(
                    'design',
                    'You can only edit your own designs.'
                );
            }

            // Don't allow changing commission settings if design has usage
            if ($design->usage_count > 0) {
                $restrictedFields = ['commission_percentage', 'flat_fee', 'commission_type'];
                foreach ($restrictedFields as $field) {
                    if ($this->has($field)) {
                        $validator->errors()->add(
                            $field,
                            'Commission settings cannot be changed after the design has been used.'
                        );
                    }
                }
            }
        }
    }

    /**
     * Validate commission settings.
     */
    protected function validateCommissionSettings($validator): void
    {
        $commissionType = $this->input('commission_type');
        $commissionPercentage = $this->input('commission_percentage');
        $flatFee = $this->input('flat_fee');

        if ($commissionType === 'percentage' && is_null($commissionPercentage)) {
            $validator->errors()->add(
                'commission_percentage',
                'Commission percentage is required when commission type is percentage.'
            );
        }

        if ($commissionType === 'flat' && is_null($flatFee)) {
            $validator->errors()->add(
                'flat_fee',
                'Flat fee is required when commission type is flat.'
            );
        }

        if ($commissionType === 'both' && (is_null($commissionPercentage) || is_null($flatFee))) {
            if (is_null($commissionPercentage)) {
                $validator->errors()->add(
                    'commission_percentage',
                    'Commission percentage is required when commission type is both.'
                );
            }
            if (is_null($flatFee)) {
                $validator->errors()->add(
                    'flat_fee',
                    'Flat fee is required when commission type is both.'
                );
            }
        }
    }

    /**
     * Validate file type based on content.
     */
    protected function validateFileType($validator): void
    {
        if (!$this->hasFile('file')) {
            return;
        }

        $file = $this->file('file');
        $mimeType = $file->getMimeType();

        // Additional validation for design files
        $allowedMimeTypes = [
            'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/svg+xml',
            'application/pdf', 'application/postscript', 'application/illustrator',
            'image/vnd.adobe.photoshop', 'application/x-photoshop'
        ];

        if (!in_array($mimeType, $allowedMimeTypes)) {
            $validator->errors()->add(
                'file',
                'The uploaded file type is not supported for designs.'
            );
        }

        // Check if it's actually an image for image types
        if (str_starts_with($mimeType, 'image/') && $mimeType !== 'image/svg+xml') {
            $imageInfo = @getimagesize($file->getPathname());
            if ($imageInfo === false) {
                $validator->errors()->add(
                    'file',
                    'The uploaded image file appears to be corrupted.'
                );
            }
        }
    }

    /**
     * Check if there are any validation errors so far.
     */
    private function hasValidationErrors(): bool
    {
        return !empty($this->validator->errors()->toArray());
    }
}