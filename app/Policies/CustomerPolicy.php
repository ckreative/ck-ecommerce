<?php

namespace App\Policies;

use App\Models\Customer;
use App\Models\User;

class CustomerPolicy
{
    /**
     * Determine whether the user can view any customers.
     */
    public function viewAny(User $user): bool
    {
        // Super admins can view all customers
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the customers.view permission
        if ($user->hasPermission('customers.view')) {
            return true;
        }

        // Users can view customers from organizations/shops they have access to
        return $user->organizations()->exists() || $user->shops()->exists();
    }

    /**
     * Determine whether the user can view the customer.
     */
    public function view(User $user, Customer $customer): bool
    {
        // Super admins can view any customer
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the customers.view permission
        if ($user->hasPermission('customers.view')) {
            return true;
        }

        // Check if the customer has orders from organizations/shops the user has access to
        $userOrganizationIds = $user->organizations()->pluck('organizations.id')->toArray();
        $userShopIds = $user->shops()->pluck('shops.id')->toArray();

        return $customer->orders()
            ->where(function ($query) use ($userOrganizationIds, $userShopIds) {
                if (!empty($userOrganizationIds)) {
                    $query->whereIn('organization_id', $userOrganizationIds);
                }
                if (!empty($userShopIds)) {
                    $query->orWhereIn('shop_id', $userShopIds);
                }
            })
            ->exists();
    }

    /**
     * Determine whether the user can create customers.
     */
    public function create(User $user): bool
    {
        // Super admins can create customers
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the customers.create permission
        if ($user->hasPermission('customers.create')) {
            return true;
        }

        // Users with organization or shop admin/manager access can create customers
        return $user->organizations()
            ->whereIn('organization_users.role', ['admin', 'manager'])
            ->exists() ||
            $user->shops()
            ->whereIn('shop_users.role', ['admin', 'manager'])
            ->exists();
    }

    /**
     * Determine whether the user can update the customer.
     */
    public function update(User $user, Customer $customer): bool
    {
        // Super admins can update any customer
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the customers.update permission
        if ($user->hasPermission('customers.update')) {
            return true;
        }

        // Check if the customer has orders from organizations/shops the user can manage
        $userOrganizationIds = $user->organizations()
            ->whereIn('organization_users.role', ['admin', 'manager'])
            ->pluck('organizations.id')
            ->toArray();

        $userShopIds = $user->shops()
            ->whereIn('shop_users.role', ['admin', 'manager'])
            ->pluck('shops.id')
            ->toArray();

        return $customer->orders()
            ->where(function ($query) use ($userOrganizationIds, $userShopIds) {
                if (!empty($userOrganizationIds)) {
                    $query->whereIn('organization_id', $userOrganizationIds);
                }
                if (!empty($userShopIds)) {
                    $query->orWhereIn('shop_id', $userShopIds);
                }
            })
            ->exists();
    }

    /**
     * Determine whether the user can delete the customer.
     * Note: Customers cannot be deleted per business requirements, only deactivated.
     */
    public function delete(User $user, Customer $customer): bool
    {
        // Customers cannot be deleted per business requirements
        return false;
    }

    /**
     * Determine whether the user can restore the customer.
     */
    public function restore(User $user, Customer $customer): bool
    {
        return $this->update($user, $customer);
    }

    /**
     * Determine whether the user can permanently delete the customer.
     * Note: Customers cannot be permanently deleted per business requirements.
     */
    public function forceDelete(User $user, Customer $customer): bool
    {
        // Customers cannot be force deleted per business requirements
        return false;
    }

    /**
     * Determine whether the user can view customer analytics and reports.
     */
    public function viewAnalytics(User $user, Customer $customer): bool
    {
        return $this->view($user, $customer);
    }

    /**
     * Determine whether the user can view customer order history.
     */
    public function viewOrderHistory(User $user, Customer $customer): bool
    {
        return $this->view($user, $customer);
    }

    /**
     * Determine whether the user can export customer data.
     */
    public function export(User $user): bool
    {
        // Super admins can export all customer data
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the customers.export permission
        if ($user->hasPermission('customers.export')) {
            return true;
        }

        // Users with organization admin access can export
        return $user->organizations()
            ->where('organization_users.role', 'admin')
            ->exists();
    }

    /**
     * Determine whether the user can bulk manage customers.
     */
    public function bulkManage(User $user): bool
    {
        // Super admins can bulk manage customers
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the customers.bulk_manage permission
        if ($user->hasPermission('customers.bulk_manage')) {
            return true;
        }

        // Users with organization admin/manager access can bulk manage
        return $user->organizations()
            ->whereIn('organization_users.role', ['admin', 'manager'])
            ->exists();
    }

    /**
     * Determine whether the user can send marketing communications to customers.
     */
    public function sendMarketing(User $user): bool
    {
        // Super admins can send marketing
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the customers.marketing permission
        if ($user->hasPermission('customers.marketing')) {
            return true;
        }

        // Users with organization admin/marketing role can send marketing
        return $user->organizations()
            ->whereIn('organization_users.role', ['admin', 'marketing'])
            ->exists();
    }
}