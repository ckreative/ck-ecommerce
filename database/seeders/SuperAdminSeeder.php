<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Organization;
use App\Models\Shop;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Create super admin user
        $superAdmin = User::create([
            'name' => 'Super Admin',
            'email' => 'admin@example.com',
            'password' => Hash::make('password'),
            'is_super_admin' => true,
            'email_verified_at' => now(),
        ]);

        // Create a demo organization
        $organization = Organization::create([
            'name' => 'Demo Organization',
            'slug' => 'demo-org',
            'description' => 'A demonstration organization for testing',
        ]);

        // Attach super admin to the organization
        $organization->users()->attach($superAdmin->id, [
            'id' => \Illuminate\Support\Str::uuid(),
            'role' => 'owner',
            'permissions' => json_encode(['*']),
        ]);

        // Create demo shops
        $shop1 = Shop::create([
            'organization_id' => $organization->id,
            'name' => 'Main Shop',
            'slug' => 'main-shop',
            'type' => 'shop',
            'description' => 'The main shop for the organization',
            'currency' => 'USD',
            'timezone' => 'America/New_York',
        ]);

        $shop2 = Shop::create([
            'organization_id' => $organization->id,
            'name' => 'Pop-up Store',
            'slug' => 'popup-store',
            'type' => 'mini-shop',
            'description' => 'A mini shop for special events',
            'currency' => 'USD',
            'timezone' => 'America/New_York',
        ]);

        // Attach super admin to shops
        $shop1->users()->attach($superAdmin->id, [
            'id' => \Illuminate\Support\Str::uuid(),
            'role' => 'manager',
            'permissions' => json_encode(['*']),
        ]);

        $shop2->users()->attach($superAdmin->id, [
            'id' => \Illuminate\Support\Str::uuid(),
            'role' => 'manager',
            'permissions' => json_encode(['*']),
        ]);

        $this->command->info('Super Admin user created:');
        $this->command->info('Email: admin@example.com');
        $this->command->info('Password: password');
    }
}