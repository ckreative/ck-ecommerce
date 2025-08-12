<?php

namespace App\Http\Resources\Category;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CategoryResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'parent_id' => $this->parent_id,
            'level' => $this->level,
            'path' => $this->path,
            'image_url' => $this->image_url,
            'meta_title' => $this->meta_title,
            'meta_description' => $this->meta_description,
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
            'google_category_id' => $this->google_category_id,
            'import_source' => $this->import_source,
            'taxonomy_data' => $this->taxonomy_data,
            'product_count' => $this->when(
                $this->relationLoaded('products'),
                fn() => $this->products->count()
            ),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            
            // Relationships
            'parent' => $this->when(
                $this->relationLoaded('parent') && $this->parent,
                fn() => new CategoryResource($this->parent)
            ),
            'children' => $this->when(
                $this->relationLoaded('children'),
                fn() => CategoryResource::collection($this->children)
            ),
            'products' => $this->when(
                $this->relationLoaded('products'),
                function () {
                    return $this->products->map(function ($product) {
                        return [
                            'id' => $product->id,
                            'name' => $product->name,
                            'sku' => $product->sku,
                            'status' => $product->status,
                            'is_primary' => $product->pivot?->is_primary ?? false,
                            'assigned_at' => $product->pivot?->assigned_at,
                            'assigned_by' => $product->pivot?->assigned_by,
                        ];
                    });
                }
            ),
            
            // Computed attributes
            'breadcrumb' => $this->when(
                $this->relationLoaded('parent'),
                fn() => $this->getBreadcrumb()
            ),
            'hierarchy_display' => $this->getHierarchyDisplay(),
            'full_path' => $this->getFullPath(),
        ];
    }

    /**
     * Get the breadcrumb trail for this category.
     */
    protected function getBreadcrumb(): array
    {
        $breadcrumb = [];
        $current = $this->resource;
        
        while ($current) {
            array_unshift($breadcrumb, [
                'id' => $current->id,
                'name' => $current->name,
                'slug' => $current->slug,
                'level' => $current->level,
            ]);
            $current = $current->parent;
        }
        
        return $breadcrumb;
    }

    /**
     * Get hierarchy display string.
     */
    protected function getHierarchyDisplay(): string
    {
        $prefix = str_repeat('  ', $this->level);
        return $prefix . $this->name;
    }

    /**
     * Get full path string.
     */
    protected function getFullPath(): string
    {
        if (!$this->path) {
            return $this->name;
        }

        // Convert path like "/1/2/3" to category names
        $pathIds = array_filter(explode('/', trim($this->path, '/')));
        
        if (empty($pathIds)) {
            return $this->name;
        }

        // If we have parent loaded, we can build the path
        if ($this->relationLoaded('parent')) {
            $breadcrumb = $this->getBreadcrumb();
            return implode(' > ', array_column($breadcrumb, 'name'));
        }

        // Fallback to current name if parent not loaded
        return $this->name;
    }

    /**
     * Additional resource data that may be needed.
     */
    public function with(Request $request): array
    {
        return [
            'meta' => [
                'resource_type' => 'category',
                'version' => '1.0',
            ],
        ];
    }
}