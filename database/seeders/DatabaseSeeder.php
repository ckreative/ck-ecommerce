<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\App;
use Database\Seeders\Development\DevelopmentSeeder;
use Database\Seeders\Production\ProductionSeeder;
use Database\Seeders\Testing\TestingSeeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->command->info('Starting database seeding...');
        $this->command->info('Environment: ' . App::environment());

        // Always run super admin seeder
        $this->call(SuperAdminSeeder::class);

        // Environment-specific seeding
        match (App::environment()) {
            'production' => $this->runProduction(),
            'testing' => $this->runTesting(),
            'local', 'development' => $this->runDevelopment(),
            default => $this->runDevelopment(),
        };

        $this->command->info('Database seeding completed!');
    }

    /**
     * Run production seeders
     */
    private function runProduction(): void
    {
        if (class_exists(ProductionSeeder::class)) {
            $this->call(ProductionSeeder::class);
        } else {
            $this->command->warn('ProductionSeeder not found. Skipping production data.');
        }
    }

    /**
     * Run testing seeders
     */
    private function runTesting(): void
    {
        if (class_exists(TestingSeeder::class)) {
            $this->call(TestingSeeder::class);
        } else {
            // Fallback to minimal test data
            $this->command->info('Creating minimal test data...');
            \App\Models\User::factory()->create([
                'email' => 'test@example.com',
                'password' => bcrypt('password'),
            ]);
        }
    }

    /**
     * Run development seeders
     */
    private function runDevelopment(): void
    {
        if (class_exists(DevelopmentSeeder::class)) {
            $this->call(DevelopmentSeeder::class);
        } else {
            $this->command->warn('DevelopmentSeeder not found. Creating basic development data...');
            
            // Fallback to basic development data
            $user = \App\Models\User::factory()->create([
                'name' => 'Dev User',
                'email' => 'dev@example.com',
                'password' => bcrypt('password'),
            ]);

            $org = \App\Models\Organization::factory()->create([
                'name' => 'Development Organization',
                'slug' => 'dev-org',
            ]);

            \App\Models\Shop::factory()->count(2)->create([
                'organization_id' => $org->id,
            ]);

            $this->command->info('Basic development data created.');
            $this->command->info('Login: dev@example.com / password');
        }
    }
}
