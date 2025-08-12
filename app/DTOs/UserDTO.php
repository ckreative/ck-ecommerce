<?php

namespace App\DTOs;

use App\Models\User;

class UserDTO extends BaseDTO
{
    public function __construct(
        public readonly string $id,
        public readonly string $name,
        public readonly string $email,
        public readonly ?string $emailVerifiedAt,
        public readonly ?string $avatar,
        public readonly ?string $role,
        public readonly bool $isSuperAdmin,
        public readonly string $createdAt,
        public readonly string $updatedAt,
        public readonly ?array $organizations = null,
        public readonly ?array $shops = null,
    ) {}
    
    /**
     * Create DTO from User model
     */
    public static function fromModel($model): static
    {
        $user = $model instanceof User ? $model : User::find($model);
        
        if (!$user) {
            throw new \InvalidArgumentException('Invalid user model');
        }
        
        return new static(
            id: $user->id,
            name: $user->name,
            email: $user->email,
            emailVerifiedAt: $user->email_verified_at?->toISOString(),
            avatar: $user->avatar,
            role: $user->role ?? 'user',
            isSuperAdmin: (bool) $user->is_super_admin,
            createdAt: $user->created_at->toISOString(),
            updatedAt: $user->updated_at->toISOString(),
            organizations: $user->relationLoaded('organizations')
                ? OrganizationDTO::collection($user->organizations)
                : null,
            shops: $user->relationLoaded('shops')
                ? ShopDTO::collection($user->shops)
                : null,
        );
    }
    
    /**
     * Create a minimal DTO for lists and authentication
     */
    public static function minimal($model): array
    {
        return [
            'id' => $model->id,
            'name' => $model->name,
            'email' => $model->email,
            'avatar' => $model->avatar,
            'role' => $model->role ?? 'user',
            'isSuperAdmin' => (bool) $model->is_super_admin,
        ];
    }
    
    /**
     * Create auth user DTO
     */
    public static function auth($model): array
    {
        return [
            'id' => $model->id,
            'name' => $model->name,
            'email' => $model->email,
            'avatar' => $model->avatar,
            'role' => $model->role ?? 'user',
            'isSuperAdmin' => (bool) $model->is_super_admin,
            'emailVerified' => $model->hasVerifiedEmail(),
            'permissions' => [], // Add permissions if needed
        ];
    }
}