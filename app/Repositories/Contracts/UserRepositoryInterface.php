<?php

namespace App\Repositories\Contracts;

use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;

interface UserRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Find user by email
     */
    public function findByEmail(string $email): ?User;

    /**
     * Get user with organizations
     */
    public function withOrganizations(string $id): ?User;

    /**
     * Get user with shops
     */
    public function withShops(string $id): ?User;

    /**
     * Get user with all relationships
     */
    public function withAllRelations(string $id): ?User;

    /**
     * Get active users
     */
    public function getActive(): Collection;

    /**
     * Get inactive users
     */
    public function getInactive(): Collection;

    /**
     * Search users by name or email
     */
    public function search(string $term): Collection;

    /**
     * Get paginated search results
     */
    public function searchPaginated(string $term, int $perPage = 15): LengthAwarePaginator;

    /**
     * Get users by organization
     */
    public function getByOrganization(string $organizationId): Collection;

    /**
     * Get users by shop
     */
    public function getByShop(string $shopId): Collection;

    /**
     * Get users by role in organization
     */
    public function getByOrganizationRole(string $organizationId, string $role): Collection;

    /**
     * Get users by role in shop
     */
    public function getByShopRole(string $shopId, string $role): Collection;

    /**
     * Check if email exists
     */
    public function emailExists(string $email, ?string $excludeId = null): bool;

    /**
     * Get super admins
     */
    public function getSuperAdmins(): Collection;

    /**
     * Check if user is super admin
     */
    public function isSuperAdmin(string $id): bool;

    /**
     * Verify user email
     */
    public function verifyEmail(string $id): bool;

    /**
     * Update last login timestamp
     */
    public function updateLastLogin(string $id): bool;

    /**
     * Get users created between dates
     */
    public function getCreatedBetween(\DateTimeInterface $startDate, \DateTimeInterface $endDate): Collection;

    /**
     * Get user activity log
     */
    public function getActivityLog(string $id, int $limit = 50): Collection;

    /**
     * Attach user to organization with role
     */
    public function attachToOrganization(string $userId, string $organizationId, string $role, array $permissions = []): bool;

    /**
     * Detach user from organization
     */
    public function detachFromOrganization(string $userId, string $organizationId): bool;

    /**
     * Update user role in organization
     */
    public function updateOrganizationRole(string $userId, string $organizationId, string $role, array $permissions = []): bool;

    /**
     * Attach user to shop with role
     */
    public function attachToShop(string $userId, string $shopId, string $role, array $permissions = []): bool;

    /**
     * Detach user from shop
     */
    public function detachFromShop(string $userId, string $shopId): bool;

    /**
     * Update user role in shop
     */
    public function updateShopRole(string $userId, string $shopId, string $role, array $permissions = []): bool;

    /**
     * Get user permissions for organization
     */
    public function getOrganizationPermissions(string $userId, string $organizationId): array;

    /**
     * Get user permissions for shop
     */
    public function getShopPermissions(string $userId, string $shopId): array;
}