<?php

namespace App\Policies;

use App\Models\Design;
use App\Models\User;

class DesignPolicy
{
    /**
     * Determine whether the user can view any designs.
     */
    public function viewAny(User $user): bool
    {
        // Super admins can view all designs
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users with design permissions can view designs
        return $user->hasPermission('designs.manage_all') ||
               $user->hasPermission('designs.manage_own') ||
               $user->organizations()->exists();
    }

    /**
     * Determine whether the user can view the design.
     */
    public function view(User $user, Design $design): bool
    {
        // Super admins can view any design
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users with manage_all permission can view any design
        if ($user->hasPermission('designs.manage_all')) {
            return true;
        }

        // Users can view their own designs
        if ($user->hasPermission('designs.manage_own') && $design->designer_id === $user->id) {
            return true;
        }

        // Users can view designs from their organizations
        $userOrganizationIds = $user->organizations()->pluck('organizations.id')->toArray();
        return in_array($design->organization_id, $userOrganizationIds);
    }

    /**
     * Determine whether the user can create designs.
     */
    public function create(User $user): bool
    {
        // Super admins can create designs
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the designs.upload permission
        if (!$user->hasPermission('designs.upload')) {
            return false;
        }

        // User must have organization access to upload designs
        return $user->organizations()->exists();
    }

    /**
     * Determine whether the user can update the design.
     */
    public function update(User $user, Design $design): bool
    {
        // Super admins can update any design
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users with manage_all permission can update any design
        if ($user->hasPermission('designs.manage_all')) {
            return true;
        }

        // Users can update their own designs if they have manage_own permission
        if ($user->hasPermission('designs.manage_own') && $design->designer_id === $user->id) {
            // Check if design is in an editable state
            return $design->isEditable();
        }

        return false;
    }

    /**
     * Determine whether the user can delete the design.
     */
    public function delete(User $user, Design $design): bool
    {
        // Super admins can delete any design
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users with manage_all permission can delete any design
        if ($user->hasPermission('designs.manage_all')) {
            return $design->canBeDeleted();
        }

        // Users can delete their own designs if they have manage_own permission
        if ($user->hasPermission('designs.manage_own') && $design->designer_id === $user->id) {
            return $design->canBeDeleted();
        }

        return false;
    }

    /**
     * Determine whether the user can restore the design.
     */
    public function restore(User $user, Design $design): bool
    {
        return $this->update($user, $design);
    }

    /**
     * Determine whether the user can permanently delete the design.
     */
    public function forceDelete(User $user, Design $design): bool
    {
        // Only super admins can permanently delete designs
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can associate the design with products.
     */
    public function associateWithProduct(User $user, Design $design): bool
    {
        // Super admins can associate any design
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users with manage_all permission can associate any approved design
        if ($user->hasPermission('designs.manage_all')) {
            return $design->status === 'approved';
        }

        // Users can associate their own approved designs
        if ($user->hasPermission('designs.manage_own') && $design->designer_id === $user->id) {
            return $design->status === 'approved';
        }

        return false;
    }

    /**
     * Determine whether the user can approve designs.
     */
    public function approve(User $user, Design $design): bool
    {
        // Super admins can approve any design
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users with manage_all permission can approve designs
        if ($user->hasPermission('designs.manage_all')) {
            return $design->status === 'pending_approval';
        }

        // Users cannot approve their own designs
        return false;
    }

    /**
     * Determine whether the user can reject designs.
     */
    public function reject(User $user, Design $design): bool
    {
        return $this->approve($user, $design);
    }

    /**
     * Determine whether the user can view design earnings.
     */
    public function viewEarnings(User $user, Design $design): bool
    {
        // Super admins can view all earnings
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users with manage_all permission can view all earnings
        if ($user->hasPermission('designs.manage_all')) {
            return true;
        }

        // Users can view their own design earnings
        if ($user->hasPermission('designs.manage_own') && $design->designer_id === $user->id) {
            return true;
        }

        return false;
    }

    /**
     * Determine whether the user can export design data.
     */
    public function export(User $user): bool
    {
        // Super admins can export all design data
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the designs.export permission
        if ($user->hasPermission('designs.export')) {
            return true;
        }

        // Users with organization admin access can export
        return $user->organizations()
            ->where('organization_users.role', 'admin')
            ->exists();
    }

    /**
     * Determine whether the user can bulk manage designs.
     */
    public function bulkManage(User $user): bool
    {
        // Super admins can bulk manage designs
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if user has the designs.bulk_manage permission
        if ($user->hasPermission('designs.bulk_manage')) {
            return true;
        }

        // Users with manage_all permission can bulk manage
        return $user->hasPermission('designs.manage_all');
    }

    /**
     * Determine whether the user can view design analytics.
     */
    public function viewAnalytics(User $user): bool
    {
        // Super admins can view all analytics
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users with manage_all permission can view analytics
        if ($user->hasPermission('designs.manage_all')) {
            return true;
        }

        // Users with organization access can view analytics for their designs
        return $user->organizations()->exists();
    }

    /**
     * Determine whether the user can submit design for approval.
     */
    public function submitForApproval(User $user, Design $design): bool
    {
        // Super admins can submit any design for approval
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users can submit their own designs for approval
        if ($user->hasPermission('designs.upload') && $design->designer_id === $user->id) {
            return $design->status === 'draft';
        }

        return false;
    }

    /**
     * Determine whether the user can archive designs.
     */
    public function archive(User $user, Design $design): bool
    {
        // Super admins can archive any design
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Users with manage_all permission can archive designs
        if ($user->hasPermission('designs.manage_all')) {
            return true;
        }

        // Users can archive their own designs (if not in use)
        if ($user->hasPermission('designs.manage_own') && $design->designer_id === $user->id) {
            return $design->usage_count === 0;
        }

        return false;
    }
}