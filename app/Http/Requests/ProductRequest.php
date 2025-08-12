<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class ProductRequest extends BaseFormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true; // Authorization handled by controller/policies
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $productId = $this->route('product')?->id;
        
        return [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:2000',
            'price' => 'required|numeric|min:0|max:999999.99',
            'cost' => 'nullable|numeric|min:0|max:999999.99',
            'sku' => [
                'required',
                'string',
                'max:100',
                Rule::unique('products', 'sku')
                    ->ignore($productId)
                    ->where('organization_id', $this->organization_id)
            ],
            'category_id' => 'nullable|uuid|exists:categories,id',
            'organization_id' => 'required|uuid|exists:organizations,id',
            'shop_id' => 'required|uuid|exists:shops,id',
            'stock_quantity' => 'nullable|integer|min:0',
            'low_stock_threshold' => 'nullable|integer|min:0',
            'status' => 'required|in:active,inactive,draft',
            'type' => 'nullable|in:simple,variable,digital,service',
            'weight' => 'nullable|numeric|min:0',
            'dimensions' => 'nullable|array',
            'dimensions.length' => 'nullable|numeric|min:0',
            'dimensions.width' => 'nullable|numeric|min:0',
            'dimensions.height' => 'nullable|numeric|min:0',
            'color' => 'nullable|string|max:50',
            'size' => 'nullable|string|max:50',
            'material' => 'nullable|string|max:100',
            'slug' => [
                'nullable',
                'string',
                'max:255',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('products', 'slug')
                    ->ignore($productId)
                    ->where('organization_id', $this->organization_id)
            ],
            'meta_description' => 'nullable|string|max:160',
            'images' => 'nullable|array|max:10',
            'images.*' => 'string|max:255',
            'gallery' => 'nullable|array|max:20',
            'gallery.*' => 'string|max:255',
            'featured_image' => 'nullable|string|max:255',
            'track_inventory' => 'boolean',
            'allow_backorder' => 'boolean',
        ];
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'name' => 'product name',
            'description' => 'product description',
            'price' => 'product price',
            'cost' => 'product cost',
            'sku' => 'SKU',
            'category_id' => 'category',
            'organization_id' => 'organization',
            'shop_id' => 'shop',
            'stock_quantity' => 'stock quantity',
            'low_stock_threshold' => 'low stock threshold',
            'status' => 'product status',
            'type' => 'product type',
            'weight' => 'product weight',
            'dimensions.length' => 'length',
            'dimensions.width' => 'width',
            'dimensions.height' => 'height',
            'color' => 'product color',
            'size' => 'product size',
            'material' => 'product material',
            'slug' => 'product slug',
            'meta_description' => 'meta description',
            'images' => 'product images',
            'gallery' => 'product gallery',
            'featured_image' => 'featured image',
            'track_inventory' => 'track inventory',
            'allow_backorder' => 'allow backorder',
        ];
    }

    /**
     * Get the error messages for the defined validation rules.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'The product name is required.',
            'name.max' => 'The product name may not be greater than 255 characters.',
            'description.max' => 'The product description may not be greater than 2000 characters.',
            'price.required' => 'The product price is required.',
            'price.numeric' => 'The product price must be a number.',
            'price.min' => 'The product price must be at least $0.00.',
            'price.max' => 'The product price may not be greater than $999,999.99.',
            'cost.numeric' => 'The product cost must be a number.',
            'cost.min' => 'The product cost must be at least $0.00.',
            'cost.max' => 'The product cost may not be greater than $999,999.99.',
            'sku.required' => 'The SKU is required.',
            'sku.unique' => 'This SKU is already taken for this organization.',
            'sku.max' => 'The SKU may not be greater than 100 characters.',
            'category_id.uuid' => 'The category must be a valid UUID.',
            'category_id.exists' => 'The selected category is invalid.',
            'organization_id.required' => 'The organization is required.',
            'organization_id.uuid' => 'The organization must be a valid UUID.',
            'organization_id.exists' => 'The selected organization is invalid.',
            'shop_id.required' => 'The shop is required.',
            'shop_id.uuid' => 'The shop must be a valid UUID.',
            'shop_id.exists' => 'The selected shop is invalid.',
            'stock_quantity.integer' => 'The stock quantity must be a whole number.',
            'stock_quantity.min' => 'The stock quantity must be at least 0.',
            'low_stock_threshold.integer' => 'The low stock threshold must be a whole number.',
            'low_stock_threshold.min' => 'The low stock threshold must be at least 0.',
            'status.required' => 'The product status is required.',
            'status.in' => 'The product status must be active, inactive, or draft.',
            'type.in' => 'The product type must be simple, variable, digital, or service.',
            'weight.numeric' => 'The product weight must be a number.',
            'weight.min' => 'The product weight must be at least 0.',
            'dimensions.array' => 'The dimensions must be an array.',
            'dimensions.length.numeric' => 'The length must be a number.',
            'dimensions.length.min' => 'The length must be at least 0.',
            'dimensions.width.numeric' => 'The width must be a number.',
            'dimensions.width.min' => 'The width must be at least 0.',
            'dimensions.height.numeric' => 'The height must be a number.',
            'dimensions.height.min' => 'The height must be at least 0.',
            'slug.unique' => 'This product slug is already taken for this organization.',
            'slug.regex' => 'The product slug must only contain lowercase letters, numbers, and hyphens.',
            'meta_description.max' => 'The meta description may not be greater than 160 characters.',
            'images.array' => 'The images must be an array.',
            'images.max' => 'You may not upload more than 10 images.',
            'gallery.array' => 'The gallery must be an array.',
            'gallery.max' => 'You may not upload more than 20 gallery images.',
            'track_inventory.boolean' => 'Track inventory must be true or false.',
            'allow_backorder.boolean' => 'Allow backorder must be true or false.',
        ];
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        // Auto-generate slug if not provided
        if (empty($this->slug) && !empty($this->name)) {
            $this->merge([
                'slug' => $this->generateSlug($this->name)
            ]);
        }

        // Set default values
        $this->merge([
            'track_inventory' => $this->boolean('track_inventory', true),
            'allow_backorder' => $this->boolean('allow_backorder', false),
            'type' => $this->get('type', 'simple'),
            'status' => $this->get('status', 'active'),
        ]);

        // Clean up dimensions array
        if ($this->has('dimensions') && is_array($this->dimensions)) {
            $dimensions = array_filter($this->dimensions, function ($value) {
                return !is_null($value) && $value !== '';
            });
            $this->merge(['dimensions' => $dimensions ?: null]);
        }
    }

    /**
     * Configure the validator instance.
     *
     * @param  \Illuminate\Validation\Validator  $validator
     * @return void
     */
    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            // Ensure organization owns the shop
            if ($this->organization_id && $this->shop_id) {
                $shop = \App\Models\Shop::find($this->shop_id);
                if ($shop && $shop->organization_id !== $this->organization_id) {
                    $validator->errors()->add('shop_id', 'The selected shop does not belong to the organization.');
                }
            }

            // Validate category belongs to organization if provided
            if ($this->category_id && $this->organization_id) {
                $category = \App\Models\Category::find($this->category_id);
                if ($category && $category->organization_id !== $this->organization_id) {
                    $validator->errors()->add('category_id', 'The selected category does not belong to the organization.');
                }
            }

            // Validate stock quantity is required if track_inventory is true
            if ($this->boolean('track_inventory') && is_null($this->stock_quantity)) {
                $validator->errors()->add('stock_quantity', 'Stock quantity is required when tracking inventory.');
            }

            // Validate cost is not greater than price if both are provided
            if ($this->price && $this->cost && $this->cost > $this->price) {
                $validator->errors()->add('cost', 'Product cost cannot be greater than the selling price.');
            }
        });
    }

    /**
     * Generate a slug from the given text.
     */
    private function generateSlug(string $text): string
    {
        return strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $text), '-'));
    }
}