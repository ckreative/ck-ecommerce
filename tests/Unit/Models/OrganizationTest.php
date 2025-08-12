<?php

namespace Tests\Unit\Models;

use Tests\TestCase;
use App\Models\Organization;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

class OrganizationTest extends TestCase
{
    use RefreshDatabase;

    /** @test */
    public function it_uses_uuid_as_primary_key()
    {
        $organization = Organization::factory()->create();
        
        $this->assertMatchesRegularExpression(
            '/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i',
            $organization->id
        );
        $this->assertIsString($organization->id);
    }

    /** @test */
    public function it_has_fillable_attributes()
    {
        $expectedFillable = [
            'name',
            'slug',
            'domain',
            'settings',
            'logo',
            'description',
            'is_active',
        ];
        
        $organization = new Organization();
        
        $this->assertEquals($expectedFillable, $organization->getFillable());
    }

    /** @test */
    public function it_casts_attributes_correctly()
    {
        $settings = ['theme' => 'dark', 'timezone' => 'UTC'];
        $organization = Organization::factory()->create([
            'settings' => $settings,
            'is_active' => 1,
        ]);
        
        $this->assertIsArray($organization->settings);
        $this->assertEquals($settings, $organization->settings);
        $this->assertIsBool($organization->is_active);
        $this->assertTrue($organization->is_active);
    }

    /** @test */
    public function it_has_many_shops()
    {
        $organization = Organization::factory()->create();
        $shops = Shop::factory()->count(3)->forOrganization($organization)->create();
        
        $this->assertCount(3, $organization->shops);
        $this->assertInstanceOf(Shop::class, $organization->shops->first());
        
        foreach ($organization->shops as $shop) {
            $this->assertEquals($organization->id, $shop->organization_id);
        }
    }

    /** @test */
    public function it_belongs_to_many_users()
    {
        $organization = Organization::factory()->create();
        $users = User::factory()->count(2)->create();
        
        $organization->users()->attach($users->pluck('id'), [
            'role' => 'admin',
            'permissions' => json_encode(['view', 'edit']),
        ]);
        
        $this->assertCount(2, $organization->users);
        $this->assertInstanceOf(User::class, $organization->users->first());
        $this->assertEquals('admin', $organization->users->first()->pivot->role);
        $this->assertEquals(['view', 'edit'], json_decode($organization->users->first()->pivot->permissions, true));
    }

    /** @test */
    public function it_has_active_shops_relationship()
    {
        $organization = Organization::factory()->create();
        
        // Create active shops
        Shop::factory()->count(2)->forOrganization($organization)->create(['is_active' => true]);
        
        // Create inactive shop
        Shop::factory()->forOrganization($organization)->create(['is_active' => false]);
        
        $this->assertCount(2, $organization->activeShops);
        
        foreach ($organization->activeShops as $shop) {
            $this->assertTrue($shop->is_active);
            $this->assertEquals($organization->id, $shop->organization_id);
        }
    }

    /** @test */
    public function it_calculates_shops_count_attribute()
    {
        $organization = Organization::factory()->create();
        Shop::factory()->count(5)->forOrganization($organization)->create();
        
        // Refresh the model to ensure accurate count
        $organization->refresh();
        
        $this->assertEquals(5, $organization->shops_count);
    }

    /** @test */
    public function it_can_check_if_user_has_role()
    {
        $organization = Organization::factory()->create();
        $adminUser = User::factory()->create();
        $memberUser = User::factory()->create();
        
        $organization->users()->attach($adminUser->id, [
            'role' => 'admin',
            'permissions' => json_encode(['*']),
        ]);
        
        $organization->users()->attach($memberUser->id, [
            'role' => 'member',
            'permissions' => json_encode(['view']),
        ]);
        
        $this->assertTrue($organization->userHasRole($adminUser, 'admin'));
        $this->assertFalse($organization->userHasRole($adminUser, 'member'));
        $this->assertTrue($organization->userHasRole($memberUser, 'member'));
        $this->assertFalse($organization->userHasRole($memberUser, 'admin'));
    }

    /** @test */
    public function it_can_add_user_to_organization()
    {
        $organization = Organization::factory()->create();
        $user = User::factory()->create();
        $permissions = ['view', 'edit'];
        
        $organization->addUser($user, 'admin', $permissions);
        
        $this->assertTrue($organization->users()->where('users.id', $user->id)->exists());
        
        $attachedUser = $organization->users()->where('users.id', $user->id)->first();
        $this->assertEquals('admin', $attachedUser->pivot->role);
        $this->assertEquals($permissions, json_decode($attachedUser->pivot->permissions, true));
    }

