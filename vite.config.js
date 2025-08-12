import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import path from 'path';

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
        port: 5174,
        hmr: {
            host: 'localhost',
            port: 5174,
        },
        watch: {
            usePolling: true, // Required for Docker
        },
    },
    resolve: {
        alias: {
            '@': path.resolve(__dirname, 'resources/js'),
            '@/catalyst': path.resolve(__dirname, 'resources/js/catalyst'),
            '@/components': path.resolve(__dirname, 'resources/js/Components'),
            '@/templates': path.resolve(__dirname, 'resources/js/templates'),
            '@/lib': path.resolve(__dirname, 'resources/js/lib'),
            '@/layouts': path.resolve(__dirname, 'resources/js/layouts'),
            '@/pages': path.resolve(__dirname, 'resources/js/pages'),
        },
    },
});
