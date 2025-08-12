<?php

namespace App\Repositories\Eloquent;

use App\Models\Shop;
use App\Repositories\Contracts\ShopRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class ShopRepository extends BaseRepository implements ShopRepositoryInterface
{
    public function __construct(Shop $model)
    {
        parent::__construct($model);
    }

    /**
     * Find shop by slug
     */
    public function findBySlug(string $slug): ?Shop
    {
        return $this->model->where('slug', $slug)->first();
    }

    /**
     * Find shop by organization and slug
     */
    public function findByOrganizationAndSlug(string $organizationId, string $slug): ?Shop
    {
        return $this->model
            ->where('organization_id', $organizationId)
            ->where('slug', $slug)
            ->first();
    }

    /**
     * Get shops for organization
     */
    public function getByOrganization(string $organizationId): Collection
    {
        return $this->model
            ->where('organization_id', $organizationId)
            ->orderBy('created_at', 'desc')
            ->get();
    }

    /**
     * Get active shops for organization
     */
    public function getActiveByOrganization(string $organizationId): Collection
    {
        return $this->model
            ->where('organization_id', $organizationId)
            ->where('is_active', true)
            ->orderBy('name')
            ->get();
    }

    /**
     * Get shops by type
     */
    public function getByType(string $type): Collection
    {
        return $this->model
            ->where('type', $type)
            ->orderBy('name')
            ->get();
    }

    /**
     * Get shop with users
     */
    public function withUsers(string $id): ?Shop
    {
        return $this->model
            ->with(['users' => function ($query) {
                $query->withPivot('role', 'permissions')
                    ->orderBy('shop_users.created_at', 'desc');
            }])
            ->find($id);
    }

    /**
     * Get shop with products
     */
    public function withProducts(string $id): ?Shop
    {
        return $this->model
            ->with(['products' => function ($query) {
                $query->where('is_active', true)
                    ->orderBy('created_at', 'desc');
            }])
            ->find($id);
    }

    /**
     * Get shop with all relationships
     */
    public function withAllRelations(string $id): ?Shop
    {
        return $this->model
            ->with([
                'organization',
                'users' => function ($query) {
                    $query->withPivot('role', 'permissions');
                },
                'products' => function ($query) {
                    $query->where('is_active', true);
                }
            ])
            ->find($id);
    }

    /**
     * Search shops by name or slug
     */
    public function search(string $term, ?string $organizationId = null): Collection
    {
        $query = $this->model
            ->where(function ($q) use ($term) {
                $q->where('name', 'like', "%{$term}%")
                    ->orWhere('slug', 'like', "%{$term}%")
                    ->orWhere('description', 'like', "%{$term}%");
            });

        if ($organizationId) {
            $query->where('organization_id', $organizationId);
        }

        return $query->orderBy('name')->get();
    }

    /**
     * Get paginated search results
     */
    public function searchPaginated(string $term, ?string $organizationId = null, int $perPage = 15): LengthAwarePaginator
    {
        $query = $this->model
            ->where(function ($q) use ($term) {
                $q->where('name', 'like', "%{$term}%")
                    ->orWhere('slug', 'like', "%{$term}%")
                    ->orWhere('description', 'like', "%{$term}%");
            });

        if ($organizationId) {
            $query->where('organization_id', $organizationId);
        }

        return $query->orderBy('name')->paginate($perPage);
    }

    /**
     * Get shop statistics
     */
    public function getStats(string $id): array
    {
        $shop = $this->model->find($id);
        
        if (!$shop) {
            return [];
        }

        return Cache::remember(
            "shop.stats.{$id}",
            now()->addMinutes(5),
            function () use ($shop) {
                // These counts assume related models exist
                // Adjust according to your actual models
                return [
                    'total_users' => $shop->users()->count(),
                    'admin_users' => $shop->users()->wherePivot('role', 'admin')->count(),
                    'total_products' => DB::table('products')
                        ->where('shop_id', $shop->id)
                        ->count(),
                    'active_products' => DB::table('products')
                        ->where('shop_id', $shop->id)
                        ->where('is_active', true)
                        ->count(),
                    'total_orders' => DB::table('orders')
                        ->where('shop_id', $shop->id)
                        ->count(),
                    'pending_orders' => DB::table('orders')
                        ->where('shop_id', $shop->id)
                        ->where('status', 'pending')
                        ->count(),
                    'revenue_this_month' => DB::table('orders')
                        ->where('shop_id', $shop->id)
                        ->where('status', 'completed')
                        ->whereMonth('created_at', now()->month)
                        ->whereYear('created_at', now()->year)
                        ->sum('total_amount'),
                ];
            }
        );
    }

    /**
     * Get shops with user count
     */
    public function withUserCount(): Collection
    {
        return $this->model
            ->withCount('users')
            ->orderBy('users_count', 'desc')
            ->get();
    }

    /**
     * Get shops with product count
     */
    public function withProductCount(): Collection
    {
        return $this->model
            ->withCount('products')
            ->orderBy('products_count', 'desc')
            ->get();
    }

    /**
     * Check if slug exists in organization
     */
    public function slugExistsInOrganization(string $slug, string $organizationId, ?string $excludeId = null): bool
    {
        $query = $this->model
            ->where('slug', $slug)
            ->where('organization_id', $organizationId);
        
        if ($excludeId) {
            $query->where('id', '!=', $excludeId);
        }
        
        return $query->exists();
    }

    /**
     * Get shops by user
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
     * Get shops where user has role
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
     * Activate shop
     */
    public function activate(string $id): bool
    {
        return $this->update($id, ['is_active' => true]);
    }

    /**
     * Deactivate shop
     */
    public function deactivate(string $id): bool
    {
        return $this->update($id, ['is_active' => false]);
    }

    /**
     * Update shop settings
     */
    public function updateSettings(string $id, array $settings): bool
    {
        $shop = $this->model->find($id);
        
        if (!$shop) {
            return false;
        }

        $currentSettings = $shop->settings ?? [];
        $mergedSettings = array_merge($currentSettings, $settings);
        
        return $shop->update(['settings' => $mergedSettings]);
    }

    /**
     * Get shop activity log
     */
    public function getActivityLog(string $id, int $limit = 50): Collection
    {
        return DB::table('activity_log')
            ->where('subject_type', Shop::class)
            ->where('subject_id', $id)
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    /**
     * Get shops created between dates for organization
     */
    public function getCreatedBetweenForOrganization(
        string $organizationId, 
        \DateTimeInterface $startDate, 
        \DateTimeInterface $endDate
    ): Collection {
        return $this->model
            ->where('organization_id', $organizationId)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->orderBy('created_at', 'desc')
            ->get();
    }

    /**
     * Get shops revenue stats for period
     */
    public function getRevenueStats(string $id, \DateTimeInterface $startDate, \DateTimeInterface $endDate): array
    {
        $shop = $this->model->find($id);
        
        if (!$shop) {
            return [];
        }

        // This assumes you have an orders table
        // Adjust according to your actual schema
        $stats = DB::table('orders')
            ->where('shop_id', $id)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->selectRaw('
                COUNT(*) as total_orders,
                SUM(CASE WHEN status = "completed" THEN 1 ELSE 0 END) as completed_orders,
                SUM(CASE WHEN status = "completed" THEN total_amount ELSE 0 END) as total_revenue,
                AVG(CASE WHEN status = "completed" THEN total_amount ELSE NULL END) as average_order_value,
                MAX(total_amount) as highest_order_value,
                MIN(CASE WHEN total_amount > 0 THEN total_amount ELSE NULL END) as lowest_order_value
            ')
            ->first();

        return [
            'total_orders' => $stats->total_orders ?? 0,
            'completed_orders' => $stats->completed_orders ?? 0,
            'total_revenue' => round($stats->total_revenue ?? 0, 2),
            'average_order_value' => round($stats->average_order_value ?? 0, 2),
            'highest_order_value' => round($stats->highest_order_value ?? 0, 2),
            'lowest_order_value' => round($stats->lowest_order_value ?? 0, 2),
        ];
    }

    /**
     * Clone shop settings to another shop
     */
    public function cloneSettings(string $sourceId, string $targetId): bool
    {
        $sourceShop = $this->model->find($sourceId);
        $targetShop = $this->model->find($targetId);
        
        if (!$sourceShop || !$targetShop) {
            return false;
        }

        return $targetShop->update([
            'settings' => $sourceShop->settings,
            'currency' => $sourceShop->currency,
            'timezone' => $sourceShop->timezone,
        ]);
    }
}