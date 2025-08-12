<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SuperAdminController;
use App\Http\Controllers\OrganizationController;
use App\Http\Controllers\ShopController;
use App\Http\Controllers\Shop\EcommerceDashboardController;
use App\Http\Controllers\ShopProductController;
use App\Http\Controllers\Shop\OrderController as ShopOrderController;
use App\Http\Controllers\Shop\CustomerController as ShopCustomerController;
use App\Http\Controllers\Shop\CategoryController as ShopCategoryController;
use App\Http\Controllers\Shop\DesignController as ShopDesignController;
use App\Http\Middleware\EnsureUserIsSuperAdmin;
use App\Http\Middleware\EnsureUserHasOrganizationAccess;
use App\Http\Middleware\EnsureUserHasShopAccess;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| contains the "web" middleware group. Now create something great!
|
*/

Route::get('/', function () {
    // If user is already authenticated, redirect to dashboard
    if (auth()->check()) {
        return redirect()->route('dashboard');
    }
    
    // Otherwise, redirect to login page
    return redirect()->route('login');
});

Route::get('/dashboard', function () {
    // Redirect to appropriate dashboard based on user role
    if (auth()->user()->is_super_admin) {
        return redirect()->route('super-admin.dashboard');
    }
    
    // Get user's first organization
    $organization = auth()->user()->organizations()->first();
    if ($organization) {
        return redirect()->route('organization.dashboard', $organization->id);
    }
    
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

// Super Admin Routes
Route::middleware(['auth', EnsureUserIsSuperAdmin::class])->prefix('super-admin')->group(function () {
    Route::get('/', [SuperAdminController::class, 'index'])->name('super-admin.dashboard');
    
    // Organizations Management
    Route::get('/organizations', [SuperAdminController::class, 'organizations'])->name('super-admin.organizations');
    Route::get('/organizations/create', [SuperAdminController::class, 'createOrganization'])->name('super-admin.organizations.create');
    Route::post('/organizations', [SuperAdminController::class, 'storeOrganization'])->name('super-admin.organizations.store');
    Route::get('/organizations/{organization}/edit', [SuperAdminController::class, 'editOrganization'])->name('super-admin.organizations.edit');
    Route::patch('/organizations/{organization}', [SuperAdminController::class, 'updateOrganization'])->name('super-admin.organizations.update');
    Route::delete('/organizations/{organization}', [SuperAdminController::class, 'destroyOrganization'])->name('super-admin.organizations.destroy');
    
    // System Settings
    Route::get('/users', [SuperAdminController::class, 'users'])->name('super-admin.users');
    Route::get('/analytics', [SuperAdminController::class, 'analytics'])->name('super-admin.analytics');
    Route::get('/settings', [SuperAdminController::class, 'settings'])->name('super-admin.settings');
    Route::get('/audit-logs', [SuperAdminController::class, 'auditLogs'])->name('super-admin.audit-logs');
});

// Organization Routes
Route::middleware(['auth', EnsureUserHasOrganizationAccess::class])->prefix('org/{organization}')->group(function () {
    Route::get('/', [OrganizationController::class, 'dashboard'])->name('organization.dashboard');
    
    // Shops Management
    Route::get('/shops', [OrganizationController::class, 'shops'])->name('organization.shops');
    Route::get('/shops/create', [OrganizationController::class, 'createShop'])->name('organization.shops.create');
    Route::post('/shops', [OrganizationController::class, 'storeShop'])->name('organization.shops.store');
    
    // Users Management
    Route::get('/users', [OrganizationController::class, 'users'])->name('organization.users');
    Route::get('/users/create', [OrganizationController::class, 'createUser'])->name('organization.users.create');
    Route::post('/users', [OrganizationController::class, 'storeUser'])->name('organization.users.store');
    Route::get('/users/{user}/edit', [OrganizationController::class, 'editUser'])->name('organization.users.edit');
    Route::patch('/users/{user}', [OrganizationController::class, 'updateUser'])->name('organization.users.update');
    Route::delete('/users/{user}', [OrganizationController::class, 'destroyUser'])->name('organization.users.destroy');
    
    // Organization Settings
    Route::get('/settings', [OrganizationController::class, 'settings'])->name('organization.settings');
    Route::patch('/settings', [OrganizationController::class, 'updateSettings'])->name('organization.settings.update');
    Route::get('/billing', [OrganizationController::class, 'billing'])->name('organization.billing');
    Route::get('/analytics', [OrganizationController::class, 'analytics'])->name('organization.analytics');
    
    // Shop Routes (nested under organization)
    Route::middleware([EnsureUserHasShopAccess::class])->prefix('shop/{shop}')->group(function () {
        Route::get('/', [ShopController::class, 'dashboard'])->name('shop.dashboard');
        
        // Products Management
        Route::get('/products', [ShopController::class, 'products'])->name('shop.products');
        Route::get('/products/create', [ShopController::class, 'createProduct'])->name('shop.products.create');
        Route::post('/products', [ShopController::class, 'storeProduct'])->name('shop.products.store');
        Route::get('/products/{product}/edit', [ShopController::class, 'editProduct'])->name('shop.products.edit');
        Route::patch('/products/{product}', [ShopController::class, 'updateProduct'])->name('shop.products.update');
        Route::delete('/products/{product}', [ShopController::class, 'destroyProduct'])->name('shop.products.destroy');
        
        // Orders Management
        Route::get('/orders', [ShopController::class, 'orders'])->name('shop.orders');
        Route::get('/orders/{order}', [ShopController::class, 'showOrder'])->name('shop.orders.show');
        Route::patch('/orders/{order}/status', [ShopController::class, 'updateOrderStatus'])->name('shop.orders.update-status');
        
        // Customers Management
        Route::get('/customers', [ShopController::class, 'customers'])->name('shop.customers');
        Route::get('/customers/{customer}', [ShopController::class, 'showCustomer'])->name('shop.customers.show');
        
        // Shop Analytics & Settings
        Route::get('/analytics', [ShopController::class, 'analytics'])->name('shop.analytics');
        Route::get('/settings', [ShopController::class, 'settings'])->name('shop.settings');
        Route::patch('/settings', [ShopController::class, 'updateSettings'])->name('shop.settings.update');
        
        // Inventory Management
        Route::get('/inventory', [ShopController::class, 'inventory'])->name('shop.inventory');
        Route::get('/promotions', [ShopController::class, 'promotions'])->name('shop.promotions');

        // Enhanced Product Management with Archive/Restore
        Route::controller(ShopProductController::class)->prefix('products')->name('products.')->group(function () {
            Route::get('/', 'index')->name('index');
            Route::get('/create', 'create')->name('create');
            Route::post('/', 'store')->name('store');
            Route::get('/{product}/edit', 'edit')->name('edit');
            Route::patch('/{product}', 'update')->name('update');
            Route::post('/{product}/archive', 'archive')->name('archive');
            Route::post('/{product}/restore', 'restore')->name('restore');
            Route::post('/bulk-archive', 'bulkArchive')->name('bulk-archive');
            Route::post('/bulk-restore', 'bulkRestore')->name('bulk-restore');
        });

        // Enhanced Order Management with Review & Commission
        Route::controller(ShopOrderController::class)->prefix('orders')->name('orders.')->group(function () {
            Route::get('/', 'index')->name('index');
            Route::get('/{order}', 'show')->name('show');
            Route::post('/{order}/review', 'review')->name('review');
            Route::patch('/{order}/status', 'updateStatus')->name('update-status');
            Route::get('/commission/report', 'commission')->name('commission');
            Route::post('/bulk-review', 'bulkReview')->name('bulk-review');
        });

        // Enhanced Customer Management with Archive & Segments
        Route::controller(ShopCustomerController::class)->prefix('customers')->name('customers.')->group(function () {
            Route::get('/', 'index')->name('index');
            Route::get('/create', 'create')->name('create');
            Route::post('/', 'store')->name('store');
            Route::get('/{customer}', 'show')->name('show');
            Route::get('/{customer}/edit', 'edit')->name('edit');
            Route::patch('/{customer}', 'update')->name('update');
            Route::post('/{customer}/archive', 'archive')->name('archive');
            Route::post('/{customer}/restore', 'restore')->name('restore');
            Route::get('/segments/analysis', 'segments')->name('segments');
            Route::post('/segments/update', 'updateSegments')->name('update-segments');
        });

        // Category Management with Google Import
        Route::controller(ShopCategoryController::class)->prefix('categories')->name('categories.')->group(function () {
            Route::get('/', 'index')->name('index');
            Route::get('/import', 'import')->name('import');
            Route::post('/import/google', 'importFromGoogle')->name('import-google');
            Route::post('/import/preview', 'preview')->name('import-preview');
            Route::get('/{category}', 'show')->name('show');
            Route::post('/{category}/products', 'assignProducts')->name('assign-products');
            Route::delete('/{category}/products', 'removeProducts')->name('remove-products');
            Route::get('/hierarchy/view', 'hierarchy')->name('hierarchy');
        });

        // Design Management with Approval Workflow
        Route::controller(ShopDesignController::class)->prefix('designs')->name('designs.')->group(function () {
            Route::get('/', 'index')->name('index');
            Route::get('/create', 'create')->name('create');
            Route::post('/', 'store')->name('store');
            Route::get('/{design}', 'show')->name('show');
            Route::get('/{design}/edit', 'edit')->name('edit');
            Route::patch('/{design}', 'update')->name('update');
            Route::post('/{design}/approve', 'approve')->name('approve');
            Route::post('/{design}/reject', 'reject')->name('reject');
            Route::get('/earnings/report', 'earnings')->name('earnings');
            Route::post('/bulk-approve', 'bulkApprove')->name('bulk-approve');
            Route::post('/bulk-reject', 'bulkReject')->name('bulk-reject');
        });
    });
});

require __DIR__.'/auth.php';