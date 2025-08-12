<?php

namespace App\Repositories\Eloquent;

use App\Models\Organization;
use App\Repositories\Contracts\OrganizationRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class OrganizationRepository extends BaseRepository implements OrganizationRepositoryInterface
{
    public function __construct(Organization $model)
    {
        parent::__construct($model);
    }

    /**
     * Find organization by slug
     */
    public function findBySlug(string $slug): ?Organization
    {
        return $this->model->where('slug', $slug)->first();
    }

    /**
     * Find organization by domain
     */
    public function findByDomain(string $domain): ?Organization
    {
        return $this->model->where('domain', $domain)->first();
    }

    /**
     * Get organization with shops
     */
    public function withShops(string $id): ?Organization
    {
        return $this->model
            ->with(['shops' => function ($query) {
                $query->withCount('users')
                    ->orderBy('created_at', 'desc');
            }])
            ->find($id);
    }

    /**
     * Get organization with users
     */
    public function withUsers(string $id): ?Organization
    {
        return $this->model
            ->with(['users' => function ($query) {
                $query->withPivot('role', 'permissions')
                    ->orderBy('organization_users.created_at', 'desc');
            }])
            ->find($id);
    }

    /**
     * Get organization with all relationships
     */
    public function withAllRelations(string $id): ?Organization
    {
        return $this->model
            ->with([
                'shops' => function ($query) {
                    $query->withCount('users');
                },
                'users' => function ($query) {
                    $query->withPivot('role', 'permissions');
                }
            ])
            ->find($id);
    }

    /**
     * Get active organizations
     */
    public function getActive(): Collection
    {
        return $this->model
            ->where('is_active', true)
            ->orderBy('name')
            ->get();
    }

    /**
     * Get inactive organizations
     */
    public function getInactive(): Collection
    {
        return $this->model
            ->where('is_active', false)
            ->orderBy('name')
            ->get();
    }

    /**
     * Search organizations by name or slug
     */
    public function search(string $term): Collection
    {
        return $this->model
            ->where(function ($query) use ($term) {
                $query->where('name', 'like', "%{$term}%")
                    ->orWhere('slug', 'like', "%{$term}%")
                    ->orWhere('domain', 'like', "%{$term}%");
            })
            ->orderBy('name')
            ->get();
    }

    /**
     * Get paginated search results
     */
    public function searchPaginated(string $term, int $perPage = 15): LengthAwarePaginator
    {
        return $this->model
            ->where(function ($query) use ($term) {
                $query->where('name', 'like', "%{$term}%")
                    ->orWhere('slug', 'like', "%{$term}%")
                    ->orWhere('domain', 'like', "%{$term}%");
            })
            ->orderBy('name')
            ->paginate($perPage);
    }

    /**
     * Get organization statistics
     */
    public function getStats(string $id): array
    {
        $organization = $this->model->find($id);
        
        if (!$organization) {
            return [];
        }

        return Cache::remember(
            "organization.stats.{$id}",
            now()->addMinutes(5),
            function () use ($organization) {
                return [
                    'total_shops' => $organization->shops()->count(),
                    'active_shops' => $organization->shops()->where('is_active', true)->count(),
                    'mini_shops' => $organization->shops()->where('type', 'mini-shop')->count(),
                    'standard_shops' => $organization->shops()->where('type', 'shop')->count(),
                    'total_users' => $organization->users()->count(),
                    'admin_users' => $organization->users()->wherePivot('role', 'admin')->count(),
                    'created_this_month' => $organization->shops()
                        ->whereMonth('created_at', now()->month)
                        ->whereYear('created_at', now()->year)
                        ->count(),
                    'created_this_week' => $organization->shops()
                        ->whereBetween('created_at', [now()->startOfWeek(), now()->endOfWeek()])
                        ->count(),
                ];
            }
        );
    }

    /**
     * Get organizations with shop count
     */
    public function withShopCount(): Collection
    {
        return $this->model
            ->withCount('shops')
            ->orderBy('shops_count', 'desc')
            ->get();
    }

    /**
     * Get organizations with user count
     */
    public function withUserCount(): Collection
    {
        return $this->model
            ->withCount('users')
            ->orderBy('users_count', 'desc')
            ->get();
    }

    /**
     * Get organizations created between dates
     */
    public function getCreatedBetween(\DateTimeInterface $startDate, \DateTimeInterface $endDate): Collection
    {
        return $this->model
            ->whereBetween('created_at', [$startDate, $endDate])
            ->orderBy('created_at', 'desc')
            ->get();
    }

    /**
     * Check if slug exists
     */
    public function slugExists(string $slug, ?string $excludeId = null): bool
    {
        $query = $this->model->where('slug', $slug);
        
        if ($excludeId) {
            $query->where('id', '!=', $excludeId);
        }
        
        return $query->exists();
    }

    /**
     * Check if domain exists
     */
    public function domainExists(string $domain, ?string $excludeId = null): bool
    {
        $query = $this->model->where('domain', $domain);
        
        if ($excludeId) {
            $query->where('id', '!=', $excludeId);
        }
        
        return $query->exists();
    }

    /**
     * Get organizations by user
     */
    public function getByUser(string $userId): Collection
    {
        return $this->model
            ->whereHas('users', function ($query) use ($userId) {
                $query->where('users.id', $userId);
            })
            ->with(['users' => function ($query) use ($userId) {
                $query->where('users.id', $userId)
                    ->withPivot('role', 'permissions');
            }])
            ->orderBy('name')
            ->get();
    }

    /**
     * Get organizations where user has role
     */
    public function getByUserRole(string $userId, string $role): Collection
    {
        return $this->model
            ->whereHas('users', function ($query) use ($userId, $role) {
                $query->where('users.id', $userId)
                    ->wherePivot('role', $role);
            })
            ->orderBy('name')
            ->get();
    }

    /**
     * Activate organization
     */
    public function activate(string $id): bool
    {
        return $this->update($id, ['is_active' => true]);
    }

    /**
     * Deactivate organization
     */
    public function deactivate(string $id): bool
    {
        return $this->update($id, ['is_active' => false]);
    }

    /**
     * Update organization settings
     */
    public function updateSettings(string $id, array $settings): bool
    {
        $organization = $this->model->find($id);
        
        if (!$organization) {
            return false;
        }

        $currentSettings = $organization->settings ?? [];
        $mergedSettings = array_merge($currentSettings, $settings);
        
        return $organization->update(['settings' => $mergedSettings]);
    }

    /**
     * Get organization activity log
     */
    public function getActivityLog(string $id, int $limit = 50): Collection
    {
        // This assumes you're using spatie/laravel-activitylog
        // Adjust according to your activity logging implementation
        return DB::table('activity_log')
            ->where('subject_type', Organization::class)
            ->where('subject_id', $id)
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }
}