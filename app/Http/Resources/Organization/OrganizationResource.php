<?php

namespace App\Http\Resources\Organization;

use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\Shop\ShopResource;
use App\Http\Resources\User\UserResource;

class OrganizationResource extends JsonResource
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
            'name' => $this->name,
            'slug' => $this->slug,
            'email' => $this->email,
            'description' => $this->description,
            'website' => $this->website,
            'phone' => $this->phone,
            'address' => $this->address,
            'city' => $this->city,
            'state' => $this->state,
            'country' => $this->country,
            'postal_code' => $this->postal_code,
            'timezone' => $this->timezone,
            'currency' => $this->currency,
            'tax_id' => $this->tax_id,
            'logo' => $this->logo,
            'is_active' => $this->is_active,
            'settings' => $this->settings,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            
            // Relationships (conditionally loaded)
            'shops' => ShopResource::collection($this->whenLoaded('shops')),
            'users' => UserResource::collection($this->whenLoaded('users')),
            
            // Counts (conditionally loaded)
            'shops_count' => $this->whenCounted('shops'),
            'users_count' => $this->whenCounted('users'),
            'active_shops_count' => $this->when(
                isset($this->active_shops_count),
                $this->active_shops_count
            ),
            
            // Computed attributes
            'has_active_subscription' => $this->when(
                $request->user()?->isSuperAdmin(),
                $this->has_active_subscription ?? false
            ),
            
            // Links
            'links' => [
                'self' => route('api.v1.organizations.show', $this->id),
                'shops' => route('api.v1.organizations.shops.index', $this->id),
                'users' => route('api.v1.organizations.users.index', $this->id),
                'stats' => route('api.v1.organizations.stats', $this->id),
                'settings' => route('api.v1.organizations.settings', $this->id),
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