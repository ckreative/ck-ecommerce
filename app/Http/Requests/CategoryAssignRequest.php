<?php

namespace App\Http\Requests;

use App\Http\Requests\BaseFormRequest;
use App\Models\Category;
use App\Models\Product;

class CategoryAssignRequest extends BaseFormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        // Check if user has permission to assign categories
        if (auth()->user()->isSuperAdmin()) {
            return true;
        }

        return auth()->user()->hasPermission('categories.assign');
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        return [
            'product_ids' => ['required', 'array', 'min:1'],
            'product_ids.*' => ['uuid', 'exists:products,id'],
            'is_primary' => ['boolean'],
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
            'is_primary' => 'primary category flag',
        ];
    }

    /**
     * Get the error messages for the defined validation rules.
     */
    public function messages(): array
    {
        return [
            'product_ids.required' => 'At least one product must be selected for assignment.',
            'product_ids.array' => 'Products must be provided as an array.',
            'product_ids.min' => 'At least one product must be selected.',
            'product_ids.*.uuid' => 'Each product ID must be a valid UUID.',
            'product_ids.*.exists' => 'One or more selected products do not exist.',
            'is_primary.boolean' => 'Primary category flag must be true or false.',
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
                $this->validatePrimaryAssignment($validator);
            }
        });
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
     * Validate primary category assignment logic.
     */
    protected function validatePrimaryAssignment($validator): void
    {
        $isPrimary = $this->input('is_primary', false);
        $productIds = $this->input('product_ids', []);

        if ($isPrimary && count($productIds) > 1) {
            $validator->errors()->add(
                'is_primary',
                'Primary category can only be assigned to one product at a time.'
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