<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

// Repository Interfaces
use App\Repositories\Contracts\BaseRepositoryInterface;
use App\Repositories\Contracts\OrganizationRepositoryInterface;
use App\Repositories\Contracts\ShopRepositoryInterface;
use App\Repositories\Contracts\UserRepositoryInterface;

// Repository Implementations
use App\Repositories\Eloquent\BaseRepository;
use App\Repositories\Eloquent\OrganizationRepository;
use App\Repositories\Eloquent\ShopRepository;
use App\Repositories\Eloquent\UserRepository;

class RepositoryServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        // Bind repository interfaces to implementations
        $this->app->bind(
            OrganizationRepositoryInterface::class,
            OrganizationRepository::class
        );
        
        $this->app->bind(
            ShopRepositoryInterface::class,
            ShopRepository::class
        );
        
        $this->app->bind(
            UserRepositoryInterface::class,
            UserRepository::class
        );
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}