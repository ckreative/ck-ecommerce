<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Permission;
use App\Models\Role;
use Illuminate\Support\Str;

class PermissionsSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
        {
                "name": "products.view",
                "resource": "products",
                "action": "view",
                "display_name": "View Products",
                "description": "Can view products"
        },
        {
                "name": "products.create",
                "resource": "products",
                "action": "create",
                "display_name": "Create Products",
                "description": "Can create products"
        },
        {
                "name": "products.update",
                "resource": "products",
                "action": "update",
                "display_name": "Update Products",
                "description": "Can update products"
        },
        {
                "name": "products.delete",
                "resource": "products",
                "action": "delete",
                "display_name": "Delete Products",
                "description": "Can delete products"
        },
        {
                "name": "products.archive",
                "resource": "products",
                "action": "archive",
                "display_name": "Archive Products",
                "description": "Can archive products"
        },
        {
                "name": "orders.view",
                "resource": "orders",
                "action": "view",
                "display_name": "View Orders",
                "description": "Can view orders"
        },
        {
                "name": "orders.create",
                "resource": "orders",
                "action": "create",
                "display_name": "Create Orders",
                "description": "Can create orders"
        },
        {
                "name": "orders.update",
                "resource": "orders",
                "action": "update",
                "display_name": "Update Orders",
                "description": "Can update orders"
        },
        {
                "name": "orders.delete",
                "resource": "orders",
                "action": "delete",
                "display_name": "Delete Orders",
                "description": "Can delete orders"
        },
        {
                "name": "orders.archive",
                "resource": "orders",
                "action": "archive",
                "display_name": "Archive Orders",
                "description": "Can archive orders"
        },
        {
                "name": "orders.review",
                "resource": "orders",
                "action": "review",
                "display_name": "Review Orders",
                "description": "Can review and approve orders"
        },
        {
                "name": "customers.view",
                "resource": "customers",
                "action": "view",
                "display_name": "View Customers",
                "description": "Can view customers"
        },
        {
                "name": "customers.create",
                "resource": "customers",
                "action": "create",
                "display_name": "Create Customers",
                "description": "Can create customers"
        },
        {
                "name": "customers.update",
                "resource": "customers",
                "action": "update",
                "display_name": "Update Customers",
                "description": "Can update customers"
        },
        {
                "name": "customers.delete",
                "resource": "customers",
                "action": "delete",
                "display_name": "Delete Customers",
                "description": "Can delete customers"
        },
        {
                "name": "customers.archive",
                "resource": "customers",
                "action": "archive",
                "display_name": "Archive Customers",
                "description": "Can archive customers"
        },
        {
                "name": "categories.view",
                "resource": "categories",
                "action": "view",
                "display_name": "View Categories",
                "description": "Can view categories"
        },
        {
                "name": "categories.create",
                "resource": "categories",
                "action": "create",
                "display_name": "Create Categories",
                "description": "Can create categories"
        },
        {
                "name": "categories.update",
                "resource": "categories",
                "action": "update",
                "display_name": "Update Categories",
                "description": "Can update categories"
        },
        {
                "name": "categories.delete",
                "resource": "categories",
                "action": "delete",
                "display_name": "Delete Categories",
                "description": "Can delete categories"
        },
        {
                "name": "categories.archive",
                "resource": "categories",
                "action": "archive",
                "display_name": "Archive Categories",
                "description": "Can archive categories"
        },
        {
                "name": "designs.view",
                "resource": "designs",
                "action": "view",
                "display_name": "View Designs",
                "description": "Can view designs"
        },
        {
                "name": "designs.create",
                "resource": "designs",
                "action": "create",
                "display_name": "Create Designs",
                "description": "Can create designs"
        },
        {
                "name": "designs.update",
                "resource": "designs",
                "action": "update",
                "display_name": "Update Designs",
                "description": "Can update designs"
        },
        {
                "name": "designs.delete",
                "resource": "designs",
                "action": "delete",
                "display_name": "Delete Designs",
                "description": "Can delete designs"
        },
        {
                "name": "designs.archive",
                "resource": "designs",
                "action": "archive",
                "display_name": "Archive Designs",
                "description": "Can archive designs"
        }
];
        
        foreach ($permissions as $permission) {
            Permission::create([
                'id' => Str::uuid(),
                ...$permission
            ]);
        }
        
        // Create default roles
        $adminRole = Role::create([
            'id' => Str::uuid(),
            'name' => 'administrator',
            'display_name' => 'Administrator',
            'description' => 'Full system access'
        ]);
        
        $designerRole = Role::create([
            'id' => Str::uuid(),
            'name' => 'designer',
            'display_name' => 'Designer',
            'description' => 'Design management access'
        ]);
        
        // Assign permissions to roles
        $adminRole->permissions()->attach(
            Permission::all()->pluck('id')
        );
        
        $designerRole->permissions()->attach(
            Permission::whereIn('resource', ['designs', 'products'])
                ->whereIn('action', ['view', 'create', 'update'])
                ->pluck('id')
        );
    }
}