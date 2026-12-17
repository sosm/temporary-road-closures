import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import api from '@/services/api';
import SystemMessages from '@/components/SystemMessages';

interface GlobalStats {
    total_closures: number;
    valid_closures: number;
    upcoming_closures: number;
}

const Hero: React.FC = () => {
    const [stats, setStats] = useState<GlobalStats | null>(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        let mounted = true;
        api.get<GlobalStats>('/api/v1/closures/statistics/summary')
            .then(({ data }) => { if (mounted) setStats(data); })
            .catch((err) => {
                console.error('Failed to load global statistics', err);
                if (mounted) setError(true);
            });
        return () => { mounted = false; };
    }, []);

    return (
        <section className="relative bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-20 lg:py-32 overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                    <div className="text-center lg:text-left">
                        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
			    Real-time Road <span className="text-blue-600 block">Closure Reporting</span>
                        </h1>

                        <p className="text-xl text-gray-600 mb-8 max-w-2xl">
                            A community-driven platform for OpenStreetMap to report and share temporary road closures.
                            Help navigation apps route around construction, accidents, and events in real-time.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                            <Link href="/closures" className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 font-medium transition-colors group">
                                View Live Closures
                                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                            </Link>
			    <a href="https://github.com/sosm/temporary-road-closures" target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-6 py-3 border border-gray-300 text-gray-700 rounded-full hover:bg-gray-50 font-medium transition-colors">
                                View on GitHub
                            </a>
                        </div>
                    </div>
                    <div className="bg-white rounded-2xl shadow-2xl p-8 space-y-6">
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900">Global closure statistics</h2>
                            {error ? <p role="status" className="mt-4 text-gray-600">Statistics are currently unavailable.</p> :
                                stats ? (
                                    <dl className="grid grid-cols-2 gap-4 mt-4">
                                        <div className="rounded-lg bg-blue-50 p-4">
                                            <dt className="text-sm text-gray-600">Active now</dt>
                                            <dd className="text-3xl font-bold text-blue-700">{stats.valid_closures.toLocaleString()}</dd>
                                        </div>
                                        <div className="rounded-lg bg-yellow-50 p-4">
                                            <dt className="text-sm text-gray-600">Upcoming</dt>
                                            <dd className="text-3xl font-bold text-yellow-700">{stats.upcoming_closures.toLocaleString()}</dd>
                                        </div>
                                        <div className="rounded-lg bg-gray-50 p-4">
                                            <dt className="text-sm text-gray-600">Total recorded</dt>
                                            <dd className="text-3xl font-bold text-gray-900">{stats.total_closures.toLocaleString()}</dd>
                                        </div>
                                    </dl>
                                ) : <p className="mt-4 text-gray-600">Loading statistics...</p>}
                        </div>
                        <SystemMessages />
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Hero;
