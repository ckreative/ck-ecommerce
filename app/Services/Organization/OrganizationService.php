<?php

namespace App\Services\Organization;

use App\Models\Organization;
use App\Repositories\Contracts\OrganizationRepositoryInterface;
use App\Repositories\Contracts\ShopRepositoryInterface;
use App\Repositories\Contracts\UserRepositoryInterface;
use App\Services\BaseService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Log;

class OrganizationService extends BaseService
{
    public function __construct(
        private OrganizationRepositoryInterface $organizationRepo,
        private ShopRepositoryInterface $shopRepo,
        private UserRepositoryInterface $userRepo
    ) {}

    /**
     * Create a new organization
     */
    public function createOrganization(array $data): ?Organization
    {
        $this->clearFeedback();
        
        // Validate data
        if (!$this->validateOrganizationData($data)) {
            return null;
        }
        
        try {
            return $this->transaction(function () use ($data) {
                // Generate unique slug
                $data['slug'] = $this->generateUniqueSlug($data['name']);
                
                // Set default settings if not provided
                if (!isset($data['settings'])) {
                    $data['settings'] = $this->getDefaultSettings();
                }
                
                // Ensure active status
                $data['is_active'] = $data['is_active'] ?? true;
                
                // Create organization
                $organization = $this->organizationRepo->create($data);
                
                // Create default shop if requested
                if ($data['create_default_shop'] ?? false) {
                    $this->createDefaultShop($organization);
                }
                
                // Assign creator as admin if provided
                if (isset($data['creator_id'])) {
                    $this->userRepo->attachToOrganization(
                        $data['creator_id'],
                        $organization->id,
                        'admin',
                        ['*']
                    );
                }
                
                // Log activity
                $this->logActivity(
                    'Organization created',
                    $organization,
                    ['name' => $organization->name]
                );
                
                $this->addMessage('Organization created successfully');
                
                return $organization;
            });
        } catch (\Exception $e) {
            Log::error('Failed to create organization', [
                'error' => $e->getMessage(),
                'data' => $data,
            ]);
            
            $this->addError('general', 'Failed to create organization. Please try again.');
            return null;
        }
    }

    /**
     * Update an organization
     */
    public function updateOrganization(string $id, array $data): bool
    {
        $this->clearFeedback();
        
        $organization = $this->organizationRepo->find($id);
        
        if (!$organization) {
            $this->addError('organization', 'Organization not found');
            return false;
        }
        
        // Validate update data
        if (!$this->validateUpdateData($organization, $data)) {
            return false;
        }
        
        try {
            $updated = $this->transaction(function () use ($id, $organization, $data) {
                // Generate new slug if name changed
                if (isset($data['name']) && $data['name'] !== $organization->name) {
                    $data['slug'] = $this->generateUniqueSlug($data['name'], $organization->id);
                }
                
                $updated = $this->organizationRepo->update($id, $data);
                
                if ($updated) {
                    // Clear cache
                    $this->clearCache("organization.{$id}");
                    $this->clearCache("organization.stats.{$id}");
                    
                    // Log activity
                    $this->logActivity(
                        'Organization updated',
                        $organization,
                        ['changes' => $data]
                    );
                    
                    $this->addMessage('Organization updated successfully');
                }
                
                return $updated;
            });
            
            return $updated;
        } catch (\Exception $e) {
            Log::error('Failed to update organization', [
                'id' => $id,
                'error' => $e->getMessage(),
            ]);
            
            $this->addError('general', 'Failed to update organization');
            return false;
        }
    }

