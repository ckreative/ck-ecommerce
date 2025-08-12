<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Design;
use App\Models\Category;
use App\Models\Organization;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Support\Str;

class EcommerceDashboardSeeder extends Seeder
{
    public function run(): void
    {
        $organization = Organization::first();
        $shop = Shop::first();
        
        if (!$organization || !$shop) {
            $this->command->error('No organization or shop found. Please run basic seeders first.');
            return;
        }

        $designer = User::firstOrCreate(
            ['email' => 'designer@example.com'],
            [
                'name' => 'Jane Designer',
                'password' => bcrypt('password')
            ]
        );

        $this->command->info('Creating categories...');
        $categories = $this->createCategories($shop->id);

        $this->command->info('Creating designs...');
        $designs = $this->createDesigns($organization->id, $designer->id);

        $this->command->info('Creating products...');
        $products = $this->createProducts($organization->id, $shop->id, $categories, $designs);

        $this->command->info('Creating customers...');
        $customers = $this->createCustomers($organization->id, $shop->id);

        $this->command->info('Creating orders...');
        $this->createOrders($organization->id, $shop->id, $customers, $products, $designs);

        $this->command->info('E-commerce dashboard seeding completed!');
    }

    private function createCategories($shopId): array
    {
        $categoriesData = [
            ['name' => 'Apparel & Accessories', 'google_category_id' => '166', 'path' => 'Apparel & Accessories'],
            ['name' => 'Electronics', 'google_category_id' => '222', 'path' => 'Electronics'],
            ['name' => 'Home & Garden', 'google_category_id' => '536', 'path' => 'Home & Garden'],
            ['name' => 'Sports & Fitness', 'google_category_id' => '499', 'path' => 'Sports & Fitness'],
            ['name' => 'Arts & Entertainment', 'google_category_id' => '8', 'path' => 'Arts & Entertainment'],
        ];

        $categories = [];
        foreach ($categoriesData as $data) {
            $slug = Str::slug($data['name']);
            $categories[] = Category::firstOrCreate(
                ['slug' => $slug, 'shop_id' => $shopId],
                [
                    'name' => $data['name'],
                    'google_category_id' => $data['google_category_id'],
                    'path' => $data['path'],
                    'imported_at' => now(),
                    'level' => 0
                ]
            );
        }

        return $categories;
    }

    private function createDesigns($organizationId, $designerId): array
    {
        $designsData = [
            [
                'name' => 'Minimalist Logo',
                'description' => 'Clean and modern minimalist logo design',
                'file_path' => 'designs/minimalist-logo.svg',
                'file_type' => 'svg',
                'file_size' => 2048,
                'mime_type' => 'image/svg+xml',
                'commission_percentage' => 15,
                'commission_type' => 'percentage',
                'status' => 'approved',
                'license_type' => 'non_exclusive',
                'approved_at' => now(),
            ],
            [
                'name' => 'Abstract Pattern',
                'description' => 'Colorful abstract pattern for textiles',
                'file_path' => 'designs/abstract-pattern.png',
                'file_type' => 'png',
                'file_size' => 5120,
                'mime_type' => 'image/png',
                'commission_percentage' => 20,
                'commission_type' => 'percentage',
                'status' => 'approved',
                'license_type' => 'exclusive',
                'approved_at' => now(),
            ],
            [
                'name' => 'Vintage Typography',
                'description' => 'Retro-style typography design',
                'file_path' => 'designs/vintage-type.jpeg',
                'file_type' => 'jpeg',
                'file_size' => 3072,
                'mime_type' => 'image/jpeg',
                'commission_percentage' => 10,
                'flat_fee' => 5,
                'commission_type' => 'both',
                'status' => 'approved',
                'license_type' => 'non_exclusive',
                'approved_at' => now(),
            ],
            [
                'name' => 'Nature Illustration',
                'description' => 'Hand-drawn nature illustration',
                'file_path' => 'designs/nature-illust.png',
                'file_type' => 'png',
                'file_size' => 4096,
                'mime_type' => 'image/png',
                'commission_percentage' => 18,
                'commission_type' => 'percentage',
                'status' => 'pending_approval',
                'license_type' => 'non_exclusive',
            ],
            [
                'name' => 'Geometric Shapes',
                'description' => 'Modern geometric shapes composition',
                'file_path' => 'designs/geometric.svg',
                'file_type' => 'svg',
                'file_size' => 1024,
                'mime_type' => 'image/svg+xml',
                'flat_fee' => 10,
                'commission_type' => 'flat',
                'status' => 'draft',
                'license_type' => 'royalty_free',
            ],
        ];

        $designs = [];
        foreach ($designsData as $data) {
            $data['organization_id'] = $organizationId;
            $data['designer_id'] = $designerId;
            $data['tags'] = ['design', 'artwork', 'creative'];
            $data['colors'] = ['#FF5733', '#33FF57', '#3357FF'];
            $designs[] = Design::create($data);
        }

        return $designs;
    }

