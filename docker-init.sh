#!/bin/bash

echo "🚀 Initializing Laravel with Inertia.js and React in Docker..."

# Build and start containers
docker-compose up -d --build

# Wait for containers to be ready
echo "⏳ Waiting for containers to start..."
sleep 10

# Install Laravel
echo "📦 Installing Laravel..."
docker-compose exec -T app composer create-project --prefer-dist laravel/laravel temp
docker-compose exec -T app sh -c "shopt -s dotglob && mv temp/* . && rmdir temp"

# Install Inertia.js server-side
echo "📦 Installing Inertia.js server-side adapter..."
docker-compose exec -T app composer require inertiajs/inertia-laravel

# Install Ziggy for route handling in React
echo "📦 Installing Ziggy for route handling..."
docker-compose exec -T app composer require tightenco/ziggy

# Publish Inertia middleware
echo "⚙️ Publishing Inertia middleware..."
docker-compose exec -T app php artisan inertia:middleware

# Install React and Inertia client-side packages
echo "📦 Installing React and Inertia.js client packages..."
docker-compose exec -T node npm install react react-dom @inertiajs/react @vitejs/plugin-react

# Install additional useful packages
docker-compose exec -T node npm install @headlessui/react @heroicons/react axios

# Install Ziggy for client-side
docker-compose exec -T node npm install --save-dev ziggy-js

# Set proper permissions
echo "🔐 Setting permissions..."
docker-compose exec -T app chmod -R 775 storage bootstrap/cache
docker-compose exec -T app chown -R www-data:www-data storage bootstrap/cache

echo "✅ Laravel with Inertia.js and React has been initialized!"
echo ""
echo "📝 Next steps:"
echo "1. Run: ./docker-setup-inertia.sh to configure Inertia and React"
echo "2. Access your application at: http://localhost:8080"
echo "3. Access Supabase Studio at: http://localhost:54323"
echo ""
echo "🔑 Supabase Credentials:"
echo "   Database: postgres://postgres:your-super-secret-and-long-postgres-password@localhost:5432/postgres"
echo "   API URL: http://localhost:54321"
echo "   Anon Key: Check .env.supabase file"