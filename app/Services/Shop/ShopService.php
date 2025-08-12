<?php

namespace App\Services\Shop;

use App\Models\Shop;
use App\Repositories\Contracts\ShopRepositoryInterface;
use App\Repositories\Contracts\OrganizationRepositoryInterface;
use App\Repositories\Contracts\UserRepositoryInterface;
use App\Services\BaseService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Log;

class ShopService extends BaseService
{
    public function __construct(
        private ShopRepositoryInterface $shopRepo,
        private OrganizationRepositoryInterface $organizationRepo,
        private UserRepositoryInterface $userRepo
    ) {}

    /**
     * Create a new shop
     */
    public function createShop(string $organizationId, array $data): ?Shop
    {
        $this->clearFeedback();
        
        // Verify organization exists
        $organization = $this->organizationRepo->find($organizationId);
        if (!$organization) {
            $this->addError('organization', 'Organization not found');
            return null;
        }
        
        // Validate data
        if (!$this->validateShopData($data, $organizationId)) {
            return null;
        }
        
        try {
            return $this->transaction(function () use ($organizationId, $data) {
                // Generate unique slug within organization
                $data['slug'] = $this->generateUniqueSlug($data['name'], $organizationId);
                $data['organization_id'] = $organizationId;
                
                // Set defaults
                $data['is_active'] = $data['is_active'] ?? true;
                $data['type'] = $data['type'] ?? 'shop';
                $data['currency'] = $data['currency'] ?? 'USD';
                $data['timezone'] = $data['timezone'] ?? 'UTC';
                
                if (!isset($data['settings'])) {
                    $data['settings'] = $this->getDefaultSettings();
                }
                
                // Create shop
                $shop = $this->shopRepo->create($data);
                
                // Assign creator as admin if provided
                if (isset($data['creator_id'])) {
                    $this->userRepo->attachToShop(
                        $data['creator_id'],
                        $shop->id,
                        'admin',
                        ['*']
                    );
                }
                
                // Log activity
                $this->logActivity(
                    'Shop created',
                    $shop,
                    ['name' => $shop->name, 'organization' => $organizationId]
                );
                
                $this->addMessage('Shop created successfully');
                
                return $shop;
            });
        } catch (\Exception $e) {
            Log::error('Failed to create shop', [
                'error' => $e->getMessage(),
                'organization_id' => $organizationId,
                'data' => $data,
            ]);
            
            $this->addError('general', 'Failed to create shop. Please try again.');
            return null;
        }
    }

    /**
     * Update a shop
     */
    public function updateShop(string $id, array $data): bool
    {
        $this->clearFeedback();
        
        $shop = $this->shopRepo->find($id);
        
        if (!$shop) {
            $this->addError('shop', 'Shop not found');
            return false;
        }
        
        // Validate update data
        if (!$this->validateUpdateData($shop, $data)) {
            return false;
        }
        
        try {
            $updated = $this->transaction(function () use ($id, $shop, $data) {
                // Generate new slug if name changed
                if (isset($data['name']) && $data['name'] !== $shop->name) {
                    $data['slug'] = $this->generateUniqueSlug(
                        $data['name'],
                        $shop->organization_id,
                        $shop->id
                    );
                }
                
                $updated = $this->shopRepo->update($id, $data);
                
                if ($updated) {
                    // Clear cache
                    $this->clearCache("shop.{$id}");
                    $this->clearCache("shop.stats.{$id}");
                    
                    // Log activity
                    $this->logActivity(
                        'Shop updated',
                        $shop,
                        ['changes' => $data]
                    );
                    
                    $this->addMessage('Shop updated successfully');
                }
                
                return $updated;
            });
            
            return $updated;
        } catch (\Exception $e) {
            Log::error('Failed to update shop', [
                'id' => $id,
                'error' => $e->getMessage(),
            ]);
            
            $this->addError('general', 'Failed to update shop');
            return false;
        }
    }

    /**
     * Delete a shop
     */
    public function deleteShop(string $id, bool $force = false): bool
    {
        $this->clearFeedback();
        
        $shop = $this->shopRepo->withProducts($id);
        
        if (!$shop) {
            $this->addError('shop', 'Shop not found');
            return false;
        }
        
        // Check if shop has products
        if (!$force && $shop->products->isNotEmpty()) {
            $this->addError('products', 'Cannot delete shop with active products');
            return false;
        }
        
        try {
            return $this->transaction(function () use ($id, $shop) {
                // Delete shop
                $deleted = $this->shopRepo->delete($id);
                
                if ($deleted) {
                    // Clear cache
                    $this->clearCache("shop.{$id}");
                    $this->clearCache("shop.stats.{$id}");
                    
                    // Log activity
                    $this->logActivity(
                        'Shop deleted',
                        null,
                        ['shop' => $shop->name]
                    );
                    
                    $this->addMessage('Shop deleted successfully');
                }
                
                return $deleted;
            });
        } catch (\Exception $e) {
            Log::error('Failed to delete shop', [
                'id' => $id,
                'error' => $e->getMessage(),
            ]);
            
            $this->addError('general', 'Failed to delete shop');
            return false;
        }
    }

