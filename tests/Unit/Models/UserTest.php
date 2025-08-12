<?php

namespace Tests\Unit\Models;

use Tests\TestCase;
use App\Models\User;
use App\Models\Organization;
use App\Models\Shop;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

class UserTest extends TestCase
{
    use RefreshDatabase;

    /** @test */
    public function it_uses_uuid_as_primary_key()
    {
        $user = User::factory()->create();
        
        $this->assertMatchesRegularExpression(
            '/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i',
            $user->id
        );
        $this->assertIsString($user->id);
    }

    /** @test */
    public function it_has_fillable_attributes()
    {
        $expectedFillable = [
            'name',
            'email',
            'password',
            'is_super_admin',
            'current_organization_id',
            'current_shop_id',
        ];
        
        $user = new User();
        
        $this->assertEquals($expectedFillable, $user->getFillable());
    }

    /** @test */
    public function it_has_hidden_attributes()
    {
        $expectedHidden = [
            'password',
            'remember_token',
        ];
        
        $user = new User();
        
        $this->assertEquals($expectedHidden, $user->getHidden());
    }

    /** @test */
    public function it_casts_attributes_correctly()
    {
        $user = User::factory()->create([
            'email_verified_at' => '2024-01-01 12:00:00',
            'password' => 'test-password',
            'is_super_admin' => 1,
        ]);
        
        $this->assertInstanceOf(\Illuminate\Support\Carbon::class, $user->email_verified_at);
        $this->assertTrue(Hash::check('test-password', $user->password));
        $this->assertIsBool($user->is_super_admin);
        $this->assertTrue($user->is_super_admin);
    }

    /** @test */
    public function it_belongs_to_many_organizations()
    {
        $user = User::factory()->create();
        $organizations = Organization::factory()->count(2)->create();
        
        $user->organizations()->attach($organizations->pluck('id'), [
            'role' => 'admin',
            'permissions' => json_encode(['view', 'edit']),
        ]);
        
        $this->assertCount(2, $user->organizations);
        $this->assertInstanceOf(Organization::class, $user->organizations->first());
        $this->assertEquals('admin', $user->organizations->first()->pivot->role);
        $this->assertEquals(['view', 'edit'], json_decode($user->organizations->first()->pivot->permissions, true));
    }

    /** @test */
    public function it_belongs_to_many_shops()
    {
        $user = User::factory()->create();
        $organization = Organization::factory()->create();
        $shops = Shop::factory()->count(2)->forOrganization($organization)->create();
        
        $user->shops()->attach($shops->pluck('id'), [
            'role' => 'staff',
            'permissions' => json_encode(['view']),
        ]);
        
        $this->assertCount(2, $user->shops);
        $this->assertInstanceOf(Shop::class, $user->shops->first());
        $this->assertEquals('staff', $user->shops->first()->pivot->role);
        $this->assertEquals(['view'], json_decode($user->shops->first()->pivot->permissions, true));
    }

    /** @test */
    public function it_belongs_to_current_organization()
    {
        $organization = Organization::factory()->create();
        $user = User::factory()->create([
            'current_organization_id' => $organization->id,
        ]);
        
        $this->assertInstanceOf(Organization::class, $user->currentOrganization);
        $this->assertEquals($organization->id, $user->currentOrganization->id);
    }

    /** @test */
    public function it_belongs_to_current_shop()
    {
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        $user = User::factory()->create([
            'current_shop_id' => $shop->id,
        ]);
        
        $this->assertInstanceOf(Shop::class, $user->currentShop);
        $this->assertEquals($shop->id, $user->currentShop->id);
    }

    /** @test */
    public function it_can_check_if_user_is_super_admin()
    {
        $superAdmin = User::factory()->create(['is_super_admin' => true]);
        $regularUser = User::factory()->create(['is_super_admin' => false]);
        
        $this->assertTrue($superAdmin->isSuperAdmin());
        $this->assertFalse($regularUser->isSuperAdmin());
    }

    /** @test */
    public function super_admin_has_access_to_any_organization()
    {
        $superAdmin = User::factory()->create(['is_super_admin' => true]);
        $organization = Organization::factory()->create();
        
        $this->assertTrue($superAdmin->hasOrganizationAccess($organization->id));
    }

