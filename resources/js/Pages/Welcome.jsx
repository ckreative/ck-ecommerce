import { Head } from '@inertiajs/react';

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
                                    Laravel + Inertia.js + React + Docker
                                </h1>
                                <p className="text-gray-600 mb-4">
                                    Your e-commerce application is running with:
                                </p>
                                <ul className="list-disc list-inside text-gray-600 mb-6">
                                    <li>Laravel {laravelVersion}</li>
                                    <li>PHP {phpVersion}</li>
                                    <li>React 18</li>
                                    <li>Inertia.js</li>
                                    <li>Vite</li>
                                    <li>PostgreSQL Database</li>
                                </ul>
                                <div className="bg-blue-50 p-4 rounded-lg">
                                    <h2 className="text-lg font-semibold mb-2">Ready for Development!</h2>
                                    <p className="text-gray-700">
                                        Your application is successfully set up and running in Docker containers.
                                        You can start building your e-commerce features now.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}