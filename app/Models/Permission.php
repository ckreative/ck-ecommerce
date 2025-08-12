<?php

namespace App\Models;

use App\Traits\HasUuid;\nuse Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Permission extends Model
{
    use HasFactory, HasUuid;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<string>
     */
    protected $fillable = [
        'name',\n        'resource',\n        'action',\n        'display_name',\n        'description'
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [

    ];

    /**
     * Get the roles roles that have this permission.
     */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'roles', 'role_permissions');
    }\n
    /**
     * Get the users users with direct permission.
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'users', 'user_permissions');
    }
}