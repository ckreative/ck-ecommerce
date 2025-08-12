<?php

namespace App\Policies;

use App\Models\Category;
use App\Models\User;

class CategoryPolicy
{
    /**
     * Determine whether the user can view any categories.
     */
    public function viewAny(User $user): bool
    {
        // Super admins can view all categories
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users with organization access can view categories
        return $user->organizations()->exists();
    }

    /**
     * Determine whether the user can view the category.
     */
    public function view(User $user, Category $category): bool
    {
        // Super admins can view any category
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has access to organizations/shops that use this category
        $userOrganizationIds = $user->organizations()->pluck('organizations.id')->toArray();

        return $category->products()
            ->whereHas('shop', function ($query) use ($userOrganizationIds) {
                $query->whereIn('organization_id', $userOrganizationIds);
            })
            ->exists();
    }

    /**
     * Determine whether the user can create categories.
     * Note: Categories are import-only, so regular users cannot create them.
     */
    public function create(User $user): bool
    {
        // Only super admins can create categories (for import purposes)
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can update the category.
     * Note: Categories are import-only, so regular users cannot update them.
     */
    public function update(User $user, Category $category): bool
    {
        // Only super admins can update categories
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can delete the category.
     * Note: Categories are import-only, so regular users cannot delete them.
     */
    public function delete(User $user, Category $category): bool
    {
        // Only super admins can delete categories
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can restore the category.
     */
    public function restore(User $user, Category $category): bool
    {
        return $this->delete($user, $category);
    }

    /**
     * Determine whether the user can permanently delete the category.
     */
    public function forceDelete(User $user, Category $category): bool
    {
        return $this->delete($user, $category);
    }

    /**
     * Determine whether the user can assign products to categories.
     */
    public function assignToProduct(User $user, Category $category): bool
    {
        // Super admins can assign any category to any product
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the categories.assign permission
        if (!$user->hasPermission('categories.assign')) {
            return false;
        }

        // Users can only assign categories within their organization's context
        $userOrganizationIds = $user->organizations()->pluck('organizations.id')->toArray();

        // Check if this category is already used in products within user's organizations
        // Or if it's a global/system category that can be used
        return empty($userOrganizationIds) || 
               $category->products()
                   ->whereHas('shop', function ($query) use ($userOrganizationIds) {
                       $query->whereIn('organization_id', $userOrganizationIds);
                   })
                   ->exists() ||
               $category->import_source !== null; // Allow system imported categories
    }

    /**
     * Determine whether the user can manage category hierarchies.
     */
    public function manageHierarchy(User $user): bool
    {
        // Super admins can manage hierarchies
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the categories.manage_hierarchy permission
        return $user->hasPermission('categories.manage_hierarchy');
    }

    /**
     * Determine whether the user can import categories.
     */
    public function import(User $user): bool
    {
        // Super admins can import categories
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the categories.import permission
        if (!$user->hasPermission('categories.import')) {
            return false;
        }

        // Users with organization admin access can import
        return $user->organizations()
            ->whereIn('organization_users.role', ['admin', 'manager'])
            ->exists();
    }

    /**
     * Determine whether the user can export category data.
     */
    public function export(User $user): bool
    {
        // Super admins can export all category data
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the categories.export permission
        if ($user->hasPermission('categories.export')) {
            return true;
        }

        // Users with organization admin access can export
        return $user->organizations()
            ->where('organization_users.role', 'admin')
            ->exists();
    }

    /**
     * Determine whether the user can bulk manage categories.
     */
    public function bulkManage(User $user): bool
    {
        // Super admins can bulk manage categories
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the categories.bulk_manage permission
        if ($user->hasPermission('categories.bulk_manage')) {
            return true;
        }

        // Users with organization admin/manager access can bulk manage
        return $user->organizations()
            ->whereIn('organization_users.role', ['admin', 'manager'])
            ->exists();
    }

    /**
     * Determine whether the user can view category analytics.
     */
    public function viewAnalytics(User $user): bool
    {
        // Super admins can view all analytics
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the categories.view_analytics permission
        if ($user->hasPermission('categories.view_analytics')) {
            return true;
        }

        // Users with organization access can view analytics for their categories
        return $user->organizations()->exists();
    }
}