<?php

namespace App\Http\Resources\Product;

use App\Http\Resources\BaseResourceCollection;

class ProductCollection extends BaseResourceCollection
{
    /**
     * The resource that this resource collects.
     *
     * @var string
     */
    public $collects = ProductResource::class;

    /**
     * Transform the resource collection into an array.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return array|\Illuminate\Contracts\Support\Arrayable|\JsonSerializable
     */
    public function toArray($request)
    {
        return [
            'data' => $this->collection,
            'meta' => [
                'current_page' => $this->currentPage(),
                'from' => $this->firstItem(),
                'last_page' => $this->lastPage(),
                'per_page' => $this->perPage(),
                'to' => $this->lastItem(),
                'total' => $this->total(),
                'has_more_pages' => $this->hasMorePages(),
                
                // Additional product-specific metadata
                'filters' => $this->getActiveFilters($request),
                'statistics' => $this->when($request->has('include_collection_stats'), [
                    'total_value' => $this->collection->sum('price'),
                    'average_price' => $this->collection->avg('price'),
                    'in_stock_count' => $this->collection->filter(fn($item) => $item->stock_status === 'in_stock')->count(),
                    'low_stock_count' => $this->collection->filter(fn($item) => $item->stock_status === 'low_stock')->count(),
                    'out_of_stock_count' => $this->collection->filter(fn($item) => $item->stock_status === 'out_of_stock')->count(),
                    'archived_count' => $this->collection->filter(fn($item) => $item->is_archived)->count(),
                    'categories_count' => $this->collection->pluck('category_id')->filter()->unique()->count(),
                    'shops_count' => $this->collection->pluck('shop_id')->unique()->count(),
                ]),
            ],
            'links' => [
                'first' => $this->url(1),
                'last' => $this->url($this->lastPage()),
                'prev' => $this->previousPageUrl(),
                'next' => $this->nextPageUrl(),
                'self' => $this->url($this->currentPage()),
            ],
        ];
    }

    /**
     * Get additional data that should be returned with the resource array.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return array
     */
    public function with($request)
    {
        return [
            'success' => true,
            'message' => $this->total() === 1 
                ? '1 product found' 
                : "{$this->total()} products found",
        ];
    }

    /**
     * Get the active filters applied to the collection.
     */
    private function getActiveFilters($request): array
    {
        $filters = [];
        
        $filterKeys = [
            'organization_id',
            'shop_id', 
            'category_id',
            'status',
            'stock_status',
            'search',
            'sort_by',
            'sort_order'
        ];
        
        foreach ($filterKeys as $key) {
            if ($request->has($key)) {
                $filters[$key] = $request->get($key);
            }
        }
        
        return $filters;
    }

    /**
     * Create an HTTP response that represents the object.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function toResponse($request)
    {
        return parent::toResponse($request)->header('X-Total-Count', $this->total());
    }
}