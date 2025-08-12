<?php

namespace App\Http\Resources\Shop;

use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\Organization\OrganizationResource;
use App\Http\Resources\User\UserResource;

class ShopResource extends JsonResource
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
            'name' => $this->name,
            'slug' => $this->slug,
            'type' => $this->type,
            'description' => $this->description,
            'logo' => $this->logo,
            'domain' => $this->domain,
            'currency' => $this->currency,
            'timezone' => $this->timezone,
            'is_active' => $this->is_active,
            'settings' => $this->settings,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            
            // Relationships (conditionally loaded)
            'organization' => new OrganizationResource($this->whenLoaded('organization')),
            'users' => UserResource::collection($this->whenLoaded('users')),
            'managers' => UserResource::collection($this->whenLoaded('managers')),
            
            // Counts (conditionally loaded)
            'users_count' => $this->whenCounted('users'),
            'products_count' => $this->when(
                isset($this->products_count),
                $this->products_count
            ),
            'orders_count' => $this->when(
                isset($this->orders_count),
                $this->orders_count
            ),
            'customers_count' => $this->when(
                isset($this->customers_count),
                $this->customers_count
            ),
            
            // Computed attributes
            'is_mini_shop' => $this->type === 'mini-shop',
            'has_custom_domain' => !empty($this->domain),
            
            // Statistics (conditionally included)
            'stats' => $this->when($request->has('include_stats'), [
                'revenue_today' => $this->revenue_today ?? 0,
                'revenue_month' => $this->revenue_month ?? 0,
                'active_products' => $this->active_products ?? 0,
                'pending_orders' => $this->pending_orders ?? 0,
            ]),
            
            // Links
            'links' => [
                'self' => route('api.v1.shops.show', $this->id),
                'organization' => route('api.v1.organizations.show', $this->organization_id),
                'products' => route('api.v1.shops.products.index', $this->id),
                'orders' => route('api.v1.shops.orders.index', $this->id),
                'customers' => route('api.v1.shops.customers.index', $this->id),
                'stats' => route('api.v1.shops.stats', $this->id),
                'settings' => route('api.v1.shops.settings', $this->id),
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
}