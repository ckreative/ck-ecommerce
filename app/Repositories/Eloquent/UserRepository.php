<?php

namespace App\Repositories\Eloquent;

use App\Models\User;
use App\Repositories\Contracts\UserRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserRepository extends BaseRepository implements UserRepositoryInterface
{
    public function __construct(User $model)
    {
        parent::__construct($model);
    }

    /**
     * Find user by email
     */
    public function findByEmail(string $email): ?User
    {
        return $this->model->where('email', $email)->first();
    }

    /**
     * Get user with organizations
     */
    public function withOrganizations(string $id): ?User
    {
        return $this->model
            ->with(['organizations' => function ($query) {
                $query->withPivot('role', 'permissions')
                    ->orderBy('organization_users.created_at', 'desc');
            }])
            ->find($id);
    }

    /**
     * Get user with shops
     */
    public function withShops(string $id): ?User
    {
        return $this->model
            ->with(['shops' => function ($query) {
                $query->withPivot('role', 'permissions')
                    ->orderBy('shop_users.created_at', 'desc');
            }])
            ->find($id);
    }

    /**
     * Get user with all relationships
     */
    public function withAllRelations(string $id): ?User
    {
        return $this->model
            ->with([
                'organizations' => function ($query) {
                    $query->withPivot('role', 'permissions');
                },
                'shops' => function ($query) {
                    $query->withPivot('role', 'permissions');
                }
            ])
            ->find($id);
    }

    /**
     * Get active users
     */
    public function getActive(): Collection
    {
        return $this->model
            ->whereNotNull('email_verified_at')
            ->orderBy('name')
            ->get();
    }

    /**
     * Get inactive users
     */
    public function getInactive(): Collection
    {
        return $this->model
            ->whereNull('email_verified_at')
            ->orderBy('name')
            ->get();
    }

    /**
     * Search users by name or email
     */
    public function search(string $term): Collection
    {
        return $this->model
            ->where(function ($query) use ($term) {
                $query->where('name', 'like', "%{$term}%")
                    ->orWhere('email', 'like', "%{$term}%");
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
                    ->orWhere('email', 'like', "%{$term}%");
            })
            ->orderBy('name')
            ->paginate($perPage);
    }

    /**
     * Get users by organization
     */
    public function getByOrganization(string $organizationId): Collection
    {
        return $this->model
            ->whereHas('organizations', function ($query) use ($organizationId) {
                $query->where('organizations.id', $organizationId);
            })
            ->with(['organizations' => function ($query) use ($organizationId) {
                $query->where('organizations.id', $organizationId)
                    ->withPivot('role', 'permissions');
            }])
            ->orderBy('name')
            ->get();
    }

    /**
     * Get users by shop
     */
    public function getByShop(string $shopId): Collection
    {
        return $this->model
            ->whereHas('shops', function ($query) use ($shopId) {
                $query->where('shops.id', $shopId);
            })
            ->with(['shops' => function ($query) use ($shopId) {
                $query->where('shops.id', $shopId)
                    ->withPivot('role', 'permissions');
            }])
            ->orderBy('name')
            ->get();
    }

    /**
     * Get users by role in organization
     */
    public function getByOrganizationRole(string $organizationId, string $role): Collection
    {
        return $this->model
            ->whereHas('organizations', function ($query) use ($organizationId, $role) {
                $query->where('organizations.id', $organizationId)
                    ->wherePivot('role', $role);
            })
            ->orderBy('name')
            ->get();
    }

    /**
     * Get users by role in shop
     */
    public function getByShopRole(string $shopId, string $role): Collection
    {
        return $this->model
            ->whereHas('shops', function ($query) use ($shopId, $role) {
                $query->where('shops.id', $shopId)
                    ->wherePivot('role', $role);
            })
            ->orderBy('name')
            ->get();
    }

    /**
     * Check if email exists
     */
    public function emailExists(string $email, ?string $excludeId = null): bool
    {
        $query = $this->model->where('email', $email);
        
        if ($excludeId) {
            $query->where('id', '!=', $excludeId);
        }
        
        return $query->exists();
    }

    /**
     * Get super admins
     */
    public function getSuperAdmins(): Collection
    {
        return $this->model
            ->where('is_super_admin', true)
            ->orderBy('name')
            ->get();
    }

    /**
     * Check if user is super admin
     */
    public function isSuperAdmin(string $id): bool
    {
        $user = $this->model->find($id);
        return $user ? $user->is_super_admin : false;
    }

    /**
     * Verify user email
     */
    public function verifyEmail(string $id): bool
    {
        return $this->update($id, [
            'email_verified_at' => now()
        ]);
    }

    /**
     * Update last login timestamp
     */
    public function updateLastLogin(string $id): bool
    {
        return $this->update($id, [
            'last_login_at' => now()
        ]);
    }

    /**
     * Get users created between dates
     */
    public function getCreatedBetween(\DateTimeInterface $startDate, \DateTimeInterface $endDate): Collection
    {
        return $this->model
            ->whereBetween('created_at', [$startDate, $endDate])
            ->orderBy('created_at', 'desc')
            ->get();
    }

    /**
     * Get user activity log
     */
    public function getActivityLog(string $id, int $limit = 50): Collection
    {
        return DB::table('activity_log')
            ->where('causer_type', User::class)
            ->where('causer_id', $id)
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    /**
     * Attach user to organization with role
     */
    public function attachToOrganization(string $userId, string $organizationId, string $role, array $permissions = []): bool
    {
        $user = $this->model->find($userId);
        
        if (!$user) {
            return false;
        }

        $user->organizations()->attach($organizationId, [
            'role' => $role,
            'permissions' => json_encode($permissions),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return true;
    }

    /**
     * Detach user from organization
     */
    public function detachFromOrganization(string $userId, string $organizationId): bool
    {
        $user = $this->model->find($userId);
        
        if (!$user) {
            return false;
        }

        $user->organizations()->detach($organizationId);
        return true;
    }

    /**
     * Update user role in organization
     */
    public function updateOrganizationRole(string $userId, string $organizationId, string $role, array $permissions = []): bool
    {
        $user = $this->model->find($userId);
        
        if (!$user) {
            return false;
        }

        return $user->organizations()->updateExistingPivot($organizationId, [
            'role' => $role,
            'permissions' => json_encode($permissions),
            'updated_at' => now(),
        ]) > 0;
    }

    /**
     * Attach user to shop with role
     */
    public function attachToShop(string $userId, string $shopId, string $role, array $permissions = []): bool
    {
        $user = $this->model->find($userId);
        
        if (!$user) {
            return false;
        }

        $user->shops()->attach($shopId, [
            'role' => $role,
            'permissions' => json_encode($permissions),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return true;
    }

    /**
     * Detach user from shop
     */
    public function detachFromShop(string $userId, string $shopId): bool
    {
        $user = $this->model->find($userId);
        
        if (!$user) {
            return false;
        }

        $user->shops()->detach($shopId);
        return true;
    }

    /**
     * Update user role in shop
     */
    public function updateShopRole(string $userId, string $shopId, string $role, array $permissions = []): bool
    {
        $user = $this->model->find($userId);
        
        if (!$user) {
            return false;
        }

        return $user->shops()->updateExistingPivot($shopId, [
            'role' => $role,
            'permissions' => json_encode($permissions),
            'updated_at' => now(),
        ]) > 0;
    }

    /**
     * Get user permissions for organization
     */
    public function getOrganizationPermissions(string $userId, string $organizationId): array
    {
        $user = $this->model->find($userId);
        
        if (!$user) {
            return [];
        }

        $organization = $user->organizations()
            ->where('organizations.id', $organizationId)
            ->first();

        if (!$organization) {
            return [];
        }

        $permissions = json_decode($organization->pivot->permissions, true);
        return is_array($permissions) ? $permissions : [];
    }

    /**
     * Get user permissions for shop
     */
    public function getShopPermissions(string $userId, string $shopId): array
    {
        $user = $this->model->find($userId);
        
        if (!$user) {
            return [];
        }

        $shop = $user->shops()
            ->where('shops.id', $shopId)
            ->first();

        if (!$shop) {
            return [];
        }

        $permissions = json_decode($shop->pivot->permissions, true);
        return is_array($permissions) ? $permissions : [];
    }
}