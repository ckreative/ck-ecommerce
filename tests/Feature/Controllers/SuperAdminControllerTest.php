<?php

namespace Tests\Feature\Controllers;

use Tests\TestCase;
use App\Models\User;
use App\Models\Organization;
use App\Models\Shop;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;

class SuperAdminControllerTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $regularUser;

    protected function setUp(): void
    {
        parent::setUp();
        
        $this->superAdmin = User::factory()->create(['is_super_admin' => true]);
        $this->regularUser = User::factory()->create(['is_super_admin' => false]);
    }

    /** @test */
    public function it_shows_dashboard_to_super_admin()
    {
        // Create test data
        $organizations = Organization::factory()->count(3)->create();
        Shop::factory()->count(2)->create(['organization_id' => $organizations->first()->id]);
        
        $response = $this->actingAs($this->superAdmin)
            ->get('/super-admin');

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('SuperAdmin/Dashboard')
                ->has('organizations')
                ->has('stats')
                ->has('stats.total_organizations')
                ->has('stats.total_shops')
                ->has('stats.total_users')
            );
    }

    /** @test */
    public function it_denies_dashboard_access_to_regular_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get('/super-admin');

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_denies_dashboard_access_to_guests()
    {
        $response = $this->get('/super-admin');

        $response->assertRedirect('/login');
    }

    /** @test */
    public function it_returns_latest_organizations_with_shop_counts_on_dashboard()
    {
        $org1 = Organization::factory()->create();
        $org2 = Organization::factory()->create();
        Shop::factory()->count(3)->create(['organization_id' => $org1->id]);
        Shop::factory()->count(1)->create(['organization_id' => $org2->id]);

        $response = $this->actingAs($this->superAdmin)
            ->get('/super-admin');

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->where('organizations', function ($organizations) {
                $this->assertCount(2, $organizations);
                $this->assertEquals(3, $organizations[0]['shops_count']);
                $this->assertEquals(1, $organizations[1]['shops_count']);
                return true;
            })
        );
    }

    /** @test */
    public function it_shows_organizations_index_to_super_admin()
    {
        Organization::factory()->count(5)->create();

        $response = $this->actingAs($this->superAdmin)
            ->get('/super-admin/organizations');

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('SuperAdmin/Organizations/Index')
                ->has('organizations')
            );
    }

    /** @test */
    public function it_paginates_organizations_correctly()
    {
        Organization::factory()->count(15)->create();

        $response = $this->actingAs($this->superAdmin)
            ->get('/super-admin/organizations');

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->has('organizations.data', 12) // Default pagination is 12
            ->has('organizations.links')
            ->has('organizations.meta')
        );
    }

    /** @test */
    public function it_denies_organizations_access_to_regular_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get('/super-admin/organizations');

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_shows_create_organization_form_to_super_admin()
    {
        $response = $this->actingAs($this->superAdmin)
            ->get('/super-admin/organizations/create');

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('SuperAdmin/Organizations/Create')
            );
    }

    /** @test */
    public function it_denies_create_organization_access_to_regular_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get('/super-admin/organizations/create');

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_creates_new_organization_successfully()
    {
        $organizationData = [
            'name' => 'Test Organization',
            'slug' => 'test-organization',
            'domain' => 'test.example.com',
            'description' => 'A test organization',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->post('/super-admin/organizations', $organizationData);

        $response->assertRedirect('/super-admin/organizations')
            ->assertSessionHas('success', 'Organization created successfully.');

        $this->assertDatabaseHas('organizations', [
            'name' => 'Test Organization',
            'slug' => 'test-organization',
            'domain' => 'test.example.com',
            'description' => 'A test organization',
        ]);
    }

    /** @test */
    public function it_validates_required_fields_for_organization_creation()
    {
        $response = $this->actingAs($this->superAdmin)
            ->post('/super-admin/organizations', []);

        $response->assertSessionHasErrors(['name', 'slug']);
    }

    /** @test */
    public function it_validates_unique_slug_for_organization_creation()
    {
        $existingOrg = Organization::factory()->create(['slug' => 'existing-slug']);

        $response = $this->actingAs($this->superAdmin)
            ->post('/super-admin/organizations', [
                'name' => 'Test Organization',
                'slug' => 'existing-slug',
            ]);

        $response->assertSessionHasErrors(['slug']);
    }

    /** @test */
    public function it_validates_unique_domain_for_organization_creation()
    {
        $existingOrg = Organization::factory()->create(['domain' => 'existing.example.com']);

        $response = $this->actingAs($this->superAdmin)
            ->post('/super-admin/organizations', [
                'name' => 'Test Organization',
                'slug' => 'test-organization',
                'domain' => 'existing.example.com',
            ]);

        $response->assertSessionHasErrors(['domain']);
    }

    /** @test */
    public function it_validates_maximum_length_for_organization_fields()
    {
        $response = $this->actingAs($this->superAdmin)
            ->post('/super-admin/organizations', [
                'name' => str_repeat('a', 256),
                'slug' => str_repeat('b', 256),
                'domain' => str_repeat('c', 256),
            ]);

        $response->assertSessionHasErrors(['name', 'slug', 'domain']);
    }

    /** @test */
    public function it_denies_organization_creation_to_regular_users()
    {
        $organizationData = [
            'name' => 'Test Organization',
            'slug' => 'test-organization',
        ];

        $response = $this->actingAs($this->regularUser)
            ->post('/super-admin/organizations', $organizationData);

        $response->assertRedirect('/');
        $this->assertDatabaseMissing('organizations', ['name' => 'Test Organization']);
    }

    /** @test */
    public function it_shows_users_index_to_super_admin()
    {
        User::factory()->count(5)->create();

        $response = $this->actingAs($this->superAdmin)
            ->get('/super-admin/users');

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('SuperAdmin/Users/Index')
                ->has('users')
            );
    }

    /** @test */
    public function it_paginates_users_correctly()
    {
        User::factory()->count(25)->create();

        $response = $this->actingAs($this->superAdmin)
            ->get('/super-admin/users');

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->has('users.data', 20) // Default pagination is 20
            ->has('users.links')
            ->has('users.meta')
        );
    }

    /** @test */
    public function it_orders_users_by_creation_date_desc()
    {
        $olderUser = User::factory()->create(['created_at' => now()->subDays(2)]);
        $newerUser = User::factory()->create(['created_at' => now()->subDays(1)]);

        $response = $this->actingAs($this->superAdmin)
            ->get('/super-admin/users');

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->where('users.data.0.id', $newerUser->id)
        );
    }

    /** @test */
    public function it_denies_users_access_to_regular_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get('/super-admin/users');

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_shows_analytics_page_to_super_admin()
    {
        $response = $this->actingAs($this->superAdmin)
            ->get('/super-admin/analytics');

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('SuperAdmin/Analytics')
                ->has('data')
            );
    }

    /** @test */
    public function it_denies_analytics_access_to_regular_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get('/super-admin/analytics');

        $response->assertRedirect('/');
    }

    /** @test */
    public function it_shows_settings_page_to_super_admin()
    {
        $response = $this->actingAs($this->superAdmin)
            ->get('/super-admin/settings');

        $response->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('SuperAdmin/Settings')
                ->has('settings')
            );
    }

    /** @test */
    public function it_denies_settings_access_to_regular_users()
    {
        $response = $this->actingAs($this->regularUser)
            ->get('/super-admin/settings');

        $response->assertRedirect('/');
    }

    /** @test */
    public function dashboard_stats_are_calculated_correctly()
    {
        // Create specific counts for testing
        Organization::factory()->count(5)->create();
        Shop::factory()->count(8)->create();
        User::factory()->count(12)->create();

        $response = $this->actingAs($this->superAdmin)
            ->get('/super-admin');

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->where('stats.total_organizations', 5)
            ->where('stats.total_shops', 8)
            ->where('stats.total_users', 14) // 12 created + 2 from setUp
        );
    }

    /** @test */
    public function dashboard_limits_organizations_to_six()
    {
        Organization::factory()->count(10)->create();

        $response = $this->actingAs($this->superAdmin)
            ->get('/super-admin');

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->has('organizations', 6)
        );
    }
}