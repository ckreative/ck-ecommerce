<?php

namespace App\Policies;

use App\Models\Shop;
use App\Models\User;

class ShopPolicy
{
    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, Shop $shop): bool
    {
        // Super admins can view any shop
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has access to this shop
        return $user->hasShopAccess($shop->id);
    }

    /**
     * Determine whether the user can create models.
     */
    public function create(User $user): bool
    {
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, Shop $shop): bool
    {
        // Super admins can update any shop
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has admin or manager access to this shop
        return $shop->users()
            ->where('users.id', $user->id)
            ->whereIn('role', ['admin', 'manager'])
            ->exists();
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Shop $shop): bool
    {
        // Only super admins can delete shops
        return $user->isSuperAdmin();
    }
}