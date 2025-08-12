<?php

namespace App\Http\Resources\User;

use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\Organization\OrganizationResource;
use App\Http\Resources\Shop\ShopResource;

class UserResource extends JsonResource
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
            'email' => $this->email,
            'phone' => $this->phone,
            'avatar' => $this->avatar,
            'bio' => $this->bio,
            'is_super_admin' => $this->is_super_admin,
            'is_active' => $this->is_active ?? true,
            'email_verified_at' => $this->email_verified_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            
            // Relationships (conditionally loaded)
            'organizations' => OrganizationResource::collection($this->whenLoaded('organizations')),
            'shops' => ShopResource::collection($this->whenLoaded('shops')),
            'current_organization' => new OrganizationResource($this->whenLoaded('currentOrganization')),
            'current_shop' => new ShopResource($this->whenLoaded('currentShop')),
            
            // Pivot data (when user is loaded through organization/shop relationship)
            'pivot' => $this->when($this->pivot, [
                'role' => $this->pivot?->role,
                'permissions' => $this->pivot?->permissions,
                'joined_at' => $this->pivot?->created_at?->toISOString(),
                'updated_at' => $this->pivot?->updated_at?->toISOString(),
            ]),
            
            // Counts (conditionally loaded)
            'organizations_count' => $this->whenCounted('organizations'),
            'shops_count' => $this->whenCounted('shops'),
            
            // Role information (for current context)
            'role' => $this->when($request->has('include_role'), function () {
                if ($this->is_super_admin) {
                    return 'super_admin';
                }
                if ($this->pivot) {
                    return $this->pivot->role;
                }
                return 'user';
            }),
            
            // Permissions (for current context)
            'permissions' => $this->when($request->has('include_permissions'), function () {
                if ($this->is_super_admin) {
                    return ['*'];
                }
                if ($this->pivot && $this->pivot->permissions) {
                    return json_decode($this->pivot->permissions, true);
                }
                return [];
            }),
            
            // Settings
            'settings' => $this->when($request->user()?->id === $this->id, $this->settings),
            
            // Links
            'links' => [
                'self' => route('api.v1.users.show', $this->id),
                'avatar' => $this->avatar,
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