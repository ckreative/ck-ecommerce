<?php

namespace App\Http\Middleware;

use App\Models\Organization;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasOrganizationAccess
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $organization = $request->route('organization');
        
        if (!$organization instanceof Organization) {
            // Try to find by UUID first, then by slug as fallback
            $organization = Organization::find($organization) 
                ?? Organization::where('slug', $organization)->firstOrFail();
        }

        if (!auth()->check() || !auth()->user()->hasOrganizationAccess($organization->id)) {
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Unauthorized'], 403);
            }
            
            return redirect('/')->with('error', 'You do not have access to this organization.');
        }

        // Set current organization in session
        session(['current_organization_id' => $organization->id]);
        
        // Share organization with all views
        view()->share('currentOrganization', $organization);

        return $next($request);
    }
}