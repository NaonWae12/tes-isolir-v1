'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api'

interface Router {
  id: string
  name: string
  host: string
  enabled: boolean
}

interface IsolatedIP {
  ipAddress: string
  routerId: string
  routerName: string
  reason: string | null
  createdAt: string
}

export default function IsolirIP() {
  const [routers, setRouters] = useState<Router[]>([])
  const [loading, setLoading] = useState(true)
  const [isolating, setIsolating] = useState(false)
  const [showIsolirModal, setShowIsolirModal] = useState(false)
  const [showUnisolirModal, setShowUnisolirModal] = useState(false)
  const [formData, setFormData] = useState({
    routerId: '',
    ipAddress: '',
    reason: '',
  })
  const [ipToUnisolir, setIpToUnisolir] = useState<{ ip: string; routerId: string } | null>(null)
  const [isolatedIPs, setIsolatedIPs] = useState<IsolatedIP[]>([])
  const [checkingStatus, setCheckingStatus] = useState<string | null>(null)

  useEffect(() => {
    fetchRouters()
    fetchIsolatedIPs()
  }, [])

  const fetchRouters = async () => {
    try {
      const response = await api.get('/routers')
      setRouters(response.data.filter((r: Router) => r.enabled))
    } catch (error) {
      console.error('Error fetching routers:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchIsolatedIPs = async () => {
    try {
      // Fetch isolated IPs dari semua router
      const allIPs: IsolatedIP[] = []
      
      for (const router of routers) {
        try {
          const response = await api.get(`/isolations/isolated-ips/${router.id}`)
          const routerIPs = response.data.map((item: any) => ({
            ipAddress: item.ipAddress,
            routerId: item.routerId,
            routerName: item.routerName,
            reason: item.comment || null,
            createdAt: new Date().toISOString(), // Router tidak simpan timestamp, jadi pakai sekarang
          }))
          allIPs.push(...routerIPs)
        } catch (error) {
          console.error(`Error fetching IPs from router ${router.name}:`, error)
        }
      }
      
      setIsolatedIPs(allIPs)
    } catch (error) {
      console.error('Error fetching isolated IPs:', error)
    }
  }

  const handleSetupRules = async (routerId: string) => {
    try {
      await api.post(`/isolations/setup/${routerId}`)
      alert('Setup isolir rules berhasil!')
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.error || 'Gagal setup isolir rules'}`)
    }
  }

  const handleIsolir = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.routerId || !formData.ipAddress) {
      alert('Router dan IP Address harus diisi')
      return
    }

    // Validasi IP format
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
    if (!ipRegex.test(formData.ipAddress.trim())) {
      alert('Format IP address tidak valid')
      return
    }

    setIsolating(true)
    try {
      await api.post('/isolations/isolate-ip', {
        routerId: formData.routerId,
        ipAddress: formData.ipAddress.trim(),
        reason: formData.reason || null,
      })
      setShowIsolirModal(false)
      setFormData({ routerId: '', ipAddress: '', reason: '' })
      await fetchIsolatedIPs()
      alert('IP berhasil diisolir!')
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.error || 'Gagal mengisolir IP'}`)
    } finally {
      setIsolating(false)
    }
  }

  const handleUnisolir = async () => {
    if (!ipToUnisolir) return

    setIsolating(true)
    try {
      await api.post('/isolations/unisolate-ip', {
        routerId: ipToUnisolir.routerId,
        ipAddress: ipToUnisolir.ip,
      })
      setShowUnisolirModal(false)
      setIpToUnisolir(null)
      await fetchIsolatedIPs()
      alert('IP berhasil di-unisolir!')
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.error || 'Gagal meng-unisolir IP'}`)
    } finally {
      setIsolating(false)
    }
  }

  const handleCheckStatus = async (routerId: string, ipAddress: string) => {
    setCheckingStatus(ipAddress)
    try {
      const response = await api.get(`/isolations/check-ip/${routerId}/${ipAddress}`)
      const status = response.data.isIsolated ? 'Terisolir' : 'Tidak Terisolir'
      alert(`Status IP ${ipAddress}: ${status}`)
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.error || 'Gagal mengecek status'}`)
    } finally {
      setCheckingStatus(null)
    }
  }

  if (loading) {
    return <div className="text-center py-12">Loading...</div>
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900">Isolir via IP (PPPoE)</h2>
          <p className="mt-1 text-sm text-gray-500">
            Isolir client berdasarkan IP address (untuk PPPoE client)
          </p>
        </div>
        <button
          onClick={() => setShowIsolirModal(true)}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
        >
          + Isolir IP
        </button>
      </div>

      {/* Router Setup Section */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <h3 className="text-sm font-semibold text-blue-900 mb-2">Setup Isolir Rules</h3>
        <p className="text-sm text-blue-700 mb-3">
          Setup isolir rules untuk setiap router (hanya perlu dilakukan sekali per router)
        </p>
        <div className="space-y-2">
          {routers.map((router) => (
            <div key={router.id} className="flex items-center justify-between bg-white p-3 rounded">
              <div>
                <span className="font-medium text-gray-900">{router.name}</span>
                <span className="text-sm text-gray-500 ml-2">({router.host})</span>
              </div>
              <button
                onClick={() => handleSetupRules(router.id)}
                className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
              >
                Setup Rules
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Isolated IPs List */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">IP yang Terisolir</h3>
        </div>
        {isolatedIPs.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            Belum ada IP yang diisolir
          </div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  IP Address
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Router
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Alasan
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tanggal
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isolatedIPs.map((item, index) => (
                <tr key={index}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{item.ipAddress}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.routerName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {item.reason || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(item.createdAt).toLocaleDateString('id-ID')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => {
                        setIpToUnisolir({ ip: item.ipAddress, routerId: item.routerId })
                        setShowUnisolirModal(true)
                      }}
                      className="text-green-600 hover:text-green-900 mr-4"
                    >
                      Unisolir
                    </button>
                    <button
                      onClick={() => handleCheckStatus(item.routerId, item.ipAddress)}
                      disabled={checkingStatus === item.ipAddress}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      {checkingStatus === item.ipAddress ? 'Checking...' : 'Cek Status'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Isolir IP Modal */}
      {showIsolirModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Isolir IP Address</h3>
              <form onSubmit={handleIsolir}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Router <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.routerId}
                    onChange={(e) => setFormData({ ...formData, routerId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">Pilih Router</option>
                    {routers.map((router) => (
                      <option key={router.id} value={router.id}>
                        {router.name} ({router.host})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    IP Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="192.168.1.100"
                    value={formData.ipAddress}
                    onChange={(e) => setFormData({ ...formData, ipAddress: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Format: xxx.xxx.xxx.xxx (contoh: 192.168.1.100)
                  </p>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Alasan (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Tagihan belum dibayar"
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowIsolirModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isolating}
                    className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
                  >
                    {isolating ? 'Mengisolir...' : 'Isolir'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Unisolir Confirmation Modal */}
      {showUnisolirModal && ipToUnisolir && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Unisolir IP</h3>
              <p className="text-sm text-gray-700 mb-4">
                Apakah Anda yakin ingin meng-unisolir IP <strong>{ipToUnisolir.ip}</strong>?
                IP ini akan bisa mengakses internet kembali.
              </p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => {
                    setShowUnisolirModal(false)
                    setIpToUnisolir(null)
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  onClick={handleUnisolir}
                  disabled={isolating}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                >
                  {isolating ? 'Meng-unisolir...' : 'Unisolir'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

