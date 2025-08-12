<?php

namespace Database\Factories;

use App\Models\Organization;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Shop>
 */
class ShopFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->words(2, true) . ' Shop';
        
        return [
            'organization_id' => Organization::factory(),
            'name' => $name,
            'slug' => Str::slug($name) . '-' . fake()->unique()->randomNumber(4),
            'type' => fake()->randomElement(['shop', 'mini-shop']),
            'description' => fake()->paragraph(),
            'settings' => [
                'payment_methods' => ['stripe', 'paypal'],
                'shipping_enabled' => true,
                'inventory_tracking' => true,
                'tax_inclusive' => false,
            ],
            'logo' => null,
            'currency' => fake()->randomElement(['USD', 'EUR', 'GBP', 'CAD']),
            'timezone' => fake()->timezone(),
            'is_active' => true,
        ];
    }

    /**
     * Indicate that the shop is a mini-shop.
     */
    public function miniShop(): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => 'mini-shop',
        ]);
    }

    /**
     * Indicate that the shop is inactive.
     */
    public function inactive(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_active' => false,
        ]);
    }

    /**
     * Indicate that the shop has a logo.
     */
    public function withLogo(): static
    {
        return $this->state(fn (array $attributes) => [
            'logo' => fake()->imageUrl(200, 200, 'business'),
        ]);
    }

    /**
     * Set custom settings for the shop.
     */
    public function withSettings(array $settings): static
    {
        return $this->state(fn (array $attributes) => [
            'settings' => array_merge($attributes['settings'], $settings),
        ]);
    }

    /**
     * Create a shop for a specific organization.
     */
    public function forOrganization(Organization $organization): static
    {
        return $this->state(fn (array $attributes) => [
            'organization_id' => $organization->id,
        ]);
    }
}