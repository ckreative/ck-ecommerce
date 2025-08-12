<?php

namespace App\Http\Resources\Product;

use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\Organization\OrganizationResource;
use App\Http\Resources\Shop\ShopResource;
use App\Http\Resources\User\UserResource;

class ProductResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return array|\Illuminate\Contracts\Support\Arrayable|\JsonSerializable
     */
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'organization_id' => $this->organization_id,
            'shop_id' => $this->shop_id,
            'category_id' => $this->category_id,
            'name' => $this->name,
            'description' => $this->description,
            'price' => $this->price,
            'cost' => $this->cost,
            'sku' => $this->sku,
            'status' => $this->status,
            'type' => $this->type,
            'weight' => $this->weight,
            'dimensions' => $this->dimensions,
            'color' => $this->color,
            'size' => $this->size,
            'material' => $this->material,
            'slug' => $this->slug,
            'meta_description' => $this->meta_description,
            'images' => $this->images,
            'gallery' => $this->gallery,
            'featured_image' => $this->featured_image,
            'track_inventory' => $this->track_inventory,
            'allow_backorder' => $this->allow_backorder,
            'stock_quantity' => $this->stock_quantity,
            'low_stock_threshold' => $this->low_stock_threshold,
            'last_restocked_at' => $this->last_restocked_at?->toISOString(),
            'is_archived' => $this->is_archived,
            'archived_at' => $this->archived_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            
            // Relationships (conditionally loaded)
            'organization' => new OrganizationResource($this->whenLoaded('organization')),
            'shop' => new ShopResource($this->whenLoaded('shop')),
            'category' => $this->whenLoaded('category', function () {
                return [
                    'id' => $this->category?->id,
                    'name' => $this->category?->name,
                    'slug' => $this->category?->slug,
                ];
            }),
            'categories' => $this->whenLoaded('categories', function () {
                return $this->categories->map(function ($category) {
                    return [
                        'id' => $category->id,
                        'name' => $category->name,
                        'slug' => $category->slug,
                        'pivot' => [
                            'is_primary' => $category->pivot->is_primary,
                            'sort_order' => $category->pivot->sort_order,
                        ],
                    ];
                });
            }),
            'designs' => $this->whenLoaded('designs', function () {
                return $this->designs->map(function ($design) {
                    return [
                        'id' => $design->id,
                        'name' => $design->name,
                        'slug' => $design->slug,
                        'pivot' => [
                            'placement' => $design->pivot->placement,
                            'position' => $design->pivot->position,
                            'scale' => $design->pivot->scale,
                            'rotation' => $design->pivot->rotation,
                            'blend_mode' => $design->pivot->blend_mode,
                            'opacity' => $design->pivot->opacity,
                            'layer_order' => $design->pivot->layer_order,
                            'commission_override' => $design->pivot->commission_override,
                            'status' => $design->pivot->status,
                        ],
                    ];
                });
            }),
            'creator' => new UserResource($this->whenLoaded('creator')),
            'updater' => new UserResource($this->whenLoaded('updater')),
            'archiver' => new UserResource($this->whenLoaded('archiver')),
            
            // Computed attributes
            'formatted_price' => $this->formatted_price,
            'stock_status' => $this->stock_status,
            'is_low_stock' => $this->isLowStock(),
            'is_in_stock' => $this->isInStock(),
            'featured_image_url' => $this->featured_image_url,
            'can_be_ordered' => $this->isInStock() || $this->allow_backorder,
            'profit_margin' => $this->when(
                !is_null($this->price) && !is_null($this->cost),
                $this->price > 0 ? (($this->price - $this->cost) / $this->price) * 100 : 0
            ),
            'profit_amount' => $this->when(
                !is_null($this->price) && !is_null($this->cost),
                $this->price - $this->cost
            ),
            
            // Statistics (conditionally included)
            'stats' => $this->when($request->has('include_stats'), [
                'total_sold' => $this->total_sold ?? 0,
                'revenue_generated' => $this->revenue_generated ?? 0,
                'views_count' => $this->views_count ?? 0,
                'orders_count' => $this->orders_count ?? 0,
                'avg_rating' => $this->avg_rating ?? 0,
                'reviews_count' => $this->reviews_count ?? 0,
            ]),
            
            // SEO data (conditionally included)
            'seo' => $this->when($request->has('include_seo'), [
                'title' => $this->name,
                'description' => $this->meta_description ?: $this->description,
                'keywords' => $this->extractKeywords(),
                'og_image' => $this->featured_image_url,
                'canonical_url' => $this->getCanonicalUrl(),
            ]),
            
            // Links
            'links' => [
                'self' => route('api.v1.products.show', $this->id),
                'shop' => route('api.v1.shops.show', $this->shop_id),
                'organization' => route('api.v1.organizations.show', $this->organization_id),
                'category' => $this->category_id ? route('api.v1.categories.show', $this->category_id) : null,
                'stock' => route('api.v1.products.stock', $this->id),
                'archive' => route('api.v1.products.archive', $this->id),
                'unarchive' => route('api.v1.products.unarchive', $this->id),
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
        ];
    }

    /**
     * Extract keywords from product data for SEO.
     */
    private function extractKeywords(): array
    {
        $keywords = [];
        
        if ($this->name) {
            $keywords = array_merge($keywords, explode(' ', strtolower($this->name)));
        }
        
        if ($this->color) {
            $keywords[] = strtolower($this->color);
        }
        
        if ($this->size) {
            $keywords[] = strtolower($this->size);
        }
        
        if ($this->material) {
            $keywords[] = strtolower($this->material);
        }
        
        if ($this->type) {
            $keywords[] = strtolower($this->type);
        }
        
        // Remove duplicates and common words
        $keywords = array_unique($keywords);
        $commonWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
        $keywords = array_diff($keywords, $commonWords);
        
        return array_values(array_filter($keywords));
    }

    /**
     * Get the canonical URL for the product.
     */
    private function getCanonicalUrl(): string
    {
        if ($this->shop && $this->shop->domain) {
            return "https://{$this->shop->domain}/products/{$this->slug}";
        }
        
        return route('shop.products.show', [
            'organization' => $this->organization_id,
            'shop' => $this->shop_id,
            'product' => $this->slug
        ]);
    }
}