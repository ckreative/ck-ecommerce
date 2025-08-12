<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\Shop;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $shops = Shop::all();

        $productTemplates = [
            [
                'name' => 'Premium Wireless Headphones',
                'description' => 'High-quality noise-cancelling wireless headphones with premium sound.',
                'price' => 299.99,
                'sku_prefix' => 'WH',
                'stock_quantity' => 50,
                'category' => 'Electronics',
                'status' => 'active'
            ],
            [
                'name' => 'Organic Cotton T-Shirt',
                'description' => 'Comfortable and sustainable organic cotton t-shirt in various colors.',
                'price' => 29.99,
                'sku_prefix' => 'TS',
                'stock_quantity' => 200,
                'category' => 'Clothing',
                'status' => 'active'
            ],
            [
                'name' => 'Stainless Steel Water Bottle',
                'description' => 'Insulated stainless steel water bottle, keeps drinks cold for 24 hours.',
                'price' => 34.99,
                'sku_prefix' => 'WB',
                'stock_quantity' => 150,
                'category' => 'Accessories',
                'status' => 'active'
            ],
            [
                'name' => 'Ergonomic Office Chair',
                'description' => 'Comfortable ergonomic office chair with lumbar support.',
                'price' => 449.99,
                'sku_prefix' => 'OC',
                'stock_quantity' => 25,
                'category' => 'Furniture',
                'status' => 'active'
            ],
            [
                'name' => 'Bluetooth Speaker',
                'description' => 'Portable waterproof Bluetooth speaker with 12-hour battery life.',
                'price' => 79.99,
                'sku_prefix' => 'BS',
                'stock_quantity' => 75,
                'category' => 'Electronics',
                'status' => 'active'
            ],
            [
                'name' => 'Yoga Mat',
                'description' => 'Non-slip eco-friendly yoga mat with carrying strap.',
                'price' => 39.99,
                'sku_prefix' => 'YM',
                'stock_quantity' => 100,
                'category' => 'Sports',
                'status' => 'active'
            ],
            [
                'name' => 'Coffee Maker',
                'description' => 'Programmable coffee maker with thermal carafe.',
                'price' => 89.99,
                'sku_prefix' => 'CM',
                'stock_quantity' => 40,
                'category' => 'Appliances',
                'status' => 'active'
            ],
            [
                'name' => 'Running Shoes',
                'description' => 'Lightweight running shoes with responsive cushioning.',
                'price' => 129.99,
                'sku_prefix' => 'RS',
                'stock_quantity' => 5,
                'category' => 'Footwear',
                'status' => 'active'
            ],
            [
                'name' => 'Laptop Backpack',
                'description' => 'Water-resistant laptop backpack with USB charging port.',
                'price' => 59.99,
                'sku_prefix' => 'LB',
                'stock_quantity' => 80,
                'category' => 'Bags',
                'status' => 'active'
            ],
            [
                'name' => 'Smart Watch',
                'description' => 'Fitness tracking smart watch with heart rate monitor.',
                'price' => 199.99,
                'sku_prefix' => 'SW',
                'stock_quantity' => 0,
                'category' => 'Electronics',
                'status' => 'active'
            ],
            [
                'name' => 'Desk Lamp',
                'description' => 'LED desk lamp with adjustable brightness and color temperature.',
                'price' => 44.99,
                'sku_prefix' => 'DL',
                'stock_quantity' => 60,
                'category' => 'Lighting',
                'status' => 'inactive'
            ],
            [
                'name' => 'Wireless Mouse',
                'description' => 'Ergonomic wireless mouse with precision tracking.',
                'price' => 24.99,
                'sku_prefix' => 'WM',
                'stock_quantity' => 120,
                'category' => 'Electronics',
                'status' => 'active'
            ]
        ];

        foreach ($shops as $shop) {
            foreach ($productTemplates as $index => $template) {
                // Generate unique SKU for each shop
                $sku = $template['sku_prefix'] . '-' . strtoupper(substr($shop->id, 0, 4)) . '-' . str_pad($index + 1, 4, '0', STR_PAD_LEFT);
                
                // Determine stock status based on quantity
                $stockStatus = 'in_stock';
                if ($template['stock_quantity'] == 0) {
                    $stockStatus = 'out_of_stock';
                } elseif ($template['stock_quantity'] < 10) {
                    $stockStatus = 'low_stock';
                }

                Product::create([
                    'id' => Str::uuid(),
                    'shop_id' => $shop->id,
                    'name' => $template['name'],
                    'slug' => Str::slug($template['name'] . '-' . $shop->id),
                    'description' => $template['description'],
                    'sku' => $sku,
                    'price' => $template['price'],
                    'compare_at_price' => $template['price'] * 1.2, // 20% markup for comparison
                    'cost_per_item' => $template['price'] * 0.6, // 40% margin
                    'track_quantity' => true,
                    'quantity' => $template['stock_quantity'],
                    'allow_backorder' => false,
                    'low_stock_threshold' => 10,
                    'weight' => rand(100, 5000) / 100, // Random weight between 1 and 50
                    'weight_unit' => 'kg',
                    'status' => $template['status'],
                    'published_at' => $template['status'] === 'active' ? now() : null,
                    'meta_title' => $template['name'] . ' | ' . $shop->name,
                    'meta_description' => substr($template['description'], 0, 160),
                    'featured' => $index < 3, // First 3 products are featured
                    'digital' => in_array($template['category'], ['Electronics', 'Software']),
                    'tax_exempt' => false,
                    'tags' => json_encode([$template['category'], 'New Arrival']),
                    'options' => json_encode([
                        'color' => ['Black', 'White', 'Blue'],
                        'size' => ['S', 'M', 'L', 'XL']
                    ]),
                    'created_at' => now()->subDays(rand(1, 30)),
                    'updated_at' => now()->subDays(rand(0, 7))
                ]);
            }
        }

        $this->command->info('Products seeded successfully for all shops.');
    }
}