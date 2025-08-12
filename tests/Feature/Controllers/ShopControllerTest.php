<?php

namespace Tests\Feature\Controllers;

use Tests\TestCase;
use App\Models\User;
use App\Models\Organization;
use App\Models\Shop;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;

class ShopControllerTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $orgAdmin;
    protected User $shopAdmin;
    protected User $shopMember;
    protected User $regularUser;
    protected Organization $organization;
    protected Shop $shop;

    protected function setUp(): void
    {
        parent::setUp();
        
        $this->superAdmin = User::factory()->create(['is_super_admin' => true]);
        $this->organization = Organization::factory()->create();
        $this->shop = Shop::factory()->create(['organization_id' => $this->organization->id]);
        
        $this->orgAdmin = User::factory()->create();
        $this->shopAdmin = User::factory()->create();
        $this->shopMember = User::factory()->create();
        $this->regularUser = User::factory()->create();
        
        // Set up user relationships
        $this->organization->users()->attach($this->orgAdmin->id, [
            'role' => 'admin',
            'permissions' => json_encode(['*'])
        ]);
        
        $this->shop->users()->attach($this->shopAdmin->id, [
            'role' => 'admin',
            'permissions' => json_encode(['*'])
        ]);
        
        $this->shop->users()->attach($this->shopMember->id, [
            'role' => 'member',
            'permissions' => json_encode(['view'])
        ]);
    }

    /** @test */
    public function it_shows_shop_dashboard_to_super_admin()
    {
        $response = $this->actingAs($this->superAdmin)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}");
        
        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Shop/Dashboard')
                ->has('organization')
                ->has('shop')
                ->has('stats')
                ->has('recentOrders')
                ->has('topProducts')
            );
    }

    /** @test */
    public function it_shows_shop_dashboard_to_shop_admin()
    {
        $response = $this->actingAs($this->shopAdmin)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}");
        
        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Shop/Dashboard')
                ->has('organization')
                ->has('shop')
                ->has('stats')
            );
    }

    /** @test */
    public function it_shows_shop_dashboard_to_shop_member_with_view_permission()
    {
        $response = $this->actingAs($this->shopMember)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}");
        
        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Shop/Dashboard')
            );
    }

    /** @test */
    public function it_denies_shop_dashboard_access_to_unauthorized_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}");
        
        $response->assertRedirect('/');
    }

    /** @test */
    public function it_denies_shop_dashboard_access_to_guests()
    {
        $response = $this->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}");
        
        $response->assertRedirect('/login');
    }

    /** @test */
    public function dashboard_returns_correct_stats_structure()
    {
        $response = $this->actingAs($this->shopAdmin)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}");

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->has('stats.total_revenue')
            ->has('stats.revenue_change')
            ->has('stats.total_orders')
            ->has('stats.orders_change')
            ->has('stats.active_products')
            ->has('stats.products_change')
            ->has('stats.total_customers')
            ->has('stats.customers_change')
            ->has('stats.pending_orders')
        );
    }

    /** @test */
    public function it_shows_products_page_to_authorized_users()
    {
        $response = $this->actingAs($this->shopAdmin)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/products");

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Shop/Products/Index')
                ->has('organization')
                ->has('shop')
                ->has('products')
            );
    }

    /** @test */
    public function it_denies_products_access_to_unauthorized_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/products");

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_shows_create_product_form_to_users_with_update_permission()
    {
        $response = $this->actingAs($this->shopAdmin)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/products/create");

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Shop/Products/Create')
                ->has('organization')
                ->has('shop')
            );
    }

    /** @test */
    public function it_denies_create_product_access_to_users_without_update_permission()
    {
        $response = $this->actingAs($this->shopMember)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/products/create");

        // This should redirect or throw 403 based on authorization logic
        $response->assertStatus(403);
    }

    /** @test */
    public function it_processes_product_creation_for_authorized_users()
    {
        $response = $this->actingAs($this->shopAdmin)
            ->post("/org/{$this->organization->slug}/shop/{$this->shop->slug}/products", [
                'name' => 'Test Product',
                'price' => 99.99
            ]);

        $response->assertRedirect("/org/{$this->organization->slug}/shop/{$this->shop->slug}/products")
            ->assertSessionHas('success', 'Product created successfully.');
    }

    /** @test */
    public function it_denies_product_creation_to_unauthorized_users()
    {
        $response = $this->actingAs($this->shopMember)
            ->post("/org/{$this->organization->slug}/shop/{$this->shop->slug}/products", [
                'name' => 'Test Product'
            ]);

        $response->assertStatus(403);
    }

    /** @test */
    public function it_shows_orders_page_to_authorized_users()
    {
        $response = $this->actingAs($this->shopAdmin)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/orders");

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Shop/Orders/Index')
                ->has('organization')
                ->has('shop')
                ->has('orders')
            );
    }

    /** @test */
    public function it_denies_orders_access_to_unauthorized_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/orders");

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_shows_customers_page_to_authorized_users()
    {
        $response = $this->actingAs($this->shopAdmin)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/customers");

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Shop/Customers/Index')
                ->has('organization')
                ->has('shop')
                ->has('customers')
            );
    }

    /** @test */
    public function it_denies_customers_access_to_unauthorized_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/customers");

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_shows_analytics_page_to_authorized_users()
    {
        $response = $this->actingAs($this->shopAdmin)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/analytics");

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Shop/Analytics')
                ->has('organization')
                ->has('shop')
            );
    }

    /** @test */
    public function it_denies_analytics_access_to_unauthorized_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/analytics");

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_shows_settings_page_to_users_with_update_permission()
    {
        $response = $this->actingAs($this->shopAdmin)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/settings");

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Shop/Settings')
                ->has('organization')
                ->has('shop')
            );
    }

    /** @test */
    public function it_denies_settings_access_to_users_without_update_permission()
    {
        $response = $this->actingAs($this->shopMember)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/settings");

        $response->assertStatus(403);
    }

    /** @test */
    public function it_denies_settings_access_to_unauthorized_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get("/org/{$this->organization->slug}/shop/{$this->shop->slug}/settings");

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_updates_shop_settings_successfully()
    {
        $settingsData = [
            'name' => 'Updated Shop Name',
            'description' => 'Updated description',
            'currency' => 'EUR',
            'timezone' => 'Europe/London',
            'type' => 'shop'
        ];

        $response = $this->actingAs($this->shopAdmin)
            ->patch("/org/{$this->organization->slug}/shop/{$this->shop->slug}/settings", $settingsData);

        $response->assertRedirect("/org/{$this->organization->slug}/shop/{$this->shop->slug}/settings")
            ->assertSessionHas('success', 'Shop settings updated successfully.');

        $this->assertDatabaseHas('shops', [
            'id' => $this->shop->id,
            'name' => 'Updated Shop Name',
            'description' => 'Updated description',
            'currency' => 'EUR',
            'timezone' => 'Europe/London',
            'type' => 'shop'
        ]);
    }

    /** @test */
    public function it_validates_required_fields_for_settings_update()
    {
        $response = $this->actingAs($this->shopAdmin)
            ->patch("/org/{$this->organization->slug}/shop/{$this->shop->slug}/settings", []);

        $response->assertSessionHasErrors(['name', 'currency', 'timezone', 'type']);
    }

    /** @test */
    public function it_validates_shop_type_for_settings_update()
    {
        $settingsData = [
            'name' => 'Test Shop',
            'currency' => 'USD',
            'timezone' => 'UTC',
            'type' => 'invalid-type'
        ];

        $response = $this->actingAs($this->shopAdmin)
            ->patch("/org/{$this->organization->slug}/shop/{$this->shop->slug}/settings", $settingsData);

        $response->assertSessionHasErrors(['type']);
    }

    /** @test */
    public function it_validates_currency_length_for_settings_update()
    {
        $settingsData = [
            'name' => 'Test Shop',
            'currency' => 'INVALID', // Too long
            'timezone' => 'UTC',
            'type' => 'shop'
        ];

        $response = $this->actingAs($this->shopAdmin)
            ->patch("/org/{$this->organization->slug}/shop/{$this->shop->slug}/settings", $settingsData);

        $response->assertSessionHasErrors(['currency']);
    }

    /** @test */
    public function it_validates_maximum_length_for_shop_name_in_settings()
    {
        $settingsData = [
            'name' => str_repeat('a', 256),
            'currency' => 'USD',
            'timezone' => 'UTC',
            'type' => 'shop'
        ];

        $response = $this->actingAs($this->shopAdmin)
            ->patch("/org/{$this->organization->slug}/shop/{$this->shop->slug}/settings", $settingsData);

        $response->assertSessionHasErrors(['name']);
    }

    /** @test */
    public function it_denies_settings_update_to_users_without_update_permission()
    {
        $settingsData = [
            'name' => 'Unauthorized Update',
            'currency' => 'USD',
            'timezone' => 'UTC',
            'type' => 'shop'
        ];

        $response = $this->actingAs($this->shopMember)
            ->patch("/org/{$this->organization->slug}/shop/{$this->shop->slug}/settings", $settingsData);

        $response->assertStatus(403);
        $this->assertDatabaseMissing('shops', ['name' => 'Unauthorized Update']);
    }

    /** @test */
    public function it_denies_settings_update_to_unauthorized_users()
    {
        $settingsData = [
            'name' => 'Unauthorized Update',
            'currency' => 'USD',
            'timezone' => 'UTC',
            'type' => 'shop'
        ];

        $response = $this->actingAs($this->regularUser)
            ->patch("/org/{$this->organization->slug}/shop/{$this->shop->slug}/settings", $settingsData);

        $response->assertRedirect('/');
        $this->assertDatabaseMissing('shops', ['name' => 'Unauthorized Update']);
    }

    /** @test */
    public function it_accepts_uuid_in_shop_url()
    {
        $response = $this->actingAs($this->shopAdmin)
            ->get("/org/{$this->organization->id}/shop/{$this->shop->id}");
        
        $response->assertOk();
    }

    /** @test */
    public function it_requires_uuid_not_slug_for_shop()
    {
        $response = $this->actingAs($this->shopAdmin)
            ->get("/org/invalid-slug/shop/another-invalid-slug");
        
        // Should fail with 500 when trying to use non-UUID as UUID
        $response->assertServerError();
    }

    /** @test */
    public function it_passes_correct_organization_and_shop_data_to_all_views()
    {
        $routes = [
            "/org/{$this->organization->slug}/shop/{$this->shop->slug}",
            "/org/{$this->organization->slug}/shop/{$this->shop->slug}/products",
            "/org/{$this->organization->slug}/shop/{$this->shop->slug}/orders",
            "/org/{$this->organization->slug}/shop/{$this->shop->slug}/customers",
            "/org/{$this->organization->slug}/shop/{$this->shop->slug}/analytics",
        ];

        foreach ($routes as $route) {
            $response = $this->actingAs($this->shopAdmin)->get($route);
            
            $response->assertInertia(fn (AssertableInertia $page) => $page
                ->where('organization.id', $this->organization->id)
                ->where('shop.id', $this->shop->id)
            );
        }
    }

    /** @test */
    public function super_admin_can_access_any_shop()
    {
        $otherOrganization = Organization::factory()->create();
        $otherShop = Shop::factory()->create(['organization_id' => $otherOrganization->id]);

        $response = $this->actingAs($this->superAdmin)
            ->get("/org/{$otherOrganization->slug}/shop/{$otherShop->slug}");

        $response->assertOk();
    }

    /** @test */
    public function org_admin_cannot_access_shops_from_other_organizations()
    {
        $otherOrganization = Organization::factory()->create();
        $otherShop = Shop::factory()->create(['organization_id' => $otherOrganization->id]);

        $response = $this->actingAs($this->orgAdmin)
            ->get("/org/{$otherOrganization->slug}/shop/{$otherShop->slug}");

        $response->assertRedirect('/');
    }
}