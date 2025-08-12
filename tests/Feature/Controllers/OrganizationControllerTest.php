<?php

namespace Tests\Feature\Controllers;

use Tests\TestCase;
use App\Models\User;
use App\Models\Organization;
use App\Models\Shop;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;

class OrganizationControllerTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $orgAdmin;
    protected User $regularUser;
    protected Organization $organization;

    protected function setUp(): void
    {
        parent::setUp();
        
        $this->superAdmin = User::factory()->create(['is_super_admin' => true]);
        $this->organization = Organization::factory()->create();
        $this->orgAdmin = User::factory()->create();
        $this->regularUser = User::factory()->create();
        
        // Attach org admin to organization
        $this->organization->users()->attach($this->orgAdmin->id, [
            'role' => 'admin',
            'permissions' => json_encode(['*'])
        ]);
    }

    /** @test */
    public function it_shows_organization_dashboard_to_super_admin()
    {
        Shop::factory()->count(2)->create(['organization_id' => $this->organization->id]);
        
        $response = $this->actingAs($this->superAdmin)
            ->get("/org/{$this->organization->id}");
        
        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Organization/Dashboard')
                ->has('organization')
                ->has('shops', 2)
                ->has('stats')
                ->has('stats.active_shops')
                ->has('stats.mini_shops')
                ->has('stats.total_products')
                ->has('stats.total_revenue')
                ->has('stats.active_orders')
            );
    }

    /** @test */
    public function it_shows_organization_dashboard_to_authorized_org_admin()
    {
        Shop::factory()->count(3)->create(['organization_id' => $this->organization->id]);
        
        $response = $this->actingAs($this->orgAdmin)
            ->get("/org/{$this->organization->id}");
        
        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Organization/Dashboard')
                ->has('organization')
                ->has('shops', 3)
                ->has('stats')
            );
    }

    /** @test */
    public function it_denies_organization_dashboard_access_to_unauthorized_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get("/org/{$this->organization->id}");
        
        $response->assertRedirect('/');
    }

    /** @test */
    public function it_denies_organization_dashboard_access_to_guests()
    {
        $response = $this->get("/org/{$this->organization->id}");
        
        $response->assertRedirect('/login');
    }

    /** @test */
    public function it_accepts_uuid_in_organization_url()
    {
        $response = $this->actingAs($this->superAdmin)
            ->get("/org/{$this->organization->id}");
        
        $response->assertOk();
    }

    /** @test */
    public function it_requires_uuid_not_slug()
    {
        $response = $this->actingAs($this->superAdmin)
            ->get("/org/invalid-slug-here");
        
        // Should fail with 500 when trying to use non-UUID as UUID
        $response->assertServerError();
    }

    /** @test */
    public function dashboard_calculates_stats_correctly()
    {
        // Create specific test data
        Shop::factory()->count(3)->create([
            'organization_id' => $this->organization->id,
            'is_active' => true
        ]);
        Shop::factory()->count(1)->create([
            'organization_id' => $this->organization->id,
            'is_active' => false
        ]);
        Shop::factory()->count(2)->create([
            'organization_id' => $this->organization->id,
            'type' => 'mini-shop'
        ]);

        $response = $this->actingAs($this->superAdmin)
            ->get("/org/{$this->organization->id}");

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->where('stats.active_shops', 3)
            ->where('stats.mini_shops', 2)
            ->where('stats.total_products', 0) // TODO items return 0
            ->where('stats.total_revenue', 0)
            ->where('stats.active_orders', 0)
        );
    }

    /** @test */
    public function it_shows_organization_shops_to_authorized_users()
    {
        Shop::factory()->count(5)->create(['organization_id' => $this->organization->id]);

        $response = $this->actingAs($this->orgAdmin)
            ->get("/org/{$this->organization->id}/shops");

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Organization/Shops/Index')
                ->has('organization')
                ->has('shops')
            );
    }

    /** @test */
    public function it_paginates_shops_correctly()
    {
        Shop::factory()->count(15)->create(['organization_id' => $this->organization->id]);

        $response = $this->actingAs($this->orgAdmin)
            ->get("/org/{$this->organization->id}/shops");

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->has('shops.data', 12) // Default pagination is 12
            ->has('shops.links')
            ->has('shops.meta')
        );
    }

    /** @test */
    public function it_denies_shops_access_to_unauthorized_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get("/org/{$this->organization->id}/shops");

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_shows_create_shop_form_to_authorized_users()
    {
        $response = $this->actingAs($this->orgAdmin)
            ->get("/org/{$this->organization->id}/shops/create");

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Organization/Shops/Create')
                ->has('organization')
                ->where('organization.id', $this->organization->id)
            );
    }

    /** @test */
    public function it_denies_create_shop_access_to_unauthorized_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get("/org/{$this->organization->id}/shops/create");

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_creates_new_shop_successfully()
    {
        $shopData = [
            'name' => 'Test Shop',
            'slug' => 'test-shop',
            'type' => 'mini-shop',
            'description' => 'A test shop',
            'currency' => 'USD',
            'timezone' => 'UTC'
        ];

        $response = $this->actingAs($this->orgAdmin)
            ->post("/org/{$this->organization->id}/shops", $shopData);

        $response->assertRedirect("/org/{$this->organization->id}/shops")
            ->assertSessionHas('success', 'Shop created successfully.');

        $this->assertDatabaseHas('shops', [
            'name' => 'Test Shop',
            'slug' => 'test-shop',
            'organization_id' => $this->organization->id,
            'type' => 'mini-shop',
            'currency' => 'USD',
            'timezone' => 'UTC'
        ]);
    }

    /** @test */
    public function it_validates_required_fields_for_shop_creation()
    {
        $response = $this->actingAs($this->orgAdmin)
            ->post("/org/{$this->organization->id}/shops", []);

        $response->assertSessionHasErrors(['name', 'slug', 'type', 'currency', 'timezone']);
    }

    /** @test */
    public function it_validates_shop_type_field()
    {
        $shopData = [
            'name' => 'Test Shop',
            'slug' => 'test-shop',
            'type' => 'invalid-type',
            'currency' => 'USD',
            'timezone' => 'UTC'
        ];

        $response = $this->actingAs($this->orgAdmin)
            ->post("/org/{$this->organization->id}/shops", $shopData);

        $response->assertSessionHasErrors(['type']);
    }

    /** @test */
    public function it_validates_currency_field_length()
    {
        $shopData = [
            'name' => 'Test Shop',
            'slug' => 'test-shop',
            'type' => 'shop',
            'currency' => 'INVALID', // Too long
            'timezone' => 'UTC'
        ];

        $response = $this->actingAs($this->orgAdmin)
            ->post("/org/{$this->organization->id}/shops", $shopData);

        $response->assertSessionHasErrors(['currency']);
    }

    /** @test */
    public function it_validates_unique_slug_for_shop_creation()
    {
        $existingShop = Shop::factory()->create(['slug' => 'existing-slug']);

        $shopData = [
            'name' => 'Test Shop',
            'slug' => 'existing-slug',
            'type' => 'shop',
            'currency' => 'USD',
            'timezone' => 'UTC'
        ];

        $response = $this->actingAs($this->orgAdmin)
            ->post("/org/{$this->organization->id}/shops", $shopData);

        $response->assertSessionHasErrors(['slug']);
    }

    /** @test */
    public function it_validates_maximum_length_for_shop_fields()
    {
        $shopData = [
            'name' => str_repeat('a', 256),
            'slug' => str_repeat('b', 256),
            'type' => 'shop',
            'currency' => 'USD',
            'timezone' => 'UTC'
        ];

        $response = $this->actingAs($this->orgAdmin)
            ->post("/org/{$this->organization->id}/shops", $shopData);

        $response->assertSessionHasErrors(['name', 'slug']);
    }

    /** @test */
    public function it_denies_shop_creation_to_unauthorized_users()
    {
        $shopData = [
            'name' => 'Test Shop',
            'slug' => 'test-shop',
            'type' => 'shop',
            'currency' => 'USD',
            'timezone' => 'UTC'
        ];

        $response = $this->actingAs($this->regularUser)
            ->post("/org/{$this->organization->id}/shops", $shopData);

        $response->assertRedirect('/');
        $this->assertDatabaseMissing('shops', ['name' => 'Test Shop']);
    }

    /** @test */
    public function it_shows_organization_users_to_authorized_users()
    {
        // Add some users to the organization
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();
        $this->organization->users()->attach($user1->id, ['role' => 'member']);
        $this->organization->users()->attach($user2->id, ['role' => 'admin']);

        $response = $this->actingAs($this->orgAdmin)
            ->get("/org/{$this->organization->id}/users");

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Organization/Users/Index')
                ->has('organization')
                ->has('users')
            );
    }

    /** @test */
    public function it_paginates_users_correctly()
    {
        // Create 25 users and attach them to organization
        $users = User::factory()->count(25)->create();
        foreach ($users as $user) {
            $this->organization->users()->attach($user->id, ['role' => 'member']);
        }

        $response = $this->actingAs($this->orgAdmin)
            ->get("/org/{$this->organization->id}/users");

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->has('users.data', 20) // Default pagination is 20
            ->has('users.links')
            ->has('users.meta')
        );
    }

    /** @test */
    public function it_denies_users_access_to_unauthorized_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get("/org/{$this->organization->id}/users");

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_shows_organization_settings_to_authorized_users()
    {
        $response = $this->actingAs($this->orgAdmin)
            ->get("/org/{$this->organization->id}/settings");

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Organization/Settings')
                ->has('organization')
                ->where('organization.id', $this->organization->id)
            );
    }

    /** @test */
    public function it_denies_settings_access_to_unauthorized_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get("/org/{$this->organization->id}/settings");

        $response->assertRedirect('/');
    }

    /** @test */
    public function shops_include_user_counts()
    {
        $shop = Shop::factory()->create(['organization_id' => $this->organization->id]);
        $users = User::factory()->count(3)->create();
        
        // Attach users to shop
        foreach ($users as $user) {
            $shop->users()->attach($user->id, ['role' => 'member']);
        }

        $response = $this->actingAs($this->orgAdmin)
            ->get("/org/{$this->organization->id}/shops");

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->where('shops.data.0.users_count', 3)
        );
    }

    /** @test */
    public function dashboard_shops_include_user_counts()
    {
        $shop = Shop::factory()->create(['organization_id' => $this->organization->id]);
        $users = User::factory()->count(2)->create();
        
        // Attach users to shop
        foreach ($users as $user) {
            $shop->users()->attach($user->id, ['role' => 'member']);
        }

        $response = $this->actingAs($this->orgAdmin)
            ->get("/org/{$this->organization->id}");

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->where('shops.0.users_count', 2)
        );
    }

    /** @test */
    public function users_include_pivot_data()
    {
        $user = User::factory()->create();
        $this->organization->users()->attach($user->id, [
            'role' => 'admin',
            'permissions' => json_encode(['view', 'edit'])
        ]);

        $response = $this->actingAs($this->orgAdmin)
            ->get("/org/{$this->organization->id}/users");

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->where('users.data.0.pivot.role', 'admin')
            ->where('users.data.0.pivot.permissions', json_encode(['view', 'edit']))
        );
    }
}