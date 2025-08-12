<?php

namespace App\Policies;

use App\Models\Product;
use App\Models\User;

class ProductPolicy
{
    /**
     * Determine whether the user can view any models.
     */
    public function viewAny(User $user): bool
    {
        // Super admins can view all products
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users can view products from organizations/shops they have access to
        return $user->organizations()->exists() || $user->shops()->exists();
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, Product $product): bool
    {
        // Super admins can view any product
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has access to the organization
        if ($user->hasOrganizationAccess($product->organization_id)) {
            return true;
        }

        // Check if user has access to the shop
        return $user->hasShopAccess($product->shop_id);
    }

    /**
     * Determine whether the user can create models.
     */
    public function create(User $user): bool
    {
        // Super admins can create products
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users with organization or shop access can create products
        return $user->organizations()->exists() || $user->shops()->exists();
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, Product $product): bool
    {
        // Super admins can update any product
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has admin/manager access to the organization
        if ($user->organizations()
            ->where('organizations.id', $product->organization_id)
            ->whereIn('organization_users.role', ['admin', 'manager'])
            ->exists()) {
            return true;
        }

        // Check if user has admin/manager access to the shop
        return $product->shop->users()
            ->where('users.id', $user->id)
            ->whereIn('role', ['admin', 'manager'])
            ->exists();
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Product $product): bool
    {
        // Super admins can delete any product
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has admin access to the organization
        if ($user->organizations()
            ->where('organizations.id', $product->organization_id)
            ->where('organization_users.role', 'admin')
            ->exists()) {
            return true;
        }

        // Check if user has admin access to the shop
        return $product->shop->users()
            ->where('users.id', $user->id)
            ->where('role', 'admin')
            ->exists();
    }

    /**
     * Determine whether the user can restore the model.
     */
    public function restore(User $user, Product $product): bool
    {
        return $this->update($user, $product);
    }

    /**
     * Determine whether the user can permanently delete the model.
     */
    public function forceDelete(User $user, Product $product): bool
    {
        // Only super admins can force delete products
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can archive the model.
     */
    public function archive(User $user, Product $product): bool
    {
        return $this->update($user, $product);
    }

    /**
     * Determine whether the user can unarchive the model.
     */
    public function unarchive(User $user, Product $product): bool
    {
        return $this->update($user, $product);
    }

    /**
     * Determine whether the user can manage stock for the product.
     */
    public function manageStock(User $user, Product $product): bool
    {
        return $this->update($user, $product);
    }

    /**
     * Determine whether the user can view product analytics.
     */
    public function viewAnalytics(User $user, Product $product): bool
    {
        return $this->view($user, $product);
    }

    /**
     * Determine whether the user can bulk manage products.
     */
    public function bulkManage(User $user): bool
    {
        // Super admins can bulk manage any products
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users with organization admin/manager access can bulk manage
        return $user->organizations()
            ->whereIn('organization_users.role', ['admin', 'manager'])
            ->exists();
    }
}