    private function createProducts($organizationId, $shopId, $categories, $designs): array
    {
        $productsData = [
            [
                'name' => 'Premium T-Shirt',
                'description' => 'High-quality cotton t-shirt with custom design',
                'sku' => 'TSH-001',
                'price' => 29.99,
                'quantity' => 100,
                'status' => 'active',
            ],
            [
                'name' => 'Designer Hoodie',
                'description' => 'Comfortable hoodie with unique artwork',
                'sku' => 'HOD-001',
                'price' => 59.99,
                'quantity' => 50,
                'status' => 'active',
            ],
            [
                'name' => 'Canvas Print',
                'description' => 'Gallery-quality canvas print',
                'sku' => 'CNV-001',
                'price' => 89.99,
                'quantity' => 25,
                'status' => 'active',
            ],
            [
                'name' => 'Phone Case',
                'description' => 'Protective phone case with custom design',
                'sku' => 'PHC-001',
                'price' => 19.99,
                'quantity' => 200,
                'status' => 'active',
            ],
            [
                'name' => 'Tote Bag',
                'description' => 'Eco-friendly tote bag with artistic print',
                'sku' => 'BAG-001',
                'price' => 24.99,
                'quantity' => 75,
                'status' => 'draft',
            ],
            [
                'name' => 'Archived Product',
                'description' => 'This product has been archived',
                'sku' => 'ARC-001',
                'price' => 39.99,
                'quantity' => 0,
                'status' => 'archived',
            ],
        ];

        $products = [];
        foreach ($productsData as $index => $data) {
            $data['shop_id'] = $shopId;
            $data['slug'] = Str::slug($data['name']);
            $data['short_description'] = substr($data['description'], 0, 50);
            $data['compare_price'] = $data['price'] * 1.2;
            $data['cost'] = $data['price'] * 0.6;
            
            $product = Product::firstOrCreate(
                ['sku' => $data['sku']],
                $data
            );
            
            if (count($categories) > 0) {
                $product->categories()->syncWithoutDetaching([$categories[$index % count($categories)]->id]);
            }
            
            if ($index < count($designs) && $designs[$index]->status === 'approved') {
                $product->designs()->attach($designs[$index]->id, [
                    'commission_percentage' => $designs[$index]->commission_percentage,
                    'commission_type' => 'inherit',
                    'is_primary' => true,
                    'placement' => 'front',
                    'position' => 0,
                    'associated_at' => now()
                ]);
            }
            
            if ($data['status'] === 'archived') {
                $product->archive();
            }
            
            $products[] = $product;
        }

        return $products;
    }

    private function createCustomers($organizationId, $shopId): array
    {
        $customersData = [
            [
                'name' => 'John Doe',
                'email' => 'john.doe@example.com',
                'phone' => '555-0101',
                'status' => 'active',
                'customer_type' => 'individual',
                'segment' => 'vip',
                'lifetime_value' => 1500.00,
                'order_count' => 10,
            ],
            [
                'name' => 'Jane Smith',
                'email' => 'jane.smith@example.com',
                'phone' => '555-0102',
                'status' => 'active',
                'customer_type' => 'individual',
                'segment' => 'returning',
                'lifetime_value' => 500.00,
                'order_count' => 3,
            ],
            [
                'name' => 'Acme Corp',
                'email' => 'orders@acme.com',
                'phone' => '555-0103',
                'status' => 'active',
                'customer_type' => 'business',
                'segment' => 'vip',
                'lifetime_value' => 5000.00,
                'order_count' => 25,
            ],
            [
                'name' => 'Bob Wilson',
                'email' => 'bob.wilson@example.com',
                'phone' => '555-0104',
                'status' => 'active',
                'customer_type' => 'individual',
                'segment' => 'new',
                'lifetime_value' => 0,
                'order_count' => 0,
            ],
            [
                'name' => 'Alice Brown',
                'email' => 'alice.brown@example.com',
                'phone' => '555-0105',
                'status' => 'active',
                'customer_type' => 'individual',
                'segment' => 'at_risk',
                'lifetime_value' => 300.00,
                'order_count' => 2,
                'last_order_at' => now()->subMonths(7),
            ],
            [
                'name' => 'Archived Customer',
                'email' => 'archived@example.com',
                'phone' => '555-0106',
                'status' => 'archived',
                'customer_type' => 'individual',
                'segment' => 'new',
                'archived_at' => now(),
                'archived_reason' => 'Requested account deletion',
            ],
        ];

        $customers = [];
        foreach ($customersData as $data) {
            $data['organization_id'] = $organizationId;
            $data['shop_id'] = $shopId;
            $data['accepts_marketing'] = rand(0, 1);
            $data['average_order_value'] = $data['order_count'] > 0 
                ? $data['lifetime_value'] / $data['order_count'] 
                : 0;
            
            $customers[] = Customer::create($data);
        }

        return $customers;
    }

