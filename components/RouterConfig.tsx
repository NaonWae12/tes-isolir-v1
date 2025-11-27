'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api'

interface Router {
  id: string
  name: string
  host: string
  port: number
  enabled: boolean
}

export default function RouterConfig() {
  const [routers, setRouters] = useState<Router[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    host: '',
    username: '',
    password: '',
    port: '8728',
  })
  const [testing, setTesting] = useState<string | null>(null)
  const [testLogs, setTestLogs] = useState<string[]>([])
  const [showTestLogs, setShowTestLogs] = useState(false)
  const [routerDetails, setRouterDetails] = useState<any>(null)
  const [testPassed, setTestPassed] = useState<boolean>(false)
  const [refreshing, setRefreshing] = useState(false)
  const [deletingRouterId, setDeletingRouterId] = useState<string | null>(null)

  useEffect(() => {
    fetchRouters()
  }, [])

  const fetchRouters = async (withRefresh = false) => {
    try {
      if (withRefresh) {
        setRefreshing(true)
      }
      const response = await api.get('/routers')
      setRouters(response.data)
    } catch (error) {
      console.error('Error fetching routers:', error)
    } finally {
      if (withRefresh) {
        setRefreshing(false)
      }
      setLoading(false)
    }
  }

  const handleTestConnection = async () => {
    if (!formData.host || !formData.username || !formData.password) {
      alert('Lengkapi Host, Username, dan Password sebelum test koneksi')
      return
    }

    setTesting('testing')
    setTestLogs([])
    setShowTestLogs(true)
    setRouterDetails(null)
    setTestPassed(false)
    
    try {
      const response = await api.post('/routers/test', formData)
      
      if (response.data.logs) {
        setTestLogs(response.data.logs)
      }
      
      if (response.data.success) {
        setTesting('success')
        setTestPassed(true)
        
        // Set router details jika ada
        if (response.data.details) {
          setRouterDetails(response.data.details)
        }
      } else {
        setTesting('failed')
        setTestPassed(false)
      }
    } catch (error: any) {
      const errorLogs = error.response?.data?.logs || [
        `Error: ${error.response?.data?.error || 'Gagal test koneksi'}`
      ]
      setTestLogs(errorLogs)
      setTesting('failed')
      setTestPassed(false)
    }
  }

  const handleAddRouter = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Pre-save validation: warn jika test belum dilakukan atau gagal
    if (!testPassed) {
      const proceed = confirm(
        '⚠️ Test koneksi belum dilakukan atau gagal. Apakah Anda yakin ingin menyimpan router ini?\n\n' +
        'Disarankan untuk test koneksi terlebih dahulu untuk memastikan konfigurasi benar.'
      )
      if (!proceed) {
        return
      }
    }
    
    try {
      await api.post('/routers', formData)
      setShowAddModal(false)
      setFormData({ name: '', host: '', username: '', password: '', port: '8728' })
      setTestLogs([])
      setRouterDetails(null)
      setTestPassed(false)
      setShowTestLogs(false)
      await fetchRouters()
      alert('Router berhasil ditambahkan')
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.error || 'Gagal menambahkan router'}`)
    }
  }

  const handleToggleRouter = async (routerId: string, enabled: boolean) => {
    try {
      await api.patch(`/routers/${routerId}`, { enabled: !enabled })
      await fetchRouters()
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.error || 'Gagal update router'}`)
    }
  }

  const handleDeleteRouter = async (routerId: string) => {
    const confirmDelete = confirm('Hapus router ini? Aksi tidak bisa dibatalkan.')
    if (!confirmDelete) {
      return
    }
    try {
      setDeletingRouterId(routerId)
      await api.delete(`/routers/${routerId}`)
      await fetchRouters()
      alert('Router berhasil dihapus')
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.error || 'Gagal menghapus router'}`)
    } finally {
      setDeletingRouterId(null)
    }
  }

  if (loading) {
    return <div className="text-center py-12">Loading...</div>
  }

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <h2 className="text-2xl font-semibold text-gray-900">Konfigurasi Router</h2>
        <div className="flex gap-3">
          <button
            onClick={() => fetchRouters(true)}
            disabled={refreshing}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            {refreshing ? 'Merefresh...' : 'Refresh'}
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
          >
            + Tambah Router
          </button>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Nama
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Host
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Port
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {routers.map((router) => (
              <tr key={router.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {router.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {router.host}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {router.port}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      router.enabled
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {router.enabled ? 'Aktif' : 'Nonaktif'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-4">
                  <button
                    onClick={() => handleToggleRouter(router.id, router.enabled)}
                    className={`${
                      router.enabled ? 'text-red-600 hover:text-red-900' : 'text-green-600 hover:text-green-900'
                    }`}
                  >
                    {router.enabled ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    onClick={() => handleDeleteRouter(router.id)}
                    disabled={deletingRouterId === router.id}
                    className="text-gray-500 hover:text-gray-700 disabled:opacity-60"
                  >
                    {deletingRouterId === router.id ? 'Menghapus...' : 'Hapus'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Router Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Tambah Router</h3>
              <form onSubmit={handleAddRouter}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nama Router
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Host/IP Address
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="192.168.88.1"
                    value={formData.host}
                    onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Port (default: 8728)
                  </label>
                  <input
                    type="number"
                    value={formData.port}
                    onChange={(e) => setFormData({ ...formData, port: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div className="mb-4">
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testing === 'testing'}
                    className={`w-full px-4 py-2 rounded-md font-medium disabled:opacity-50 ${
                      testing === 'success'
                        ? 'bg-green-600 text-white hover:bg-green-700'
                        : testing === 'failed'
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'bg-gray-600 text-white hover:bg-gray-700'
                    }`}
                  >
                    {testing === 'testing'
                      ? '🔄 Testing...'
                      : testing === 'success'
                      ? '✅ Koneksi Berhasil'
                      : testing === 'failed'
                      ? '❌ Koneksi Gagal'
                      : 'Test Koneksi'}
                  </button>
                </div>
                
                {/* Router Details (jika test berhasil) */}
                {routerDetails && testing === 'success' && (
                  <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-4">
                    <h4 className="text-sm font-semibold text-green-800 mb-2">✅ Informasi Router</h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="font-medium text-gray-700">Version:</span>
                        <span className="ml-2 text-gray-900">{routerDetails.version}</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Uptime:</span>
                        <span className="ml-2 text-gray-900">{routerDetails.uptime}</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Model:</span>
                        <span className="ml-2 text-gray-900">{routerDetails.boardName}</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Platform:</span>
                        <span className="ml-2 text-gray-900">{routerDetails.platform}</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Architecture:</span>
                        <span className="ml-2 text-gray-900">{routerDetails.architecture}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Test Logs */}
                {showTestLogs && testLogs.length > 0 && (
                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Log Test Koneksi:
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowTestLogs(false)}
                        className="text-xs text-gray-500 hover:text-gray-700"
                      >
                        Sembunyikan
                      </button>
                    </div>
                    <div className="bg-gray-900 text-green-400 p-3 rounded-md text-xs font-mono max-h-48 overflow-y-auto">
                      {testLogs.map((log, index) => (
                        <div key={index} className="mb-1">
                          {log}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false)
                      setTesting(null)
                      setTestLogs([])
                      setRouterDetails(null)
                      setTestPassed(false)
                      setShowTestLogs(false)
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className={`px-4 py-2 rounded-md text-white ${
                      testPassed
                        ? 'bg-primary-600 hover:bg-primary-700'
                        : 'bg-gray-400 hover:bg-gray-500'
                    }`}
                    title={!testPassed ? 'Disarankan test koneksi terlebih dahulu' : ''}
                  >
                    {testPassed ? '✅ Simpan' : '⚠️ Simpan (Belum Test)'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