    /** @test */
    public function it_can_add_user_with_default_role()
    {
        $organization = Organization::factory()->create();
        $user = User::factory()->create();
        
        $organization->addUser($user);
        
        $attachedUser = $organization->users()->where('users.id', $user->id)->first();
        $this->assertEquals('member', $attachedUser->pivot->role);
        $this->assertEquals([], json_decode($attachedUser->pivot->permissions, true));
    }

    /** @test */
    public function it_can_remove_user_from_organization()
    {
        $organization = Organization::factory()->create();
        $user = User::factory()->create();
        
        // First add the user
        $organization->addUser($user, 'admin');
        $this->assertTrue($organization->users()->where('users.id', $user->id)->exists());
        
        // Then remove the user
        $organization->removeUser($user);
        $this->assertFalse($organization->users()->where('users.id', $user->id)->exists());
    }

    /** @test */
    public function it_can_update_user_role()
    {
        $organization = Organization::factory()->create();
        $user = User::factory()->create();
        
        // First add the user with member role
        $organization->addUser($user, 'member', ['view']);
        
        // Update to admin role
        $newPermissions = ['view', 'edit', 'delete'];
        $organization->updateUserRole($user, 'admin', $newPermissions);
        
        $updatedUser = $organization->users()->where('users.id', $user->id)->first();
        $this->assertEquals('admin', $updatedUser->pivot->role);
        $this->assertEquals($newPermissions, json_decode($updatedUser->pivot->permissions, true));
    }

    /** @test */
    public function it_uses_has_uuid_trait_correctly()
    {
        $organization = new Organization();
        
        // Test that the model doesn't use incrementing IDs
        $this->assertFalse($organization->getIncrementing());
        
        // Test that the key type is string
        $this->assertEquals('string', $organization->getKeyType());
    }

    /** @test */
    public function it_has_timestamps()
    {
        $organization = Organization::factory()->create();
        
        $this->assertNotNull($organization->created_at);
        $this->assertNotNull($organization->updated_at);
        $this->assertInstanceOf(\Illuminate\Support\Carbon::class, $organization->created_at);
        $this->assertInstanceOf(\Illuminate\Support\Carbon::class, $organization->updated_at);
    }

    /** @test */
    public function user_relationship_includes_pivot_timestamps()
    {
        $organization = Organization::factory()->create();
        $user = User::factory()->create();
        
        $organization->addUser($user, 'admin');
        
        $attachedUser = $organization->users->first();
        
        $this->assertNotNull($attachedUser->pivot->created_at);
        $this->assertNotNull($attachedUser->pivot->updated_at);
    }

    /** @test */
    public function it_can_be_created_with_custom_settings()
    {
        $customSettings = [
            'theme' => 'custom',
            'timezone' => 'America/New_York',
            'currency' => 'EUR',
            'custom_field' => 'custom_value',
        ];
        
        $organization = Organization::factory()->withSettings($customSettings)->create();
        
        $this->assertEquals($customSettings['theme'], $organization->settings['theme']);
        $this->assertEquals($customSettings['timezone'], $organization->settings['timezone']);
        $this->assertEquals($customSettings['currency'], $organization->settings['currency']);
        $this->assertEquals($customSettings['custom_field'], $organization->settings['custom_field']);
    }

    /** @test */
    public function it_can_be_created_as_inactive()
    {
        $organization = Organization::factory()->inactive()->create();
        
        $this->assertFalse($organization->is_active);
    }

    /** @test */
    public function it_can_be_created_with_logo()
    {
        $organization = Organization::factory()->withLogo()->create();
        
        $this->assertNotNull($organization->logo);
        $this->assertIsString($organization->logo);
    }

    /** @test */
    public function it_maintains_proper_shop_relationship_when_shops_are_deleted()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        
        $this->assertCount(1, $organization->shops);
        
        $shop->delete();
        $organization->refresh();
        
        $this->assertCount(0, $organization->shops);
    }

    /** @test */
    public function active_shops_only_returns_active_shops()
    {
        $organization = Organization::factory()->create();
        
        // Create mix of active and inactive shops
        Shop::factory()->forOrganization($organization)->create(['is_active' => true]);
        Shop::factory()->forOrganization($organization)->create(['is_active' => true]);
        Shop::factory()->forOrganization($organization)->create(['is_active' => false]);
        Shop::factory()->forOrganization($organization)->create(['is_active' => false]);
        
        $organization->refresh();
        
        $this->assertCount(4, $organization->shops);
        $this->assertCount(2, $organization->activeShops);
        
        foreach ($organization->activeShops as $shop) {
            $this->assertTrue($shop->is_active);
        }
    }
}