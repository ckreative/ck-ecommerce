#!/bin/bash

echo "🎨 Setting up Inertia.js with React..."

# Create Inertia app.blade.php
cat > app.blade.php << 'EOF'
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <title inertia>{{ config('app.name', 'Laravel') }}</title>

        <!-- Fonts -->
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap" rel="stylesheet" />

        <!-- Scripts -->
        @routes
        @viteReactRefresh
        @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
EOF

docker-compose exec -T app mv app.blade.php resources/views/app.blade.php

# Create Vite configuration
cat > vite.config.js << 'EOF'
import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [
        laravel({
            input: 'resources/js/app.jsx',
            refresh: true,
        }),
        react(),
    ],
    server: {
        host: '0.0.0.0',
        port: 5173,
        hmr: {
            host: 'localhost',
        },
    },
});
EOF

docker-compose exec -T app mv vite.config.js vite.config.js

# Create app.jsx
cat > app.jsx << 'EOF'
import './bootstrap';
import '../css/app.css';

import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: (name) => resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx')),
    setup({ el, App, props }) {
        const root = createRoot(el);
        root.render(<App {...props} />);
    },
    progress: {
        color: '#4B5563',
    },
});
EOF

docker-compose exec -T app mv app.jsx resources/js/app.jsx

# Create a sample Welcome page component
cat > Welcome.jsx << 'EOF'
import { Head, Link } from '@inertiajs/react';

export default function Welcome({ auth, laravelVersion, phpVersion }) {
    return (
        <>
            <Head title="Welcome" />
            <div className="min-h-screen bg-gray-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="py-12">
                        <div className="bg-white overflow-hidden shadow-sm rounded-lg">
                            <div className="p-6">
                                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                                    Welcome to Laravel + Inertia.js + React
                                </h1>
                                <p className="text-gray-600 mb-4">
                                    Your application is running with:
                                </p>
                                <ul className="list-disc list-inside text-gray-600 mb-6">
                                    <li>Laravel {laravelVersion}</li>
                                    <li>PHP {phpVersion}</li>
                                    <li>React 18</li>
                                    <li>Inertia.js</li>
                                    <li>Vite</li>
                                    <li>Supabase (PostgreSQL)</li>
                                </ul>
                                <div className="flex gap-4">
                                    {auth.user ? (
                                        <Link 
                                            href="/dashboard"
                                            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                                        >
                                            Dashboard
                                        </Link>
                                    ) : (
                                        <>
                                            <Link 
                                                href="/login"
                                                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                                            >
                                                Log in
                                            </Link>
                                            <Link 
                                                href="/register"
                                                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                                            >
                                                Register
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
EOF

docker-compose exec -T app mkdir -p resources/js/Pages
docker-compose exec -T app mv Welcome.jsx resources/js/Pages/Welcome.jsx

# Update web.php routes
cat > web.php << 'EOF'
<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'auth' => [
            'user' => auth()->user(),
        ],
        'laravelVersion' => app()->version(),
        'phpVersion' => PHP_VERSION,
    ]);
});

Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

require __DIR__.'/auth.php';
EOF

docker-compose exec -T app mv web.php routes/web.php

# Create Dashboard component
cat > Dashboard.jsx << 'EOF'
import { Head } from '@inertiajs/react';

export default function Dashboard() {
    return (
        <>
            <Head title="Dashboard" />
            <div className="min-h-screen bg-gray-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="py-12">
                        <div className="bg-white overflow-hidden shadow-sm rounded-lg">
                            <div className="p-6">
                                <h1 className="text-2xl font-bold text-gray-900">
                                    Dashboard
                                </h1>
                                <p className="mt-2 text-gray-600">
                                    You're logged in! This is your dashboard.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
EOF

docker-compose exec -T app mv Dashboard.jsx resources/js/Pages/Dashboard.jsx

# Update bootstrap/app.php to include Inertia middleware
cat > app.php << 'EOF'
<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->web(append: [
            \App\Http\Middleware\HandleInertiaRequests::class,
            \Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
EOF

docker-compose exec -T app mv app.php bootstrap/app.php

# Install Tailwind CSS
echo "🎨 Installing Tailwind CSS..."
docker-compose exec -T node npm install -D tailwindcss postcss autoprefixer
docker-compose exec -T node npx tailwindcss init -p

# Configure Tailwind
cat > tailwind.config.js << 'EOF'
/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.jsx',
    ],
    theme: {
        extend: {},
    },
    plugins: [],
};
EOF

docker-compose exec -T app mv tailwind.config.js tailwind.config.js

# Create app.css with Tailwind directives
cat > app.css << 'EOF'
@tailwind base;
@tailwind components;
@tailwind utilities;
EOF

docker-compose exec -T app mv app.css resources/css/app.css

# Update .env to use PostgreSQL
echo "🔧 Updating .env for PostgreSQL..."
docker-compose exec -T app sed -i 's/DB_CONNECTION=.*/DB_CONNECTION=pgsql/' .env
docker-compose exec -T app sed -i 's/DB_HOST=.*/DB_HOST=supabase-db/' .env
docker-compose exec -T app sed -i 's/DB_PORT=.*/DB_PORT=5432/' .env
docker-compose exec -T app sed -i 's/DB_DATABASE=.*/DB_DATABASE=postgres/' .env
docker-compose exec -T app sed -i 's/DB_USERNAME=.*/DB_USERNAME=postgres/' .env
docker-compose exec -T app sed -i 's/DB_PASSWORD=.*/DB_PASSWORD=your-super-secret-and-long-postgres-password/' .env

# Run migrations
echo "🗄️ Running migrations..."
docker-compose exec -T app php artisan migrate --force

# Build assets
echo "📦 Building assets..."
docker-compose exec -T node npm run build

echo "✅ Inertia.js with React setup complete!"
echo ""
echo "🚀 Your application is ready!"
echo "   - Application: http://localhost:8080"
echo "   - Supabase Studio: http://localhost:54323"
echo ""
echo "📝 To start development:"
echo "   docker-compose exec node npm run dev"