    /**
     * Delete an organization
     */
    public function deleteOrganization(string $id, bool $force = false): bool
    {
        $this->clearFeedback();
        
        $organization = $this->organizationRepo->withShops($id);
        
        if (!$organization) {
            $this->addError('organization', 'Organization not found');
            return false;
        }
        
        // Check if organization has shops
        if (!$force && $organization->shops->isNotEmpty()) {
            $this->addError('shops', 'Cannot delete organization with active shops');
            return false;
        }
        
        try {
            return $this->transaction(function () use ($id, $organization, $force) {
                if ($force) {
                    // Delete all shops first
                    foreach ($organization->shops as $shop) {
                        $this->shopRepo->delete($shop->id);
                    }
                }
                
                // Delete organization
                $deleted = $this->organizationRepo->delete($id);
                
                if ($deleted) {
                    // Clear cache
                    $this->clearCache("organization.{$id}");
                    $this->clearCache("organization.stats.{$id}");
                    
                    // Log activity
                    $this->logActivity(
                        'Organization deleted',
                        null,
                        ['organization' => $organization->name]
                    );
                    
                    $this->addMessage('Organization deleted successfully');
                }
                
                return $deleted;
            });
        } catch (\Exception $e) {
            Log::error('Failed to delete organization', [
                'id' => $id,
                'error' => $e->getMessage(),
            ]);
            
            $this->addError('general', 'Failed to delete organization');
            return false;
        }
    }

    /**
     * Get organization statistics
     */
    public function getOrganizationStats(string $id): array
    {
        return $this->cache(
            "organization.stats.{$id}",
            fn() => $this->organizationRepo->getStats($id),
            300 // 5 minutes
        );
    }

    /**
     * Search organizations
     */
    public function searchOrganizations(string $term, int $perPage = 15): LengthAwarePaginator
    {
        return $this->organizationRepo->searchPaginated($term, $perPage);
    }

    /**
     * Add user to organization
     */
    public function addUserToOrganization(string $organizationId, string $userId, string $role = 'member', array $permissions = []): bool
    {
        $this->clearFeedback();
        
        $organization = $this->organizationRepo->find($organizationId);
        $user = $this->userRepo->find($userId);
        
        if (!$organization) {
            $this->addError('organization', 'Organization not found');
            return false;
        }
        
        if (!$user) {
            $this->addError('user', 'User not found');
            return false;
        }
        
        // Check if user already exists in organization
        $existingUsers = $this->userRepo->getByOrganization($organizationId);
        if ($existingUsers->contains('id', $userId)) {
            $this->addError('user', 'User already belongs to this organization');
            return false;
        }
        
        try {
            $attached = $this->userRepo->attachToOrganization($userId, $organizationId, $role, $permissions);
            
            if ($attached) {
                $this->logActivity(
                    'User added to organization',
                    $organization,
                    ['user' => $user->email, 'role' => $role]
                );
                
                $this->addMessage('User added to organization successfully');
            }
            
            return $attached;
        } catch (\Exception $e) {
            Log::error('Failed to add user to organization', [
                'organization_id' => $organizationId,
                'user_id' => $userId,
                'error' => $e->getMessage(),
            ]);
            
            $this->addError('general', 'Failed to add user to organization');
            return false;
        }
    }

    /**
     * Remove user from organization
     */
    public function removeUserFromOrganization(string $organizationId, string $userId): bool
    {
        $this->clearFeedback();
        
        $organization = $this->organizationRepo->find($organizationId);
        $user = $this->userRepo->find($userId);
        
        if (!$organization) {
            $this->addError('organization', 'Organization not found');
            return false;
        }
        
        if (!$user) {
            $this->addError('user', 'User not found');
            return false;
        }
        
        try {
            $detached = $this->userRepo->detachFromOrganization($userId, $organizationId);
            
            if ($detached) {
                $this->logActivity(
                    'User removed from organization',
                    $organization,
                    ['user' => $user->email]
                );
                
                $this->addMessage('User removed from organization successfully');
            }
            
            return $detached;
        } catch (\Exception $e) {
            Log::error('Failed to remove user from organization', [
                'organization_id' => $organizationId,
                'user_id' => $userId,
                'error' => $e->getMessage(),
            ]);
            
            $this->addError('general', 'Failed to remove user from organization');
            return false;
        }
    }

