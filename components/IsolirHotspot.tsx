'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api'

interface Router {
  id: string
  name: string
  host: string
  enabled: boolean
}

interface HotspotUser {
  name: string
  isolated: boolean
  comment?: string
}

export default function IsolirHotspot() {
  const [routers, setRouters] = useState<Router[]>([])
  const [selectedRouter, setSelectedRouter] = useState<string>('')
  const [hotspotUsers, setHotspotUsers] = useState<HotspotUser[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [isolating, setIsolating] = useState(false)
  const [showIsolirModal, setShowIsolirModal] = useState(false)
  const [showUnisolirModal, setShowUnisolirModal] = useState(false)
  const [formData, setFormData] = useState({
    routerId: '',
    username: '',
    reason: '',
  })
  const [userToUnisolir, setUserToUnisolir] = useState<{ username: string; routerId: string } | null>(null)
  const [checkingStatus, setCheckingStatus] = useState<string | null>(null)

  useEffect(() => {
    fetchRouters()
  }, [])

  useEffect(() => {
    if (selectedRouter) {
      fetchHotspotUsers(selectedRouter)
    } else {
      setHotspotUsers([])
    }
  }, [selectedRouter])

  const fetchRouters = async () => {
    try {
      const response = await api.get('/routers')
      setRouters(response.data.filter((r: Router) => r.enabled))
      if (response.data.length > 0) {
        setSelectedRouter(response.data[0].id)
      }
    } catch (error) {
      console.error('Error fetching routers:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchHotspotUsers = async (routerId: string) => {
    setLoadingUsers(true)
    try {
      const response = await api.get(`/isolations/hotspot-users/${routerId}`)
      setHotspotUsers(response.data)
    } catch (error: any) {
      console.error('Error fetching hotspot users:', error)
      alert(`Error: ${error.response?.data?.error || 'Gagal mengambil daftar hotspot users'}`)
      setHotspotUsers([])
    } finally {
      setLoadingUsers(false)
    }
  }

  const handleIsolir = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.routerId || !formData.username) {
      alert('Router dan Username harus diisi')
      return
    }

    setIsolating(true)
    try {
      await api.post('/isolations/isolate-hotspot-user', {
        routerId: formData.routerId,
        username: formData.username.trim(),
        reason: formData.reason || null,
      })
      setShowIsolirModal(false)
      setFormData({ routerId: formData.routerId, username: '', reason: '' })
      await fetchHotspotUsers(formData.routerId)
      alert('Hotspot user berhasil diisolir!')
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.error || 'Gagal mengisolir hotspot user'}`)
    } finally {
      setIsolating(false)
    }
  }

  const handleUnisolir = async () => {
    if (!userToUnisolir) return

    setIsolating(true)
    try {
      await api.post('/isolations/unisolate-hotspot-user', {
        routerId: userToUnisolir.routerId,
        username: userToUnisolir.username,
      })
      setShowUnisolirModal(false)
      setUserToUnisolir(null)
      await fetchHotspotUsers(userToUnisolir.routerId)
      alert('Hotspot user berhasil di-unisolir!')
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.error || 'Gagal meng-unisolir hotspot user'}`)
    } finally {
      setIsolating(false)
    }
  }

  const handleCheckStatus = async (routerId: string, username: string) => {
    setCheckingStatus(username)
    try {
      const response = await api.get(`/isolations/check-hotspot-user/${routerId}/${username}`)
      const status = response.data.isIsolated ? 'Terisolir (profil isolir)' : 'Aktif'
      alert(`Status user "${username}": ${status}`)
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
          <h2 className="text-2xl font-semibold text-gray-900">Isolir Hotspot User</h2>
          <p className="mt-1 text-sm text-gray-500">
            Isolir hotspot user berdasarkan username/name
          </p>
        </div>
        <button
          onClick={() => {
            if (!selectedRouter) {
              alert('Pilih router terlebih dahulu')
              return
            }
            setFormData({ ...formData, routerId: selectedRouter })
            setShowIsolirModal(true)
          }}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
        >
          + Isolir User
        </button>
      </div>

      {/* Router Selection */}
      <div className="bg-white shadow rounded-lg p-4 mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Pilih Router
        </label>
        <select
          value={selectedRouter}
          onChange={(e) => setSelectedRouter(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        >
          <option value="">Pilih Router</option>
          {routers.map((router) => (
            <option key={router.id} value={router.id}>
              {router.name} ({router.host})
            </option>
          ))}
        </select>
        {selectedRouter && (
          <button
            onClick={() => fetchHotspotUsers(selectedRouter)}
            disabled={loadingUsers}
            className="mt-2 text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50"
          >
            {loadingUsers ? 'Loading...' : '🔄 Refresh Users'}
          </button>
        )}
      </div>

      {/* Hotspot Users List */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Daftar Hotspot Users
            {selectedRouter && ` (${hotspotUsers.length} users)`}
          </h3>
        </div>
        {!selectedRouter ? (
          <div className="text-center py-12 text-gray-500">
            Pilih router terlebih dahulu untuk melihat daftar hotspot users
          </div>
        ) : loadingUsers ? (
          <div className="text-center py-12 text-gray-500">
            Loading users...
          </div>
        ) : hotspotUsers.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            Tidak ada hotspot users ditemukan atau hotspot tidak aktif
          </div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Username
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Comment
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {hotspotUsers.map((user, index) => (
                <tr key={index}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{user.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        user.isolated
                          ? 'bg-red-100 text-red-800'
                          : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {user.isolated ? 'Terisolir' : 'Aktif'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.comment || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {user.isolated ? (
                      <button
                        onClick={() => {
                          setUserToUnisolir({ username: user.name, routerId: selectedRouter })
                          setShowUnisolirModal(true)
                        }}
                        className="text-green-600 hover:text-green-900 mr-4"
                      >
                        Unisolir
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setFormData({ routerId: selectedRouter, username: user.name, reason: '' })
                          setShowIsolirModal(true)
                        }}
                        className="text-red-600 hover:text-red-900 mr-4"
                      >
                        Isolir
                      </button>
                    )}
                    <button
                      onClick={() => handleCheckStatus(selectedRouter, user.name)}
                      disabled={checkingStatus === user.name}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      {checkingStatus === user.name ? 'Checking...' : 'Cek Status'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Isolir User Modal */}
      {showIsolirModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Isolir Hotspot User</h3>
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
                    Username <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="username"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Username hotspot user yang akan diisolir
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
      {showUnisolirModal && userToUnisolir && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Unisolir Hotspot User</h3>
              <p className="text-sm text-gray-700 mb-4">
                Apakah Anda yakin ingin meng-unisolir user <strong>{userToUnisolir.username}</strong>?
                User ini akan bisa login hotspot kembali.
              </p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => {
                    setShowUnisolirModal(false)
                    setUserToUnisolir(null)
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

