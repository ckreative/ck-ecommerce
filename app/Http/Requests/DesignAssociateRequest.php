<?php

namespace App\Http\Requests;

use App\Http\Requests\BaseFormRequest;
use App\Models\Product;

class DesignAssociateRequest extends BaseFormRequest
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
        return [
            'product_ids' => ['required', 'array', 'min:1'],
            'product_ids.*' => ['uuid', 'exists:products,id'],
            'commission_percentage' => ['nullable', 'numeric', 'between:0,100'],
            'flat_fee' => ['nullable', 'numeric', 'min:0'],
            'commission_type' => ['nullable', 'in:percentage,flat,both'],
            'is_primary' => ['boolean'],
            'position' => ['nullable', 'integer', 'min:1', 'max:10'],
            'placement' => ['nullable', 'in:front,back,left,right,top,bottom,all_over'],
            'customization_options' => ['nullable', 'array'],
            'customization_options.colors' => ['nullable', 'array'],
            'customization_options.sizes' => ['nullable', 'array'],
            'customization_options.positions' => ['nullable', 'array'],
        ];
    }

    /**
     * Get custom attributes for validator errors.
     */
    public function attributes(): array
    {
        return [
            'product_ids' => 'products',
            'product_ids.*' => 'product',
            'commission_percentage' => 'commission percentage',
            'flat_fee' => 'flat fee',
            'commission_type' => 'commission type',
            'is_primary' => 'primary design flag',
            'position' => 'design position',
            'placement' => 'design placement',
            'customization_options' => 'customization options',
            'customization_options.colors' => 'available colors',
            'customization_options.sizes' => 'available sizes',
            'customization_options.positions' => 'available positions',
        ];
    }

    /**
     * Get the error messages for the defined validation rules.
     */
    public function messages(): array
    {
        return [
            'product_ids.required' => 'At least one product must be selected for association.',
            'product_ids.array' => 'Products must be provided as an array.',
            'product_ids.min' => 'At least one product must be selected.',
            'product_ids.*.uuid' => 'Each product ID must be a valid UUID.',
            'product_ids.*.exists' => 'One or more selected products do not exist.',
            'commission_percentage.between' => 'Commission percentage must be between 0 and 100.',
            'flat_fee.min' => 'Flat fee must be a positive amount.',
            'commission_type.in' => 'Commission type must be percentage, flat, or both.',
            'is_primary.boolean' => 'Primary design flag must be true or false.',
            'position.between' => 'Position must be between 1 and 10.',
            'placement.in' => 'Placement must be front, back, left, right, top, bottom, or all_over.',
        ];
    }

    /**
     * Configure the validator instance.
     */
    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            if (!$this->hasValidationErrors()) {
                $this->validateProductAccess($validator);
                $this->validateDesignStatus($validator);
                $this->validateCommissionSettings($validator);
                $this->validatePrimaryAssignment($validator);
            }
        });
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        // Parse JSON fields if they come as strings
        if ($this->has('customization_options') && is_string($this->input('customization_options'))) {
            $this->merge(['customization_options' => json_decode($this->input('customization_options'), true) ?: []]);
        }
    }

    /**
     * Validate that the user has access to all specified products.
     */
    protected function validateProductAccess($validator): void
    {
        if (auth()->user()->isSuperAdmin()) {
            return;
        }

        $productIds = $this->input('product_ids', []);
        $organizationIds = auth()->user()->organizations()->pluck('organizations.id');

        $accessibleProductsCount = Product::whereIn('id', $productIds)
            ->whereHas('shop', function ($query) use ($organizationIds) {
                $query->whereIn('organization_id', $organizationIds);
            })
            ->count();

        if ($accessibleProductsCount !== count($productIds)) {
            $validator->errors()->add(
                'product_ids',
                'You do not have access to one or more of the specified products.'
            );
        }
    }

    /**
     * Validate design status for association.
     */
    protected function validateDesignStatus($validator): void
    {
        $design = $this->route('design');

        if ($design->status !== 'approved') {
            $validator->errors()->add(
                'design',
                'Only approved designs can be associated with products.'
            );
        }
    }

    /**
     * Validate commission settings.
     */
    protected function validateCommissionSettings($validator): void
    {
        $design = $this->route('design');
        $commissionType = $this->input('commission_type', $design->commission_type);
        $commissionPercentage = $this->input('commission_percentage');
        $flatFee = $this->input('flat_fee');

        // Use design defaults if not provided
        if (is_null($commissionPercentage)) {
            $commissionPercentage = $design->commission_percentage;
        }
        if (is_null($flatFee)) {
            $flatFee = $design->flat_fee;
        }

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
     * Validate primary design assignment logic.
     */
    protected function validatePrimaryAssignment($validator): void
    {
        $isPrimary = $this->input('is_primary', false);
        $productIds = $this->input('product_ids', []);

        if ($isPrimary && count($productIds) > 1) {
            $validator->errors()->add(
                'is_primary',
                'Primary design can only be assigned to one product at a time.'
            );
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