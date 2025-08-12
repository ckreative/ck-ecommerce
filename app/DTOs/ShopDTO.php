<?php

namespace App\DTOs;

use App\Models\Shop;

class ShopDTO extends BaseDTO
{
    public function __construct(
        public readonly string $id,
        public readonly string $organizationId,
        public readonly string $name,
        public readonly string $slug,
        public readonly ?string $domain,
        public readonly ?string $logo,
        public readonly ?string $description,
        public readonly string $type,
        public readonly array $settings,
        public readonly bool $isActive,
        public readonly string $createdAt,
        public readonly string $updatedAt,
        public readonly ?OrganizationDTO $organization = null,
        public readonly ?array $users = null,
        public readonly ?int $usersCount = null,
        public readonly ?int $productsCount = null,
        public readonly ?int $ordersCount = null,
    ) {}
    
    /**
     * Create DTO from Shop model
     */
    public static function fromModel($model): static
    {
        $shop = $model instanceof Shop ? $model : Shop::find($model);
        
        if (!$shop) {
            throw new \InvalidArgumentException('Invalid shop model');
        }
        
        return new static(
            id: $shop->id,
            organizationId: $shop->organization_id,
            name: $shop->name,
            slug: $shop->slug,
            domain: $shop->domain,
            logo: $shop->logo,
            description: $shop->description,
            type: $shop->type ?? 'standard',
            settings: $shop->settings ?? [],
            isActive: (bool) $shop->is_active,
            createdAt: $shop->created_at->toISOString(),
            updatedAt: $shop->updated_at->toISOString(),
            organization: $shop->relationLoaded('organization')
                ? OrganizationDTO::fromModel($shop->organization)
                : null,
            users: $shop->relationLoaded('users')
                ? UserDTO::collection($shop->users)
                : null,
            usersCount: $shop->users_count ?? null,
            productsCount: $shop->products_count ?? null,
            ordersCount: $shop->orders_count ?? null,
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
            'type' => $model->type ?? 'standard',
            'isActive' => (bool) $model->is_active,
            'usersCount' => $model->users_count ?? 0,
        ];
    }
}