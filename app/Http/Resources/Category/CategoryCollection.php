<?php

namespace App\Http\Resources\Category;

use App\Http\Resources\BaseResourceCollection;

class CategoryCollection extends BaseResourceCollection
{
    /**
     * The resource that this resource collects.
     *
     * @var string
     */
    public $collects = CategoryResource::class;

    /**
     * Transform the resource collection into an array.
     */
    public function toArray($request): array
    {
        return [
            'data' => $this->collection,
            'meta' => [
                'total' => $this->when($this->isPaginated(), $this->total()),
                'per_page' => $this->when($this->isPaginated(), $this->perPage()),
                'current_page' => $this->when($this->isPaginated(), $this->currentPage()),
                'last_page' => $this->when($this->isPaginated(), $this->lastPage()),
                'from' => $this->when($this->isPaginated(), $this->firstItem()),
                'to' => $this->when($this->isPaginated(), $this->lastItem()),
                'path' => $this->when($this->isPaginated(), $this->path()),
                'resource_type' => 'category_collection',
                'version' => '1.0',
                'count' => $this->collection->count(),
            ],
            'links' => $this->when($this->isPaginated(), [
                'first' => $this->url(1),
                'last' => $this->url($this->lastPage()),
                'prev' => $this->previousPageUrl(),
                'next' => $this->nextPageUrl(),
                'self' => $this->url($this->currentPage()),
            ]),
            'statistics' => $this->when(
                $request->get('include_stats', false),
                fn() => $this->getCategoryStatistics()
            ),
        ];
    }

    /**
     * Get statistics for the category collection.
     */
    protected function getCategoryStatistics(): array
    {
        $stats = [
            'total_categories' => $this->collection->count(),
            'levels' => [],
            'with_products' => 0,
            'without_products' => 0,
            'active' => 0,
            'inactive' => 0,
            'import_sources' => [],
        ];

        foreach ($this->collection as $category) {
            // Level distribution
            $level = $category->resource->level ?? 0;
            $stats['levels'][$level] = ($stats['levels'][$level] ?? 0) + 1;

            // Product association
            $hasProducts = $category->resource->relationLoaded('products') 
                ? $category->resource->products->count() > 0 
                : false;
            
            if ($hasProducts) {
                $stats['with_products']++;
            } else {
                $stats['without_products']++;
            }

            // Active status
            if ($category->resource->is_active) {
                $stats['active']++;
            } else {
                $stats['inactive']++;
            }

            // Import sources
            $source = $category->resource->import_source ?? 'manual';
            $stats['import_sources'][$source] = ($stats['import_sources'][$source] ?? 0) + 1;
        }

        return $stats;
    }

    /**
     * Check if the collection is paginated.
     */
    protected function isPaginated(): bool
    {
        return method_exists($this->resource, 'total');
    }
}