    /**
     * Get shop statistics
     */
    public function getShopStats(string $id): array
    {
        return $this->cache(
            "shop.stats.{$id}",
            fn() => $this->shopRepo->getStats($id),
            300 // 5 minutes
        );
    }

    /**
     * Get revenue statistics for a period
     */
    public function getRevenueStats(string $id, \DateTimeInterface $startDate, \DateTimeInterface $endDate): array
    {
        $cacheKey = "shop.revenue.{$id}." . $startDate->format('Y-m-d') . '.' . $endDate->format('Y-m-d');
        
        return $this->cache(
            $cacheKey,
            fn() => $this->shopRepo->getRevenueStats($id, $startDate, $endDate),
            3600 // 1 hour
        );
    }

    /**
     * Search shops
     */
    public function searchShops(string $term, ?string $organizationId = null, int $perPage = 15): LengthAwarePaginator
    {
        return $this->shopRepo->searchPaginated($term, $organizationId, $perPage);
    }

    /**
     * Get shops by organization
     */
    public function getShopsByOrganization(string $organizationId, bool $activeOnly = false): Collection
    {
        if ($activeOnly) {
            return $this->shopRepo->getActiveByOrganization($organizationId);
        }
        
        return $this->shopRepo->getByOrganization($organizationId);
    }

    /**
     * Add user to shop
     */
    public function addUserToShop(string $shopId, string $userId, string $role = 'member', array $permissions = []): bool
    {
        $this->clearFeedback();
        
        $shop = $this->shopRepo->find($shopId);
        $user = $this->userRepo->find($userId);
        
        if (!$shop) {
            $this->addError('shop', 'Shop not found');
            return false;
        }
        
        if (!$user) {
            $this->addError('user', 'User not found');
            return false;
        }
        
        // Check if user already exists in shop
        $existingUsers = $this->userRepo->getByShop($shopId);
        if ($existingUsers->contains('id', $userId)) {
            $this->addError('user', 'User already belongs to this shop');
            return false;
        }
        
        try {
            $attached = $this->userRepo->attachToShop($userId, $shopId, $role, $permissions);
            
            if ($attached) {
                $this->logActivity(
                    'User added to shop',
                    $shop,
                    ['user' => $user->email, 'role' => $role]
                );
                
                $this->addMessage('User added to shop successfully');
            }
            
            return $attached;
        } catch (\Exception $e) {
            Log::error('Failed to add user to shop', [
                'shop_id' => $shopId,
                'user_id' => $userId,
                'error' => $e->getMessage(),
            ]);
            
            $this->addError('general', 'Failed to add user to shop');
            return false;
        }
    }

    /**
     * Remove user from shop
     */
    public function removeUserFromShop(string $shopId, string $userId): bool
    {
        $this->clearFeedback();
        
        $shop = $this->shopRepo->find($shopId);
        $user = $this->userRepo->find($userId);
        
        if (!$shop) {
            $this->addError('shop', 'Shop not found');
            return false;
        }
        
        if (!$user) {
            $this->addError('user', 'User not found');
            return false;
        }
        
        try {
            $detached = $this->userRepo->detachFromShop($userId, $shopId);
            
            if ($detached) {
                $this->logActivity(
                    'User removed from shop',
                    $shop,
                    ['user' => $user->email]
                );
                
                $this->addMessage('User removed from shop successfully');
            }
            
            return $detached;
        } catch (\Exception $e) {
            Log::error('Failed to remove user from shop', [
                'shop_id' => $shopId,
                'user_id' => $userId,
                'error' => $e->getMessage(),
            ]);
            
            $this->addError('general', 'Failed to remove user from shop');
            return false;
        }
    }

    /**
     * Update user role in shop
     */
    public function updateUserRole(string $shopId, string $userId, string $role, array $permissions = []): bool
    {
        $this->clearFeedback();
        
        try {
            $updated = $this->userRepo->updateShopRole($userId, $shopId, $role, $permissions);
            
            if ($updated) {
                $this->addMessage('User role updated successfully');
            } else {
                $this->addError('general', 'Failed to update user role');
            }
            
            return $updated;
        } catch (\Exception $e) {
            Log::error('Failed to update user role', [
                'shop_id' => $shopId,
                'user_id' => $userId,
                'error' => $e->getMessage(),
            ]);
            
            $this->addError('general', 'Failed to update user role');
            return false;
        }
    }

