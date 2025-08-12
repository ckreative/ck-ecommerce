<?php

namespace App\Repositories\Contracts;

use App\Models\Organization;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;

interface OrganizationRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * Find organization by slug
     */
    public function findBySlug(string $slug): ?Organization;

    /**
     * Find organization by domain
     */
    public function findByDomain(string $domain): ?Organization;

    /**
     * Get organization with shops
     */
    public function withShops(string $id): ?Organization;

    /**
     * Get organization with users
     */
    public function withUsers(string $id): ?Organization;

    /**
     * Get organization with all relationships
     */
    public function withAllRelations(string $id): ?Organization;

    /**
     * Get active organizations
     */
    public function getActive(): Collection;

    /**
     * Get inactive organizations
     */
    public function getInactive(): Collection;

    /**
     * Search organizations by name or slug
     */
    public function search(string $term): Collection;

    /**
     * Get paginated search results
     */
    public function searchPaginated(string $term, int $perPage = 15): LengthAwarePaginator;

    /**
     * Get organization statistics
     */
    public function getStats(string $id): array;

    /**
     * Get organizations with shop count
     */
    public function withShopCount(): Collection;

    /**
     * Get organizations with user count
     */
    public function withUserCount(): Collection;

    /**
     * Get organizations created between dates
     */
    public function getCreatedBetween(\DateTimeInterface $startDate, \DateTimeInterface $endDate): Collection;

    /**
     * Check if slug exists
     */
    public function slugExists(string $slug, ?string $excludeId = null): bool;

    /**
     * Check if domain exists
     */
    public function domainExists(string $domain, ?string $excludeId = null): bool;

    /**
     * Get organizations by user
     */
    public function getByUser(string $userId): Collection;

    /**
     * Get organizations where user has role
     */
    public function getByUserRole(string $userId, string $role): Collection;

    /**
     * Activate organization
     */
    public function activate(string $id): bool;

    /**
     * Deactivate organization
     */
    public function deactivate(string $id): bool;

    /**
     * Update organization settings
     */
    public function updateSettings(string $id, array $settings): bool;

    /**
     * Get organization activity log
     */
    public function getActivityLog(string $id, int $limit = 50): Collection;
}