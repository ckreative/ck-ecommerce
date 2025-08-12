<?php

namespace Tests\Unit\Models;

use Tests\TestCase;
use App\Models\Shop;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

class ShopTest extends TestCase
{
    use RefreshDatabase;

    /** @test */
    public function it_uses_uuid_as_primary_key()
    {
        $shop = Shop::factory()->create();
        
        $this->assertMatchesRegularExpression(
            '/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i',
            $shop->id
        );
        $this->assertIsString($shop->id);
    }

    /** @test */
    public function it_has_fillable_attributes()
    {
        $expectedFillable = [
            'organization_id',
            'name',
            'slug',
            'type',
            'settings',
            'logo',
            'description',
            'currency',
            'timezone',
            'is_active',
        ];
        
        $shop = new Shop();
        
        $this->assertEquals($expectedFillable, $shop->getFillable());
    }

    /** @test */
    public function it_casts_attributes_correctly()
    {
        $settings = ['payment_methods' => ['stripe'], 'tax_inclusive' => true];
        $shop = Shop::factory()->create([
            'settings' => $settings,
            'is_active' => 1,
        ]);
        
        $this->assertIsArray($shop->settings);
        $this->assertEquals($settings, $shop->settings);
        $this->assertIsBool($shop->is_active);
        $this->assertTrue($shop->is_active);
    }

