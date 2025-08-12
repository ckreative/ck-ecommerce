<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Pivot;

class OrganizationUser extends Pivot
{
    use HasUuid;

    protected $table = 'organization_users';

    protected $fillable = [
        'user_id',
        'organization_id',
        'role',
        'permissions',
    ];

    protected $casts = [
        'permissions' => 'array',
    ];
}