    /** @test */
    public function regular_user_has_access_only_to_assigned_organizations()
    {
        $user = User::factory()->create(['is_super_admin' => false]);
        $accessibleOrg = Organization::factory()->create();
        $inaccessibleOrg = Organization::factory()->create();
        
        $user->organizations()->attach($accessibleOrg->id, [
            'role' => 'member',
            'permissions' => json_encode(['view']),
        ]);
        
        $this->assertTrue($user->hasOrganizationAccess($accessibleOrg->id));
        $this->assertFalse($user->hasOrganizationAccess($inaccessibleOrg->id));
    }

    /** @test */
    public function super_admin_has_access_to_any_shop()
    {
        $superAdmin = User::factory()->create(['is_super_admin' => true]);
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        
        $this->assertTrue($superAdmin->hasShopAccess($shop->id));
    }

    /** @test */
    public function regular_user_has_access_only_to_assigned_shops()
    {
        $user = User::factory()->create(['is_super_admin' => false]);
        $organization = Organization::factory()->create();
        $accessibleShop = Shop::factory()->forOrganization($organization)->create();
        $inaccessibleShop = Shop::factory()->forOrganization($organization)->create();
        
        $user->shops()->attach($accessibleShop->id, [
            'role' => 'staff',
            'permissions' => json_encode(['view']),
        ]);
        
        $this->assertTrue($user->hasShopAccess($accessibleShop->id));
        $this->assertFalse($user->hasShopAccess($inaccessibleShop->id));
    }

    /** @test */
    public function it_creates_user_with_hashed_password()
    {
        $plainPassword = 'test-password-123';
        $user = User::factory()->create(['password' => $plainPassword]);
        
        $this->assertNotEquals($plainPassword, $user->getAttributes()['password']);
        $this->assertTrue(Hash::check($plainPassword, $user->password));
    }

    /** @test */
    public function it_can_have_nullable_current_organization_and_shop()
    {
        $user = User::factory()->create([
            'current_organization_id' => null,
            'current_shop_id' => null,
        ]);
        
        $this->assertNull($user->current_organization_id);
        $this->assertNull($user->current_shop_id);
        $this->assertNull($user->currentOrganization);
        $this->assertNull($user->currentShop);
    }

    /** @test */
    public function it_has_timestamps()
    {
        $user = User::factory()->create();
        
        $this->assertNotNull($user->created_at);
        $this->assertNotNull($user->updated_at);
        $this->assertInstanceOf(\Illuminate\Support\Carbon::class, $user->created_at);
        $this->assertInstanceOf(\Illuminate\Support\Carbon::class, $user->updated_at);
    }

    /** @test */
    public function it_uses_has_uuid_trait_correctly()
    {
        $user = new User();
        
        // Test that the model doesn't use incrementing IDs
        $this->assertFalse($user->getIncrementing());
        
        // Test that the key type is string
        $this->assertEquals('string', $user->getKeyType());
    }

    /** @test */
    public function organization_relationship_includes_pivot_timestamps()
    {
        $user = User::factory()->create();
        $organization = Organization::factory()->create();
        
        $user->organizations()->attach($organization->id, [
            'role' => 'admin',
            'permissions' => json_encode(['*']),
        ]);
        
        $attachedOrganization = $user->organizations->first();
        
        $this->assertNotNull($attachedOrganization->pivot->created_at);
        $this->assertNotNull($attachedOrganization->pivot->updated_at);
    }

    /** @test */
    public function shop_relationship_includes_pivot_timestamps()
    {
        $user = User::factory()->create();
        $organization = Organization::factory()->create();
        $shop = Shop::factory()->forOrganization($organization)->create();
        
        $user->shops()->attach($shop->id, [
            'role' => 'manager',
            'permissions' => json_encode(['*']),
        ]);
        
        $attachedShop = $user->shops->first();
        
        $this->assertNotNull($attachedShop->pivot->created_at);
        $this->assertNotNull($attachedShop->pivot->updated_at);
    }
}