    /** @test */
    public function it_belongs_to_organization()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        
        $this->assertInstanceOf(Organization::class, $shop->organization);
        $this->assertEquals($organization->id, $shop->organization->id);
        $this->assertEquals($organization->id, $shop->organization_id);
    }

    /** @test */
    public function it_belongs_to_many_users()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        $users = User::factory()->count(2)->create();
        
        $shop->users()->attach($users->pluck('id'), [
            'role' => 'staff',
            'permissions' => json_encode(['view', 'edit']),
        ]);
        
        $this->assertCount(2, $shop->users);
        $this->assertInstanceOf(User::class, $shop->users->first());
        $this->assertEquals('staff', $shop->users->first()->pivot->role);
        $this->assertEquals(['view', 'edit'], json_decode($shop->users->first()->pivot->permissions, true));
    }

    /** @test */
    public function it_can_check_if_shop_is_mini_shop()
    {
        $miniShop = Shop::factory()->miniShop()->create();
        $regularShop = Shop::factory()->create(['type' => 'shop']);
        
        $this->assertTrue($miniShop->isMiniShop());
        $this->assertFalse($regularShop->isMiniShop());
    }

    /** @test */
    public function it_can_check_if_user_has_role()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        $managerUser = User::factory()->create();
        $staffUser = User::factory()->create();
        
        $shop->users()->attach($managerUser->id, [
            'role' => 'manager',
            'permissions' => json_encode(['*']),
        ]);
        
        $shop->users()->attach($staffUser->id, [
            'role' => 'staff',
            'permissions' => json_encode(['view']),
        ]);
        
        $this->assertTrue($shop->userHasRole($managerUser, 'manager'));
        $this->assertFalse($shop->userHasRole($managerUser, 'staff'));
        $this->assertTrue($shop->userHasRole($staffUser, 'staff'));
        $this->assertFalse($shop->userHasRole($staffUser, 'manager'));
    }

    /** @test */
    public function it_can_add_user_to_shop()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        $user = User::factory()->create();
        $permissions = ['view', 'edit'];
        
        $shop->addUser($user, 'manager', $permissions);
        
        $this->assertTrue($shop->users()->where('users.id', $user->id)->exists());
        
        $attachedUser = $shop->users()->where('users.id', $user->id)->first();
        $this->assertEquals('manager', $attachedUser->pivot->role);
        $this->assertEquals($permissions, json_decode($attachedUser->pivot->permissions, true));
    }

    /** @test */
    public function it_can_add_user_with_default_role()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        $user = User::factory()->create();
        
        $shop->addUser($user);
        
        $attachedUser = $shop->users()->where('users.id', $user->id)->first();
        $this->assertEquals('staff', $attachedUser->pivot->role);
        $this->assertEquals([], json_decode($attachedUser->pivot->permissions, true));
    }

    /** @test */
    public function it_can_remove_user_from_shop()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        $user = User::factory()->create();
        
        // First add the user
        $shop->addUser($user, 'staff');
        $this->assertTrue($shop->users()->where('users.id', $user->id)->exists());
        
        // Then remove the user
        $shop->removeUser($user);
        $this->assertFalse($shop->users()->where('users.id', $user->id)->exists());
    }

    /** @test */
    public function it_can_update_user_role()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        $user = User::factory()->create();
        
        // First add the user with staff role
        $shop->addUser($user, 'staff', ['view']);
        
        // Update to manager role
        $newPermissions = ['view', 'edit', 'delete'];
        $shop->updateUserRole($user, 'manager', $newPermissions);
        
        $updatedUser = $shop->users()->where('users.id', $user->id)->first();
        $this->assertEquals('manager', $updatedUser->pivot->role);
        $this->assertEquals($newPermissions, json_decode($updatedUser->pivot->permissions, true));
    }

    /** @test */
    public function it_has_managers_relationship()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        $manager = User::factory()->create();
        $staffUser = User::factory()->create();
        
        $shop->addUser($manager, 'manager');
        $shop->addUser($staffUser, 'staff');
        
        $this->assertCount(1, $shop->managers);
        $this->assertEquals($manager->id, $shop->managers->first()->id);
        $this->assertEquals('manager', $shop->managers->first()->pivot->role);
    }

    /** @test */
    public function it_has_staff_relationship()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        $manager = User::factory()->create();
        $staffUser1 = User::factory()->create();
        $staffUser2 = User::factory()->create();
        
        $shop->addUser($manager, 'manager');
        $shop->addUser($staffUser1, 'staff');
        $shop->addUser($staffUser2, 'staff');
        
        $this->assertCount(2, $shop->staff);
        $staffIds = $shop->staff->pluck('id')->toArray();
        $this->assertContains($staffUser1->id, $staffIds);
        $this->assertContains($staffUser2->id, $staffIds);
        $this->assertNotContains($manager->id, $staffIds);
    }

    /** @test */
    public function it_uses_has_uuid_trait_correctly()
    {
        $shop = new Shop();
        
        // Test that the model doesn't use incrementing IDs
        $this->assertFalse($shop->getIncrementing());
        
        // Test that the key type is string
        $this->assertEquals('string', $shop->getKeyType());
    }

    /** @test */
    public function it_has_timestamps()
    {
        $shop = Shop::factory()->create();
        
        $this->assertNotNull($shop->created_at);
        $this->assertNotNull($shop->updated_at);
        $this->assertInstanceOf(\Illuminate\Support\Carbon::class, $shop->created_at);
        $this->assertInstanceOf(\Illuminate\Support\Carbon::class, $shop->updated_at);
    }

    /** @test */
    public function user_relationship_includes_pivot_timestamps()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        $user = User::factory()->create();
        
        $shop->addUser($user, 'staff');
        
        $attachedUser = $shop->users->first();
        
        $this->assertNotNull($attachedUser->pivot->created_at);
        $this->assertNotNull($attachedUser->pivot->updated_at);
    }

    /** @test */
    public function it_can_be_created_with_custom_settings()
    {
        $customSettings = [
            'payment_methods' => ['stripe', 'paypal', 'apple_pay'],
            'shipping_enabled' => false,
            'inventory_tracking' => false,
            'custom_field' => 'custom_value',
        ];
        
        $shop = Shop::factory()->withSettings($customSettings)->create();
        
        $this->assertEquals($customSettings['payment_methods'], $shop->settings['payment_methods']);
        $this->assertEquals($customSettings['shipping_enabled'], $shop->settings['shipping_enabled']);
        $this->assertEquals($customSettings['inventory_tracking'], $shop->settings['inventory_tracking']);
        $this->assertEquals($customSettings['custom_field'], $shop->settings['custom_field']);
    }

    /** @test */
    public function it_can_be_created_as_inactive()
    {
        $shop = Shop::factory()->inactive()->create();
        
        $this->assertFalse($shop->is_active);
    }

    /** @test */
    public function it_can_be_created_with_logo()
    {
        $shop = Shop::factory()->withLogo()->create();
        
        $this->assertNotNull($shop->logo);
        $this->assertIsString($shop->logo);
    }

    /** @test */
    public function it_requires_organization_id()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        
        $this->assertEquals($organization->id, $shop->organization_id);
        $this->assertNotNull($shop->organization_id);
    }

    /** @test */
    public function it_maintains_proper_organization_relationship()
    {
        $organization1 = Organization::factory()->create();
        $organization2 = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization1)->create();
        
        $this->assertEquals($organization1->id, $shop->organization->id);
        $this->assertNotEquals($organization2->id, $shop->organization->id);
    }

    /** @test */
    public function it_can_have_different_types()
    {
        $miniShop = Shop::factory()->create(['type' => 'mini-shop']);
        $regularShop = Shop::factory()->create(['type' => 'shop']);
        
        $this->assertEquals('mini-shop', $miniShop->type);
        $this->assertEquals('shop', $regularShop->type);
        
        $this->assertTrue($miniShop->isMiniShop());
        $this->assertFalse($regularShop->isMiniShop());
    }

    /** @test */
    public function it_can_have_different_currencies_and_timezones()
    {
        $usdShop = Shop::factory()->create(['currency' => 'USD', 'timezone' => 'America/New_York']);
        $eurShop = Shop::factory()->create(['currency' => 'EUR', 'timezone' => 'Europe/London']);
        
        $this->assertEquals('USD', $usdShop->currency);
        $this->assertEquals('America/New_York', $usdShop->timezone);
        $this->assertEquals('EUR', $eurShop->currency);
        $this->assertEquals('Europe/London', $eurShop->timezone);
    }

    /** @test */
    public function managers_and_staff_relationships_are_mutually_exclusive()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();
        
        $shop->addUser($user1, 'manager');
        $shop->addUser($user2, 'staff');
        
        $managerIds = $shop->managers->pluck('id')->toArray();
        $staffIds = $shop->staff->pluck('id')->toArray();
        
        $this->assertContains($user1->id, $managerIds);
        $this->assertNotContains($user1->id, $staffIds);
        
        $this->assertContains($user2->id, $staffIds);
        $this->assertNotContains($user2->id, $managerIds);
    }
}