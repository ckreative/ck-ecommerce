<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Shop extends Model
{
    use HasFactory, HasUuid;

    protected $fillable = [
        'organization_id',
        'name',
        'slug',
        'type',
        'settings',
        'logo',
        'description',
        'currency',
        'timezone',
        'is_active',
    ];

    protected $casts = [
        'settings' => 'array',
        'is_active' => 'boolean',
    ];

    /**
     * Get the route key for the model.
     */
    public function getRouteKeyName(): string
    {
        return 'id';
    }

    /**
     * Get the organization that owns the shop.
     */
    public function organization()
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * Get the users for the shop.
     */
    public function users()
    {
        return $this->belongsToMany(User::class, 'shop_users')
            ->using(ShopUser::class)
            ->withPivot('role', 'permissions')
            ->withTimestamps();
    }

    /**
     * Check if shop is a mini shop.
     */
    public function isMiniShop(): bool
    {
        return $this->type === 'mini-shop';
    }

    /**
     * Check if a user has a specific role in the shop.
     */
    public function userHasRole(User $user, string $role): bool
    {
        return $this->users()
            ->where('users.id', $user->id)
            ->wherePivot('role', $role)
            ->exists();
    }

    /**
     * Add a user to the shop.
     */
    public function addUser(User $user, string $role = 'staff', array $permissions = [])
    {
        return $this->users()->attach($user->id, [
            'role' => $role,
            'permissions' => json_encode($permissions),
        ]);
    }

    /**
     * Remove a user from the shop.
     */
    public function removeUser(User $user)
    {
        return $this->users()->detach($user->id);
    }

    /**
     * Update user role in the shop.
     */
    public function updateUserRole(User $user, string $role, array $permissions = [])
    {
        return $this->users()->updateExistingPivot($user->id, [
            'role' => $role,
            'permissions' => json_encode($permissions),
        ]);
    }

    /**
     * Get shop managers.
     */
    public function managers()
    {
        return $this->users()->wherePivot('role', 'manager');
    }

    /**
     * Get shop staff.
     */
    public function staff()
    {
        return $this->users()->wherePivot('role', 'staff');
    }
}