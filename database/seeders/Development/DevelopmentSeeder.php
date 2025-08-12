<?php

namespace Database\Seeders\Development;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Organization;
use App\Models\Shop;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DevelopmentSeeder extends Seeder
{
    /**
     * Run the database seeds for development environment.
     */
    public function run(): void
    {
        $this->command->info('Seeding development data...');

        DB::transaction(function () {
            $this->seedSuperAdmin();
            $this->seedDemoOrganization();
            $this->seedTestOrganizations();
        });

        $this->command->info('Development seeding completed!');
    }

    /**
     * Seed super admin user
     */
    private function seedSuperAdmin(): void
    {
        $this->command->info('Creating super admin...');

        $superAdmin = User::factory()->create([
            'name' => 'Super Admin',
            'email' => 'admin@example.com',
            'password' => Hash::make('password'),
            'email_verified_at' => now(),
        ]);

        // Add super admin role/permissions here when implemented
        $this->command->info('Super admin created: admin@example.com / password');
    }

    /**
     * Seed demo organization with complete data
     */
    private function seedDemoOrganization(): void
    {
        $this->command->info('Creating demo organization...');

        // Create demo organization
        $demoOrg = Organization::factory()->create([
            'name' => 'Demo Corporation',
            'slug' => 'demo-corp',
            'domain' => 'demo.example.com',
            'settings' => [
                'timezone' => 'America/New_York',
                'currency' => 'USD',
                'language' => 'en',
                'date_format' => 'Y-m-d',
                'time_format' => 'H:i',
                'tax_enabled' => true,
                'tax_rate' => 8.5,
                'shipping_enabled' => true,
            ],
            'is_active' => true,
        ]);

        // Create organization owner
        $owner = User::factory()->create([
            'name' => 'John Demo',
            'email' => 'demo@example.com',
            'password' => Hash::make('password'),
            'email_verified_at' => now(),
        ]);

        // Create organization staff
        $manager = User::factory()->create([
            'name' => 'Jane Manager',
            'email' => 'manager@demo.com',
            'password' => Hash::make('password'),
            'email_verified_at' => now(),
        ]);

        $staff = User::factory()->count(3)->create([
            'password' => Hash::make('password'),
            'email_verified_at' => now(),
        ]);

        // Attach users to organization with roles
        $demoOrg->users()->attach($owner->id, [
            'role' => 'owner',
            'permissions' => json_encode(['*']),
        ]);

        $demoOrg->users()->attach($manager->id, [
            'role' => 'manager',
            'permissions' => json_encode(['shops.*', 'products.*', 'orders.*']),
        ]);

        foreach ($staff as $member) {
            $demoOrg->users()->attach($member->id, [
                'role' => 'staff',
                'permissions' => json_encode(['products.view', 'orders.view']),
            ]);
        }

        // Create demo shops
        $mainShop = Shop::factory()->create([
            'organization_id' => $demoOrg->id,
            'name' => 'Demo Main Store',
            'slug' => 'demo-main',
            'domain' => 'shop.demo.com',
            'settings' => [
                'theme' => 'default',
                'logo' => '/demo/logo.png',
                'favicon' => '/demo/favicon.ico',
                'social_links' => [
                    'facebook' => 'https://facebook.com/democorp',
                    'twitter' => 'https://twitter.com/democorp',
                    'instagram' => 'https://instagram.com/democorp',
                ],
                'business_hours' => [
                    'monday' => ['open' => '09:00', 'close' => '18:00'],
                    'tuesday' => ['open' => '09:00', 'close' => '18:00'],
                    'wednesday' => ['open' => '09:00', 'close' => '18:00'],
                    'thursday' => ['open' => '09:00', 'close' => '20:00'],
                    'friday' => ['open' => '09:00', 'close' => '20:00'],
                    'saturday' => ['open' => '10:00', 'close' => '16:00'],
                    'sunday' => 'closed',
                ],
            ],
            'is_active' => true,
        ]);

        $outletShop = Shop::factory()->create([
            'organization_id' => $demoOrg->id,
            'name' => 'Demo Outlet Store',
            'slug' => 'demo-outlet',
            'domain' => 'outlet.demo.com',
            'is_active' => true,
        ]);

        $this->command->info('Demo organization created with shops and users');
        $this->command->info('Login: demo@example.com / password');
    }

    /**
     * Seed test organizations with varying data
     */
    private function seedTestOrganizations(): void
    {
        $this->command->info('Creating test organizations...');

        // Small organization
        $smallOrg = Organization::factory()->create([
            'name' => 'Small Business Inc',
            'slug' => 'small-biz',
        ]);

        Shop::factory()->count(1)->create([
            'organization_id' => $smallOrg->id,
        ]);

        User::factory()->count(2)->create()->each(function ($user) use ($smallOrg) {
            $smallOrg->users()->attach($user->id, [
                'role' => 'staff',
                'permissions' => json_encode(['products.*']),
            ]);
        });

        // Medium organization
        $mediumOrg = Organization::factory()->create([
            'name' => 'Medium Retail Group',
            'slug' => 'medium-retail',
        ]);

        Shop::factory()->count(3)->create([
            'organization_id' => $mediumOrg->id,
        ]);

        User::factory()->count(8)->create()->each(function ($user, $index) use ($mediumOrg) {
            $role = $index === 0 ? 'owner' : ($index <= 2 ? 'manager' : 'staff');
            $mediumOrg->users()->attach($user->id, [
                'role' => $role,
                'permissions' => json_encode($this->getPermissionsByRole($role)),
            ]);
        });

        // Large organization
        $largeOrg = Organization::factory()->create([
            'name' => 'Enterprise Commerce Corp',
            'slug' => 'enterprise-corp',
        ]);

        Shop::factory()->count(10)->create([
            'organization_id' => $largeOrg->id,
        ])->each(function ($shop) {
            // Each shop could have categories and products
            // We'll add those when we create their seeders
        });

        User::factory()->count(25)->create()->each(function ($user, $index) use ($largeOrg) {
            $role = $index === 0 ? 'owner' : 
                   ($index <= 3 ? 'admin' : 
                   ($index <= 10 ? 'manager' : 'staff'));
            
            $largeOrg->users()->attach($user->id, [
                'role' => $role,
                'permissions' => json_encode($this->getPermissionsByRole($role)),
            ]);
        });

        // Inactive organization (for testing filters)
        $inactiveOrg = Organization::factory()->create([
            'name' => 'Defunct Business',
            'slug' => 'defunct-biz',
            'is_active' => false,
        ]);

        Shop::factory()->count(2)->create([
            'organization_id' => $inactiveOrg->id,
            'is_active' => false,
        ]);

        $this->command->info('Test organizations created');
    }

    /**
     * Get permissions array by role
     */
    private function getPermissionsByRole(string $role): array
    {
        return match ($role) {
            'owner' => ['*'],
            'admin' => ['organizations.*', 'shops.*', 'users.*', 'products.*', 'orders.*'],
            'manager' => ['shops.view', 'shops.update', 'products.*', 'orders.*', 'users.view'],
            'staff' => ['products.view', 'products.update', 'orders.view', 'orders.update'],
            default => ['dashboard.view'],
        };
    }
}