    /**
     * Update user role in organization
     */
    public function updateUserRole(string $organizationId, string $userId, string $role, array $permissions = []): bool
    {
        $this->clearFeedback();
        
        try {
            $updated = $this->userRepo->updateOrganizationRole($userId, $organizationId, $role, $permissions);
            
            if ($updated) {
                $this->addMessage('User role updated successfully');
            } else {
                $this->addError('general', 'Failed to update user role');
            }
            
            return $updated;
        } catch (\Exception $e) {
            Log::error('Failed to update user role', [
                'organization_id' => $organizationId,
                'user_id' => $userId,
                'error' => $e->getMessage(),
            ]);
            
            $this->addError('general', 'Failed to update user role');
            return false;
        }
    }

    /**
     * Activate organization
     */
    public function activateOrganization(string $id): bool
    {
        $this->clearFeedback();
        
        $activated = $this->organizationRepo->activate($id);
        
        if ($activated) {
            $this->clearCache("organization.{$id}");
            $this->addMessage('Organization activated successfully');
        } else {
            $this->addError('general', 'Failed to activate organization');
        }
        
        return $activated;
    }

    /**
     * Deactivate organization
     */
    public function deactivateOrganization(string $id): bool
    {
        $this->clearFeedback();
        
        $deactivated = $this->organizationRepo->deactivate($id);
        
        if ($deactivated) {
            $this->clearCache("organization.{$id}");
            $this->addMessage('Organization deactivated successfully');
        } else {
            $this->addError('general', 'Failed to deactivate organization');
        }
        
        return $deactivated;
    }

    /**
     * Validate organization data
     */
    private function validateOrganizationData(array $data): bool
    {
        return $this->validateData($data, [
            'name' => 'required|string|max:255',
            'domain' => 'nullable|string|max:255|unique:organizations',
            'description' => 'nullable|string|max:1000',
            'logo' => 'nullable|string|max:255',
            'settings' => 'nullable|array',
        ]);
    }

    /**
     * Validate update data
     */
    private function validateUpdateData(Organization $organization, array $data): bool
    {
        $rules = [
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string|max:1000',
            'logo' => 'nullable|string|max:255',
            'settings' => 'nullable|array',
        ];
        
        // Check domain uniqueness if provided
        if (isset($data['domain'])) {
            if ($this->organizationRepo->domainExists($data['domain'], $organization->id)) {
                $this->addError('domain', 'This domain is already taken');
                return false;
            }
        }
        
        return $this->validateData($data, $rules);
    }

    /**
     * Generate unique slug for organization
     */
    private function generateUniqueSlug(string $name, ?string $excludeId = null): string
    {
        $slug = \Str::slug($name);
        $count = 0;
        
        while ($this->organizationRepo->slugExists($slug, $excludeId)) {
            $count++;
            $slug = \Str::slug($name) . '-' . $count;
        }
        
        return $slug;
    }

    /**
     * Get default organization settings
     */
    private function getDefaultSettings(): array
    {
        return [
            'timezone' => 'UTC',
            'currency' => 'USD',
            'date_format' => 'Y-m-d',
            'time_format' => 'H:i',
            'week_starts_on' => 'monday',
            'language' => 'en',
        ];
    }

    /**
     * Create default shop for organization
     */
    private function createDefaultShop(Organization $organization): void
    {
        $this->shopRepo->create([
            'organization_id' => $organization->id,
            'name' => $organization->name . ' Main Shop',
            'slug' => $organization->slug . '-main',
            'type' => 'shop',
            'currency' => $organization->settings['currency'] ?? 'USD',
            'timezone' => $organization->settings['timezone'] ?? 'UTC',
            'is_active' => true,
            'settings' => [
                'tax_enabled' => false,
                'tax_rate' => 0,
                'shipping_enabled' => true,
            ],
        ]);
    }
}