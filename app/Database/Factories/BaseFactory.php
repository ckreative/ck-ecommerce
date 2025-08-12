<?php

namespace App\Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;
use Faker\Generator as Faker;

abstract class BaseFactory extends Factory
{
    /**
     * Generate a UUID for the model
     */
    protected function generateUuid(): string
    {
        return (string) Str::uuid();
    }

    /**
     * Generate a unique slug from a name
     */
    protected function generateSlug(string $name = null): string
    {
        $name = $name ?: $this->faker->words(3, true);
        $slug = Str::slug($name);
        
        // Ensure uniqueness by appending random string if needed
        return $slug . '-' . $this->faker->unique()->randomNumber(4);
    }

    /**
     * Generate realistic company data
     */
    protected function generateCompanyData(): array
    {
        $company = $this->faker->company();
        $domain = Str::slug($company) . '.' . $this->faker->tld();
        
        return [
            'name' => $company,
            'slug' => $this->generateSlug($company),
            'email' => 'contact@' . $domain,
            'website' => 'https://' . $domain,
            'phone' => $this->faker->phoneNumber(),
            'description' => $this->faker->paragraph(3),
        ];
    }

    /**
     * Generate realistic address data
     */
    protected function generateAddressData(): array
    {
        return [
            'address' => $this->faker->streetAddress(),
            'city' => $this->faker->city(),
            'state' => $this->faker->state(),
            'country' => $this->faker->country(),
            'postal_code' => $this->faker->postcode(),
            'latitude' => $this->faker->latitude(),
            'longitude' => $this->faker->longitude(),
        ];
    }

    /**
     * Generate realistic settings JSON
     */
    protected function generateSettings(array $defaults = []): array
    {
        return array_merge([
            'timezone' => $this->faker->timezone(),
            'currency' => $this->faker->randomElement(['USD', 'EUR', 'GBP', 'CAD', 'AUD']),
            'language' => $this->faker->randomElement(['en', 'es', 'fr', 'de', 'pt']),
            'date_format' => $this->faker->randomElement(['Y-m-d', 'd/m/Y', 'm/d/Y']),
            'time_format' => $this->faker->randomElement(['H:i', 'h:i A']),
        ], $defaults);
    }

    /**
     * Generate realistic metadata JSON
     */
    protected function generateMetadata(array $defaults = []): array
    {
        return array_merge([
            'created_via' => 'factory',
            'source' => $this->faker->randomElement(['web', 'api', 'import', 'manual']),
            'tags' => $this->faker->words(3),
            'notes' => $this->faker->sentence(),
        ], $defaults);
    }

    /**
     * Generate a realistic price
     */
    protected function generatePrice(float $min = 10, float $max = 1000): float
    {
        return round($this->faker->randomFloat(2, $min, $max), 2);
    }

    /**
     * Generate a realistic percentage
     */
    protected function generatePercentage(float $min = 0, float $max = 100): float
    {
        return round($this->faker->randomFloat(2, $min, $max), 2);
    }

    /**
     * Generate business hours
     */
    protected function generateBusinessHours(): array
    {
        $days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        $hours = [];
        
        foreach ($days as $day) {
            if ($day === 'sunday' && $this->faker->boolean(70)) {
                $hours[$day] = 'closed';
            } else {
                $hours[$day] = [
                    'open' => $this->faker->randomElement(['08:00', '09:00', '10:00']),
                    'close' => $this->faker->randomElement(['17:00', '18:00', '19:00', '20:00']),
                ];
            }
        }
        
        return $hours;
    }

    /**
     * Generate social media links
     */
    protected function generateSocialMedia(): array
    {
        $username = $this->faker->userName();
        
        return [
            'facebook' => 'https://facebook.com/' . $username,
            'twitter' => 'https://twitter.com/' . $username,
            'instagram' => 'https://instagram.com/' . $username,
            'linkedin' => 'https://linkedin.com/company/' . $username,
            'youtube' => 'https://youtube.com/@' . $username,
        ];
    }

