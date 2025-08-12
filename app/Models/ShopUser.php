<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Pivot;

class ShopUser extends Pivot
{
    use HasUuid;

    protected $table = 'shop_users';

    protected $fillable = [
        'user_id',
        'shop_id',
        'role',
        'permissions',
    ];

    protected $casts = [
        'permissions' => 'array',
    ];
}