    /**
     * Clone shop settings
     */
    public function cloneSettings(string $sourceShopId, string $targetShopId): bool
    {
        $this->clearFeedback();
        
        $sourceShop = $this->shopRepo->find($sourceShopId);
        $targetShop = $this->shopRepo->find($targetShopId);
        
        if (!$sourceShop) {
            $this->addError('source_shop', 'Source shop not found');
            return false;
        }
        
        if (!$targetShop) {
            $this->addError('target_shop', 'Target shop not found');
            return false;
        }
        
        // Verify both shops belong to same organization
        if ($sourceShop->organization_id !== $targetShop->organization_id) {
            $this->addError('organization', 'Shops must belong to the same organization');
            return false;
        }
        
        try {
            $cloned = $this->shopRepo->cloneSettings($sourceShopId, $targetShopId);
            
            if ($cloned) {
                $this->clearCache("shop.{$targetShopId}");
                
                $this->logActivity(
                    'Shop settings cloned',
                    $targetShop,
                    ['source' => $sourceShop->name]
                );
                
                $this->addMessage('Settings cloned successfully');
            }
            
            return $cloned;
        } catch (\Exception $e) {
            Log::error('Failed to clone shop settings', [
                'source_id' => $sourceShopId,
                'target_id' => $targetShopId,
                'error' => $e->getMessage(),
            ]);
            
            $this->addError('general', 'Failed to clone settings');
            return false;
        }
    }

    /**
     * Activate shop
     */
    public function activateShop(string $id): bool
    {
        $this->clearFeedback();
        
        $activated = $this->shopRepo->activate($id);
        
        if ($activated) {
            $this->clearCache("shop.{$id}");
            $this->addMessage('Shop activated successfully');
        } else {
            $this->addError('general', 'Failed to activate shop');
        }
        
        return $activated;
    }

    /**
     * Deactivate shop
     */
    public function deactivateShop(string $id): bool
    {
        $this->clearFeedback();
        
        $deactivated = $this->shopRepo->deactivate($id);
        
        if ($deactivated) {
            $this->clearCache("shop.{$id}");
            $this->addMessage('Shop deactivated successfully');
        } else {
            $this->addError('general', 'Failed to deactivate shop');
        }
        
        return $deactivated;
    }

    /**
     * Validate shop data
     */
    private function validateShopData(array $data, string $organizationId): bool
    {
        $rules = [
            'name' => 'required|string|max:255',
            'type' => 'required|in:shop,mini-shop',
            'description' => 'nullable|string|max:1000',
            'logo' => 'nullable|string|max:255',
            'currency' => 'required|string|size:3',
            'timezone' => 'required|string',
            'settings' => 'nullable|array',
        ];
        
        if (!$this->validateData($data, $rules)) {
            return false;
        }
        
        // Check slug uniqueness within organization
        if (isset($data['slug'])) {
            if ($this->shopRepo->slugExistsInOrganization($data['slug'], $organizationId)) {
                $this->addError('slug', 'This slug is already taken in this organization');
                return false;
            }
        }
        
        return true;
    }

    /**
     * Validate update data
     */
    private function validateUpdateData(Shop $shop, array $data): bool
    {
        $rules = [
            'name' => 'sometimes|string|max:255',
            'type' => 'sometimes|in:shop,mini-shop',
            'description' => 'nullable|string|max:1000',
            'logo' => 'nullable|string|max:255',
            'currency' => 'sometimes|string|size:3',
            'timezone' => 'sometimes|string',
            'settings' => 'nullable|array',
        ];
        
        return $this->validateData($data, $rules);
    }

    /**
     * Generate unique slug for shop within organization
     */
    private function generateUniqueSlug(string $name, string $organizationId, ?string $excludeId = null): string
    {
        $slug = \Str::slug($name);
        $count = 0;
        
        while ($this->shopRepo->slugExistsInOrganization($slug, $organizationId, $excludeId)) {
            $count++;
            $slug = \Str::slug($name) . '-' . $count;
        }
        
        return $slug;
    }

    /**
     * Get default shop settings
     */
    private function getDefaultSettings(): array
    {
        return [
            'tax_enabled' => false,
            'tax_rate' => 0,
            'tax_inclusive' => false,
            'shipping_enabled' => true,
            'shipping_calculation' => 'flat_rate',
            'inventory_tracking' => true,
            'low_stock_threshold' => 10,
            'allow_guest_checkout' => true,
            'require_phone' => false,
            'order_prefix' => 'ORD',
            'invoice_prefix' => 'INV',
        ];
    }
}