<?php

namespace App\Http\Controllers;

use App\Models\Organization;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SuperAdminController extends Controller
{
    public function index()
    {
        $organizations = Organization::withCount('shops')
            ->latest()
            ->take(6)
            ->get();

        $stats = [
            'total_organizations' => Organization::count(),
            'total_shops' => Shop::count(),
            'total_users' => User::count(),
        ];

        return Inertia::render('SuperAdmin/Dashboard', [
            'organizations' => $organizations,
            'stats' => $stats,
        ]);
    }

    public function organizations()
    {
        $organizations = Organization::withCount('shops', 'users')
            ->paginate(12);

        return Inertia::render('SuperAdmin/Organizations/Index', [
            'organizations' => $organizations,
        ]);
    }

    public function createOrganization()
    {
        return Inertia::render('SuperAdmin/Organizations/Create');
    }

    public function storeOrganization(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|max:255|unique:organizations',
            'domain' => 'nullable|string|max:255|unique:organizations',
            'description' => 'nullable|string',
        ]);

        $organization = Organization::create($validated);

        return redirect()->route('super-admin.organizations')
            ->with('success', 'Organization created successfully.');
    }

    public function users()
    {
        $users = User::orderBy('created_at', 'desc')
            ->paginate(20);

        return Inertia::render('SuperAdmin/Users/Index', [
            'users' => $users,
        ]);
    }

    public function analytics()
    {
        // Placeholder for analytics data
        return Inertia::render('SuperAdmin/Analytics', [
            'data' => [],
        ]);
    }

    public function settings()
    {
        // Placeholder for settings
        return Inertia::render('SuperAdmin/Settings', [
            'settings' => [],
        ]);
    }
}