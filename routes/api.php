<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

// Health check endpoint (no authentication required)
Route::get('/health', function () {
    return response()->json([
        'status' => 'healthy',
        'timestamp' => now()->toISOString(),
        'version' => config('app.version', '1.0.0'),
    ]);
})->name('api.health');

// API v1 routes
Route::prefix('v1')
    ->middleware(['throttle:api'])
    ->name('api.v1.')
    ->group(function () {
        
        // Public routes (commented out - controllers not yet implemented)
        // Route::post('/login', [\App\Http\Controllers\Api\V1\AuthController::class, 'login'])
        //     ->name('login');
        // Route::post('/register', [\App\Http\Controllers\Api\V1\AuthController::class, 'register'])
        //     ->name('register');
        // Route::post('/forgot-password', [\App\Http\Controllers\Api\V1\AuthController::class, 'forgotPassword'])
        //     ->name('forgot-password');
        // Route::post('/reset-password', [\App\Http\Controllers\Api\V1\AuthController::class, 'resetPassword'])
        //     ->name('reset-password');
        
        // Protected routes
        Route::middleware(['auth:sanctum'])->group(function () {
            
            // Authentication (commented out - controllers not yet implemented)
            // Route::post('/logout', [\App\Http\Controllers\Api\V1\AuthController::class, 'logout'])
            //     ->name('logout');
            // Route::get('/user', [\App\Http\Controllers\Api\V1\AuthController::class, 'user'])
            //     ->name('user');
            
            // Profile (commented out - controllers not yet implemented)
            // Route::prefix('profile')->name('profile.')->group(function () {
            //     Route::get('/', [\App\Http\Controllers\Api\V1\ProfileController::class, 'show'])
            //         ->name('show');
            //     Route::put('/', [\App\Http\Controllers\Api\V1\ProfileController::class, 'update'])
            //         ->name('update');
            //     Route::put('/password', [\App\Http\Controllers\Api\V1\ProfileController::class, 'updatePassword'])
            //         ->name('password');
            //     Route::delete('/avatar', [\App\Http\Controllers\Api\V1\ProfileController::class, 'deleteAvatar'])
            //         ->name('avatar.delete');
            // });
            
            // Organizations (commented out - controllers not yet implemented)
            // Route::apiResource('organizations', \App\Http\Controllers\Api\V1\OrganizationController::class);
            // Route::prefix('organizations/{organization}')->name('organizations.')->group(function () {
            //     Route::get('/shops', [\App\Http\Controllers\Api\V1\OrganizationShopController::class, 'index'])
            //         ->name('shops.index');
            //     Route::post('/shops', [\App\Http\Controllers\Api\V1\OrganizationShopController::class, 'store'])
            //         ->name('shops.store');
            //     Route::get('/users', [\App\Http\Controllers\Api\V1\OrganizationUserController::class, 'index'])
            //         ->name('users.index');
            //     Route::post('/users', [\App\Http\Controllers\Api\V1\OrganizationUserController::class, 'store'])
            //         ->name('users.store');
            //     Route::put('/users/{user}', [\App\Http\Controllers\Api\V1\OrganizationUserController::class, 'update'])
            //         ->name('users.update');
            //     Route::delete('/users/{user}', [\App\Http\Controllers\Api\V1\OrganizationUserController::class, 'destroy'])
            //         ->name('users.destroy');
            //     Route::get('/stats', [\App\Http\Controllers\Api\V1\OrganizationController::class, 'stats'])
            //         ->name('stats');
            //     Route::get('/settings', [\App\Http\Controllers\Api\V1\OrganizationController::class, 'settings'])
            //         ->name('settings');
            //     Route::put('/settings', [\App\Http\Controllers\Api\V1\OrganizationController::class, 'updateSettings'])
            //         ->name('settings.update');
            // });
            
            // Shops (commented out - controllers not yet implemented)
            // Route::apiResource('shops', \App\Http\Controllers\Api\V1\ShopController::class);
            // Route::prefix('shops/{shop}')->name('shops.')->group(function () {
            //     Route::get('/products', [\App\Http\Controllers\Api\V1\ShopProductController::class, 'index'])
            //         ->name('products.index');
            //     Route::post('/products', [\App\Http\Controllers\Api\V1\ShopProductController::class, 'store'])
            //         ->name('products.store');
            //     Route::get('/orders', [\App\Http\Controllers\Api\V1\ShopOrderController::class, 'index'])
            //         ->name('orders.index');
            //     Route::get('/customers', [\App\Http\Controllers\Api\V1\ShopCustomerController::class, 'index'])
            //         ->name('customers.index');
            //     Route::get('/stats', [\App\Http\Controllers\Api\V1\ShopController::class, 'stats'])
            //         ->name('stats');
            //     Route::get('/settings', [\App\Http\Controllers\Api\V1\ShopController::class, 'settings'])
            //         ->name('settings');
            //     Route::put('/settings', [\App\Http\Controllers\Api\V1\ShopController::class, 'updateSettings'])
            //         ->name('settings.update');
            // });
            
            // Products (shallow routes) - Full CRUD with archive functionality
            Route::apiResource('products', \App\Http\Controllers\Api\V1\ProductController::class);
            
            // Product archive routes
            Route::prefix('products')->name('products.')->group(function () {
                Route::get('/archived', [\App\Http\Controllers\Api\V1\ProductController::class, 'archived'])
                    ->name('archived');
                Route::post('/{product}/archive', [\App\Http\Controllers\Api\V1\ProductController::class, 'archive'])
                    ->name('archive');
                Route::post('/{product}/unarchive', [\App\Http\Controllers\Api\V1\ProductController::class, 'unarchive'])
                    ->name('unarchive');
                Route::post('/bulk-archive', [\App\Http\Controllers\Api\V1\ProductController::class, 'bulkArchive'])
                    ->name('bulk-archive');
                Route::post('/bulk-unarchive', [\App\Http\Controllers\Api\V1\ProductController::class, 'bulkUnarchive'])
                    ->name('bulk-unarchive');
                Route::get('/{product}/stock', [\App\Http\Controllers\Api\V1\ProductController::class, 'stock'])
                    ->name('stock');
                Route::post('/{product}/stock', [\App\Http\Controllers\Api\V1\ProductController::class, 'updateStock'])
                    ->name('stock.update');
            });
            
            // Orders - Read-only with review capability (no create/update/delete - orders come from checkout)
            Route::prefix('orders')->name('orders.')->group(function () {
                Route::get('/', [\App\Http\Controllers\Api\V1\OrderController::class, 'index'])
                    ->middleware('can:orders.view')
                    ->name('index');
                Route::get('/{order}', [\App\Http\Controllers\Api\V1\OrderController::class, 'show'])
                    ->middleware('can:orders.view')
                    ->name('show');
                Route::post('/{order}/review', [\App\Http\Controllers\Api\V1\OrderController::class, 'review'])
                    ->middleware('can:orders.review')
                    ->name('review');
            });

            // Customers - Full CRUD except delete (customers cannot be deleted per business requirements)
            Route::prefix('customers')->name('customers.')->group(function () {
                Route::get('/', [\App\Http\Controllers\Api\V1\CustomerController::class, 'index'])
                    ->name('index');
                Route::post('/', [\App\Http\Controllers\Api\V1\CustomerController::class, 'store'])
                    ->name('store');
                Route::get('/stats', [\App\Http\Controllers\Api\V1\CustomerController::class, 'stats'])
                    ->name('stats');
                Route::get('/{customer}', [\App\Http\Controllers\Api\V1\CustomerController::class, 'show'])
                    ->name('show');
                Route::put('/{customer}', [\App\Http\Controllers\Api\V1\CustomerController::class, 'update'])
                    ->name('update');
                Route::get('/{customer}/orders', [\App\Http\Controllers\Api\V1\CustomerController::class, 'orders'])
                    ->name('orders');
            });

            // Categories - View only with product assignment (NO create/update/delete - import only)
            Route::prefix('categories')->name('categories.')->group(function () {
                Route::get('/', [\App\Http\Controllers\CategoryController::class, 'index'])
                    ->name('index');
                Route::post('/{category}/assign-products', [\App\Http\Controllers\CategoryController::class, 'assignToProduct'])
                    ->name('assign-products');
            });

            // Designs - Full management with approval workflow and product association
            Route::prefix('designs')->name('designs.')->group(function () {
                Route::get('/', [\App\Http\Controllers\DesignController::class, 'index'])
                    ->name('index');
                Route::post('/', [\App\Http\Controllers\DesignController::class, 'store'])
                    ->name('store');
                Route::get('/{design}', [\App\Http\Controllers\DesignController::class, 'show'])
                    ->name('show');
                Route::put('/{design}', [\App\Http\Controllers\DesignController::class, 'update'])
                    ->name('update');
                Route::post('/{design}/associate-products', [\App\Http\Controllers\DesignController::class, 'associateWithProduct'])
                    ->name('associate-products');
            });
            
            // Users (admin only) (commented out - controllers not yet implemented)
            // Route::middleware(['can:viewAny,App\Models\User'])->group(function () {
            //     Route::apiResource('users', \App\Http\Controllers\Api\V1\UserController::class);
            //     Route::put('/users/{user}/activate', [\App\Http\Controllers\Api\V1\UserController::class, 'activate'])
            //         ->name('users.activate');
            //     Route::put('/users/{user}/deactivate', [\App\Http\Controllers\Api\V1\UserController::class, 'deactivate'])
            //         ->name('users.deactivate');
            //     Route::put('/users/{user}/role', [\App\Http\Controllers\Api\V1\UserController::class, 'updateRole'])
            //         ->name('users.role');
            // });
            
            // Super Admin routes (commented out - controllers not yet implemented)
            // Route::middleware(['is_super_admin'])->prefix('admin')->name('admin.')->group(function () {
            //     Route::get('/dashboard', [\App\Http\Controllers\Api\V1\Admin\DashboardController::class, 'index'])
            //         ->name('dashboard');
            //     Route::get('/stats', [\App\Http\Controllers\Api\V1\Admin\StatsController::class, 'index'])
            //         ->name('stats');
            //     Route::get('/organizations', [\App\Http\Controllers\Api\V1\Admin\OrganizationController::class, 'index'])
            //         ->name('organizations.index');
            //     Route::post('/organizations', [\App\Http\Controllers\Api\V1\Admin\OrganizationController::class, 'store'])
            //         ->name('organizations.store');
            //     Route::put('/organizations/{organization}/activate', [\App\Http\Controllers\Api\V1\Admin\OrganizationController::class, 'activate'])
            //         ->name('organizations.activate');
            //     Route::put('/organizations/{organization}/deactivate', [\App\Http\Controllers\Api\V1\Admin\OrganizationController::class, 'deactivate'])
            //         ->name('organizations.deactivate');
            //     Route::get('/users', [\App\Http\Controllers\Api\V1\Admin\UserController::class, 'index'])
            //         ->name('users.index');
            //     Route::get('/audit-logs', [\App\Http\Controllers\Api\V1\Admin\AuditLogController::class, 'index'])
            //         ->name('audit-logs.index');
            //     Route::get('/settings', [\App\Http\Controllers\Api\V1\Admin\SettingsController::class, 'index'])
            //         ->name('settings.index');
            //     Route::put('/settings', [\App\Http\Controllers\Api\V1\Admin\SettingsController::class, 'update'])
            //         ->name('settings.update');
            // });
        });
    });

// Fallback route for undefined API endpoints
Route::fallback(function () {
    return response()->json([
        'success' => false,
        'message' => 'Endpoint not found',
    ], 404);
});