    /**
     * Generate realistic dates
     */
    protected function generateDates(): array
    {
        $createdAt = $this->faker->dateTimeBetween('-2 years', 'now');
        $updatedAt = $this->faker->dateTimeBetween($createdAt, 'now');
        
        return [
            'created_at' => $createdAt,
            'updated_at' => $updatedAt,
        ];
    }

    /**
     * Generate realistic status
     */
    protected function generateStatus(): string
    {
        return $this->faker->randomElement(['active', 'inactive', 'pending', 'suspended']);
    }

    /**
     * Generate realistic boolean with weighted probability
     */
    protected function weightedBoolean(int $trueWeight = 70): bool
    {
        return $this->faker->boolean($trueWeight);
    }

    /**
     * State for soft deleted records
     */
    public function trashed(): static
    {
        return $this->state(fn (array $attributes) => [
            'deleted_at' => $this->faker->dateTimeBetween('-1 year', 'now'),
        ]);
    }

    /**
     * State for inactive records
     */
    public function inactive(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_active' => false,
            'status' => 'inactive',
        ]);
    }

    /**
     * State for records created in the past
     */
    public function old(): static
    {
        return $this->state(fn (array $attributes) => [
            'created_at' => $this->faker->dateTimeBetween('-5 years', '-2 years'),
            'updated_at' => $this->faker->dateTimeBetween('-2 years', '-1 year'),
        ]);
    }

    /**
     * State for records created recently
     */
    public function recent(): static
    {
        return $this->state(fn (array $attributes) => [
            'created_at' => $this->faker->dateTimeBetween('-7 days', 'now'),
            'updated_at' => $this->faker->dateTimeBetween('-3 days', 'now'),
        ]);
    }

    /**
     * Create multiple records with relationships
     */
    public function withRelationships(array $relationships): static
    {
        return $this->afterCreating(function ($model) use ($relationships) {
            foreach ($relationships as $relation => $config) {
                if (is_int($config)) {
                    // Simple count
                    $model->$relation()->saveMany(
                        $model->$relation()->getRelated()::factory()->count($config)->make()
                    );
                } elseif (is_callable($config)) {
                    // Custom callback
                    $config($model);
                } elseif (is_array($config)) {
                    // Detailed configuration
                    $factory = $model->$relation()->getRelated()::factory();
                    
                    if (isset($config['count'])) {
                        $factory = $factory->count($config['count']);
                    }
                    
                    if (isset($config['state'])) {
                        $factory = $factory->state($config['state']);
                    }
                    
                    $model->$relation()->saveMany($factory->make());
                }
            }
        });
    }

    /**
     * Ensure unique constraint is satisfied
     */
    protected function ensureUnique(string $field, callable $generator, int $maxAttempts = 10): mixed
    {
        $modelClass = $this->modelName();
        $attempts = 0;
        
        do {
            $value = $generator();
            $exists = $modelClass::where($field, $value)->exists();
            $attempts++;
        } while ($exists && $attempts < $maxAttempts);
        
        if ($exists) {
            // If still not unique, append a random string
            $value .= '-' . Str::random(4);
        }
        
        return $value;
    }

    /**
     * Generate realistic file paths
     */
    protected function generateFilePath(string $type = 'document'): string
    {
        $extensions = [
            'document' => ['pdf', 'doc', 'docx', 'txt'],
            'image' => ['jpg', 'png', 'gif', 'webp'],
            'video' => ['mp4', 'avi', 'mov', 'webm'],
            'audio' => ['mp3', 'wav', 'ogg', 'flac'],
        ];
        
        $extension = $this->faker->randomElement($extensions[$type] ?? ['bin']);
        $filename = $this->faker->slug() . '.' . $extension;
        
        return "uploads/{$type}s/" . date('Y/m/') . $filename;
    }

    /**
     * Generate realistic image URL
     */
    protected function generateImageUrl(int $width = 640, int $height = 480, string $category = 'business'): string
    {
        return "https://picsum.photos/{$width}/{$height}?random=" . $this->faker->uuid();
    }
}