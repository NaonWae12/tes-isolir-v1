'use client'

import { useState, useEffect } from 'react'
import DeviceList from '@/components/DeviceList'
import IsolationHistory from '@/components/IsolationHistory'
import RouterConfig from '@/components/RouterConfig'
import IsolirIP from '@/components/IsolirIP'
import IsolirHotspot from '@/components/IsolirHotspot'

export default function Home() {
    const [activeTab, setActiveTab] = useState<'devices' | 'isolir-ip' | 'isolir-hotspot' | 'history' | 'routers'>('isolir-hotspot')

    return (
        <main className="min-h-screen bg-gray-50">
            <div className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center py-6">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">
                                Sistem Isolir MikroTik
                            </h1>
                            <p className="mt-1 text-sm text-gray-500">
                                Manajemen isolasi device untuk router MikroTik
                            </p>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="flex space-x-8 border-b">
                        <button
                            onClick={() => setActiveTab('isolir-hotspot')}
                            className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'isolir-hotspot'
                                ? 'border-primary-500 text-primary-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                        >
                            Isolir Hotspot
                        </button>
                        <button
                            onClick={() => setActiveTab('isolir-ip')}
                            className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'isolir-ip'
                                ? 'border-primary-500 text-primary-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                        >
                            Isolir IP (PPPoE)
                        </button>
                        <button
                            onClick={() => setActiveTab('devices')}
                            className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'devices'
                                ? 'border-primary-500 text-primary-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                        >
                            Devices (MAC)
                        </button>
                        <button
                            onClick={() => setActiveTab('history')}
                            className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'history'
                                ? 'border-primary-500 text-primary-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                        >
                            History
                        </button>
                        <button
                            onClick={() => setActiveTab('routers')}
                            className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'routers'
                                ? 'border-primary-500 text-primary-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                        >
                            Router Config
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {activeTab === 'isolir-hotspot' && <IsolirHotspot />}
                {activeTab === 'isolir-ip' && <IsolirIP />}
                {activeTab === 'devices' && <DeviceList />}
                {activeTab === 'history' && <IsolationHistory />}
                {activeTab === 'routers' && <RouterConfig />}
            </div>
        </main>
    )
}

