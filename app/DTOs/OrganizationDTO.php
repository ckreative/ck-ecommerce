<?php

namespace App\DTOs;

use App\Models\Organization;

class OrganizationDTO extends BaseDTO
{
    public function __construct(
        public readonly string $id,
        public readonly string $name,
        public readonly string $slug,
        public readonly ?string $domain,
        public readonly ?string $logo,
        public readonly ?string $description,
        public readonly array $settings,
        public readonly bool $isActive,
        public readonly string $createdAt,
        public readonly string $updatedAt,
        public readonly ?array $shops = null,
        public readonly ?array $users = null,
        public readonly ?int $shopsCount = null,
        public readonly ?int $usersCount = null,
    ) {}
    
    /**
     * Create DTO from Organization model
     */
    public static function fromModel($model): static
    {
        $organization = $model instanceof Organization ? $model : Organization::find($model);
        
        if (!$organization) {
            throw new \InvalidArgumentException('Invalid organization model');
        }
        
        return new static(
            id: $organization->id,
            name: $organization->name,
            slug: $organization->slug,
            domain: $organization->domain,
            logo: $organization->logo,
            description: $organization->description,
            settings: $organization->settings ?? [],
            isActive: (bool) $organization->is_active,
            createdAt: $organization->created_at->toISOString(),
            updatedAt: $organization->updated_at->toISOString(),
            shops: $organization->relationLoaded('shops') 
                ? ShopDTO::collection($organization->shops) 
                : null,
            users: $organization->relationLoaded('users')
                ? UserDTO::collection($organization->users)
                : null,
            shopsCount: $organization->shops_count ?? null,
            usersCount: $organization->users_count ?? null,
        );
    }
    
    /**
     * Create a minimal DTO for lists
     */
    public static function minimal($model): array
    {
        return [
            'id' => $model->id,
            'name' => $model->name,
            'slug' => $model->slug,
            'isActive' => (bool) $model->is_active,
        ];
    }
}