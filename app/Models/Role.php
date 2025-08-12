<?php

namespace App\Models;

use App\Traits\HasUuid;\nuse Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Role extends Model
{
    use HasFactory, HasUuid;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<string>
     */
    protected $fillable = [
        'name',\n        'display_name',\n        'description'
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [

    ];

    /**
     * Get the permissions permissions for this role.
     */
    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'permissions', 'role_permissions');
    }\n
    /**
     * Get the users users with this role.
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'users', 'user_roles');
    }
}