<?php

namespace App\Http\Controllers;

use App\Models\Organization;
use App\Models\Shop;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class OrganizationController extends Controller
{
    public function dashboard(Organization $organization)
    {
        $shops = $organization->shops()
            ->withCount(['users'])
            ->get();

        $stats = [
            'active_shops' => $organization->activeShops()->count(),
            'mini_shops' => $organization->shops()->where('type', 'mini-shop')->count(),
            'total_products' => 0, // TODO: Implement when products table exists
            'total_revenue' => 0, // TODO: Implement when orders table exists
            'active_orders' => 0, // TODO: Implement when orders table exists
        ];

        return Inertia::render('Organization/Dashboard', [
            'organization' => $organization,
            'shops' => $shops,
            'stats' => $stats,
        ]);
    }

    public function shops(Organization $organization)
    {
        $shops = $organization->shops()
            ->withCount(['users'])
            ->paginate(12);

        return Inertia::render('Organization/Shops/Index', [
            'organization' => $organization,
            'shops' => $shops,
        ]);
    }

    public function createShop(Organization $organization)
    {
        return Inertia::render('Organization/Shops/Create', [
            'organization' => $organization,
        ]);
    }

    public function storeShop(Organization $organization, Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|max:255|unique:shops',
            'type' => 'required|in:shop,mini-shop',
            'description' => 'nullable|string',
            'currency' => 'required|string|size:3',
            'timezone' => 'required|string',
        ]);

        $shop = $organization->shops()->create($validated);

        return redirect()->route('organization.shops', $organization->id)
            ->with('success', 'Shop created successfully.');
    }

    public function users(Organization $organization)
    {
        $users = $organization->users()
            ->withPivot('role', 'permissions')
            ->paginate(20);

        return Inertia::render('Organization/Users/Index', [
            'organization' => $organization,
            'users' => $users,
        ]);
    }

    public function settings(Organization $organization)
    {
        return Inertia::render('Organization/Settings', [
            'organization' => $organization,
        ]);
    }

    public function updateSettings(Organization $organization, Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|max:255|unique:organizations,slug,' . $organization->id,
            'domain' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $organization->update($validated);

        return redirect()->route('organization.settings', $organization->id)
            ->with('success', 'Organization settings updated successfully.');
    }

    public function createUser(Organization $organization)
    {
        return Inertia::render('Organization/Users/Create', [
            'organization' => $organization,
        ]);
    }

    public function storeUser(Organization $organization, Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
            'role' => 'required|string|in:admin,manager,member',
            'permissions' => 'nullable|array',
        ]);

        // Create the user
        $user = \App\Models\User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        // Add to organization
        $organization->addUser(
            $user, 
            $validated['role'], 
            $validated['permissions'] ?? []
        );

        return redirect()->route('organization.users', $organization->id)
            ->with('success', 'User created successfully.');
    }

    public function editUser(Organization $organization, \App\Models\User $user)
    {
        // Check if user belongs to this organization
        if (!$organization->users()->where('users.id', $user->id)->exists()) {
            abort(404);
        }

        $userPivot = $organization->users()
            ->where('users.id', $user->id)
            ->withPivot('role', 'permissions')
            ->first();

        return Inertia::render('Organization/Users/Edit', [
            'organization' => $organization,
            'user' => $user,
            'userRole' => $userPivot->pivot->role,
            'userPermissions' => json_decode($userPivot->pivot->permissions ?? '[]', true),
        ]);
    }

    public function updateUser(Organization $organization, \App\Models\User $user, Request $request)
    {
        // Check if user belongs to this organization
        if (!$organization->users()->where('users.id', $user->id)->exists()) {
            abort(404);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,' . $user->id,
            'role' => 'required|string|in:admin,manager,member',
            'permissions' => 'nullable|array',
        ]);

        $user->update([
            'name' => $validated['name'],
            'email' => $validated['email'],
        ]);

        $organization->updateUserRole(
            $user, 
            $validated['role'], 
            $validated['permissions'] ?? []
        );

        return redirect()->route('organization.users', $organization->id)
            ->with('success', 'User updated successfully.');
    }

    public function destroyUser(Organization $organization, \App\Models\User $user)
    {
        // Check if user belongs to this organization
        if (!$organization->users()->where('users.id', $user->id)->exists()) {
            abort(404);
        }

        $organization->removeUser($user);

        return redirect()->route('organization.users', $organization->id)
            ->with('success', 'User removed from organization successfully.');
    }

    public function billing(Organization $organization)
    {
        return Inertia::render('Organization/Billing', [
            'organization' => $organization,
        ]);
    }

    public function analytics(Organization $organization)
    {
        return Inertia::render('Organization/Analytics', [
            'organization' => $organization,
        ]);
    }
}