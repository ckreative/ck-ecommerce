<?php

namespace App\Repositories\Contracts;

use App\Models\Shop;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;

interface ShopRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Find shop by slug
     */
    public function findBySlug(string $slug): ?Shop;

    /**
     * Find shop by organization and slug
     */
    public function findByOrganizationAndSlug(string $organizationId, string $slug): ?Shop;

    /**
     * Get shops for organization
     */
    public function getByOrganization(string $organizationId): Collection;

    /**
     * Get active shops for organization
     */
    public function getActiveByOrganization(string $organizationId): Collection;

    /**
     * Get shops by type
     */
    public function getByType(string $type): Collection;

    /**
     * Get shop with users
     */
    public function withUsers(string $id): ?Shop;

    /**
     * Get shop with products
     */
    public function withProducts(string $id): ?Shop;

    /**
     * Get shop with all relationships
     */
    public function withAllRelations(string $id): ?Shop;

    /**
     * Search shops by name or slug
     */
    public function search(string $term, ?string $organizationId = null): Collection;

    /**
     * Get paginated search results
     */
    public function searchPaginated(string $term, ?string $organizationId = null, int $perPage = 15): LengthAwarePaginator;

    /**
     * Get shop statistics
     */
    public function getStats(string $id): array;

    /**
     * Get shops with user count
     */
    public function withUserCount(): Collection;

    /**
     * Get shops with product count
     */
    public function withProductCount(): Collection;

    /**
     * Check if slug exists in organization
     */
    public function slugExistsInOrganization(string $slug, string $organizationId, ?string $excludeId = null): bool;

    /**
     * Get shops by user
     */
    public function getByUser(string $userId): Collection;

    /**
     * Get shops where user has role
     */
    public function getByUserRole(string $userId, string $role): Collection;

    /**
     * Activate shop
     */
    public function activate(string $id): bool;

    /**
     * Deactivate shop
     */
    public function deactivate(string $id): bool;

    /**
     * Update shop settings
     */
    public function updateSettings(string $id, array $settings): bool;

    /**
     * Get shop activity log
     */
    public function getActivityLog(string $id, int $limit = 50): Collection;

    /**
     * Get shops created between dates for organization
     */
    public function getCreatedBetweenForOrganization(
        string $organizationId, 
        \DateTimeInterface $startDate, 
        \DateTimeInterface $endDate
    ): Collection;

    /**
     * Get shops revenue stats for period
     */
    public function getRevenueStats(string $id, \DateTimeInterface $startDate, \DateTimeInterface $endDate): array;

    /**
     * Clone shop settings to another shop
     */
    public function cloneSettings(string $sourceId, string $targetId): bool;
}