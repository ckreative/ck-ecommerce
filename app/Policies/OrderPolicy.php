<?php

namespace App\Policies;

use App\Models\Order;
use App\Models\User;

class OrderPolicy
{
    /**
     * Determine whether the user can view any orders.
     */
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('orders.view');
    }

    /**
     * Determine whether the user can view the order.
     */
    public function view(User $user, Order $order): bool
    {
        if (!$user->hasPermission('orders.view')) {
            return false;
        }

        // Super admin can view all orders
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Organization admin can view orders from their organization
        if ($user->hasRole('admin') && $user->organizations()->where('id', $order->organization_id)->exists()) {
            return true;
        }

        // Shop admin can view orders from their shops
        if ($user->hasRole('shop_admin')) {
            return $user->shops()
                ->where('organization_id', $order->organization_id)
                ->where('id', $order->shop_id)
                ->exists();
        }

        return false;
    }

    /**
     * Determine whether the user can create orders.
     * Note: Orders are typically created through checkout process, not directly by users.
     */
    public function create(User $user): bool
    {
        return false; // Orders come from checkout, not manual creation
    }

    /**
     * Determine whether the user can update the order.
     */
    public function update(User $user, Order $order): bool
    {
        if (!$user->hasPermission('orders.review')) {
            return false;
        }

        // Super admin can update all orders
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Organization admin can update orders from their organization
        if ($user->hasRole('admin') && $user->organizations()->where('id', $order->organization_id)->exists()) {
            return true;
        }

        // Shop admin can update orders from their shops
        if ($user->hasRole('shop_admin')) {
            return $user->shops()
                ->where('organization_id', $order->organization_id)
                ->where('id', $order->shop_id)
                ->exists();
        }

        return false;
    }

    /**
     * Determine whether the user can delete the order.
     * Note: Orders should not be deleted, only cancelled or refunded.
     */
    public function delete(User $user, Order $order): bool
    {
        return false; // Orders should not be deleted
    }

    /**
     * Determine whether the user can restore the order.
     */
    public function restore(User $user, Order $order): bool
    {
        return false; // Orders cannot be restored once cancelled
    }

    /**
     * Determine whether the user can permanently delete the order.
     */
    public function forceDelete(User $user, Order $order): bool
    {
        return false; // Orders should never be permanently deleted
    }
}