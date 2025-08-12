<?php

namespace App\Http\Middleware;

use App\Models\Organization;
use App\Models\Shop;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasShopAccess
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $organization = $request->route('organization');
        $shop = $request->route('shop');
        
        if (!$organization instanceof Organization) {
            $organization = Organization::where('slug', $organization)->firstOrFail();
        }
        
        if (!$shop instanceof Shop) {
            $shop = Shop::where('slug', $shop)
                ->where('organization_id', $organization->id)
                ->firstOrFail();
        }

        if (!auth()->check() || !auth()->user()->hasShopAccess($shop->id)) {
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Unauthorized'], 403);
            }
            
            return redirect('/org/' . $organization->slug)->with('error', 'You do not have access to this shop.');
        }

        // Set current organization and shop in session
        session([
            'current_organization_id' => $organization->id,
            'current_shop_id' => $shop->id
        ]);
        
        // Share with all views
        view()->share('currentOrganization', $organization);
        view()->share('currentShop', $shop);

        return $next($request);
    }
}