    private function createOrders($organizationId, $shopId, $customers, $products, $designs): void
    {
        $statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
        $paymentStatuses = ['pending', 'paid', 'partially_paid', 'refunded', 'failed'];
        
        foreach ($customers as $customer) {
            if ($customer->status === 'archived') continue;
            
            $orderCount = rand(1, 3);
            
            for ($i = 0; $i < $orderCount; $i++) {
                $orderData = [
                    'organization_id' => $organizationId,
                    'shop_id' => $shopId,
                    'customer_id' => $customer->id,
                    'order_number' => 'ORD-' . now()->format('Ymd') . '-' . strtoupper(Str::random(4)),
                    'status' => $statuses[array_rand($statuses)],
                    'payment_status' => $paymentStatuses[array_rand($paymentStatuses)],
                    'fulfillment_status' => 'unfulfilled',
                    'subtotal' => 0,
                    'tax_amount' => 0,
                    'shipping_amount' => 10.00,
                    'discount_amount' => 0,
                    'total_amount' => 0,
                    'commission_amount' => 0,
                    'currency' => 'USD',
                    'billing_address' => [
                        'name' => $customer->name,
                        'street' => '123 Main St',
                        'city' => 'New York',
                        'state' => 'NY',
                        'postal_code' => '10001',
                        'country' => 'US'
                    ],
                    'shipping_address' => [
                        'name' => $customer->name,
                        'street' => '123 Main St',
                        'city' => 'New York',
                        'state' => 'NY',
                        'postal_code' => '10001',
                        'country' => 'US'
                    ],
                    'payment_method' => 'credit_card',
                    'created_at' => now()->subDays(rand(1, 90))
                ];
                
                $order = Order::create($orderData);
                
                $itemCount = rand(1, 3);
                $subtotal = 0;
                $commissionTotal = 0;
                
                for ($j = 0; $j < $itemCount; $j++) {
                    $product = $products[array_rand($products)];
                    if ($product->status === 'archived') continue;
                    
                    $quantity = rand(1, 3);
                    $price = $product->price;
                    $lineTotal = $price * $quantity;
                    $subtotal += $lineTotal;
                    
                    $design = $product->designs()->first();
                    $commissionRate = 0;
                    $commissionAmount = 0;
                    
                    if ($design) {
                        $commissionRate = $design->commission_percentage;
                        $commissionAmount = $lineTotal * ($commissionRate / 100);
                        $commissionTotal += $commissionAmount;
                    }
                    
                    OrderItem::create([
                        'order_id' => $order->id,
                        'product_id' => $product->id,
                        'design_id' => $design?->id,
                        'product_name' => $product->name,
                        'product_sku' => $product->sku,
                        'quantity' => $quantity,
                        'price' => $price,
                        'line_total' => $lineTotal,
                        'commission_rate' => $commissionRate,
                        'commission_amount' => $commissionAmount,
                        'commission_status' => 'pending',
                        'fulfillment_status' => 'unfulfilled'
                    ]);
                }
                
                $taxAmount = $subtotal * 0.08;
                $totalAmount = $subtotal + $taxAmount + $order->shipping_amount - $order->discount_amount;
                
                $order->update([
                    'subtotal' => $subtotal,
                    'tax_amount' => $taxAmount,
                    'total_amount' => $totalAmount,
                    'commission_amount' => $commissionTotal
                ]);
                
                if ($order->status === 'delivered') {
                    $order->markAsDelivered();
                } elseif ($order->status === 'shipped') {
                    $order->markAsShipped('TRACK-' . Str::random(10));
                }
                
                if (rand(0, 1)) {
                    $order->markAsReviewed();
                }
            }
        }
    }
}