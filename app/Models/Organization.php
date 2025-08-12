<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Organization extends Model
{
    use HasFactory, HasUuid;

    protected $fillable = [
        'name',
        'slug',
        'domain',
        'settings',
        'logo',
        'description',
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
     * Get the shops for the organization.
     */
    public function shops()
    {
        return $this->hasMany(Shop::class);
    }

    /**
     * Get the users for the organization.
     */
    public function users()
    {
        return $this->belongsToMany(User::class, 'organization_users')
            ->using(OrganizationUser::class)
            ->withPivot('role', 'permissions')
            ->withTimestamps();
    }

    /**
     * Get active shops.
     */
    public function activeShops()
    {
        return $this->shops()->where('is_active', true);
    }

    /**
     * Get shop count attribute.
     */
    public function getShopsCountAttribute()
    {
        return $this->shops()->count();
    }

    /**
     * Check if a user has a specific role in the organization.
     */
    public function userHasRole(User $user, string $role): bool
    {
        return $this->users()
            ->where('users.id', $user->id)
            ->wherePivot('role', $role)
            ->exists();
    }

    /**
     * Add a user to the organization.
     */
    public function addUser(User $user, string $role = 'member', array $permissions = [])
    {
        return $this->users()->attach($user->id, [
            'role' => $role,
            'permissions' => json_encode($permissions),
        ]);
    }

    /**
     * Remove a user from the organization.
     */
    public function removeUser(User $user)
    {
        return $this->users()->detach($user->id);
    }

    /**
     * Update user role in the organization.
     */
    public function updateUserRole(User $user, string $role, array $permissions = [])
    {
        return $this->users()->updateExistingPivot($user->id, [
            'role' => $role,
            'permissions' => json_encode($permissions),
        ]);
    }
}