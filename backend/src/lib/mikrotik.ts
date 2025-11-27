import { RouterOSAPI } from 'node-routeros'

export interface MikroTikConfig {
  host: string
  username: string
  password: string
  port?: number
  timeout?: number
  keepalive?: boolean
}

export class MikroTikClient {
  private api: RouterOSAPI | null = null
  private config: MikroTikConfig
  private connected: boolean = false

  constructor(config: MikroTikConfig) {
    this.config = {
      ...config,
      port: config.port || 8728,
      timeout: config.timeout || 10, // Default 10 seconds (sama dengan wifi_net)
      keepalive: config.keepalive ?? false,
    }
  }

  async connect(): Promise<void> {
    if (this.connected && this.api) {
      return
    }

    try {
      // Create new client instance setiap kali (seperti wifi_net)
      this.api = new RouterOSAPI({
        host: this.config.host,
        user: this.config.username, // node-routeros menggunakan 'user'
        password: this.config.password,
        port: this.config.port || 8728,
        timeout: this.config.timeout || 10,
        keepalive: this.config.keepalive ?? false,
      })

      // Connect dengan proper error handling
      await this.api.connect()
      this.connected = true
    } catch (error: any) {
      console.error('MikroTik connection error:', error)
      this.connected = false
      this.api = null
      throw new Error(`Failed to connect to MikroTik: ${error.message || error}`)
    }
  }

  async disconnect(): Promise<void> {
    if (this.api && this.connected) {
      try {
        await this.api.close()
      } catch (error) {
        console.error('Error disconnecting:', error)
      }
      this.api = null
      this.connected = false
    }
  }

  private async ensureConnected(): Promise<void> {
    if (!this.connected || !this.api) {
      await this.connect()
    }
  }

  /**
   * Setup firewall rules untuk isolir via IP (address-list)
   * Harus dipanggil sekali sebelum isolir IP pertama kali
   * FOKUS: Isolir dulu, redirect nanti
   */
  async setupIsolirRules(): Promise<void> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    const ADDRESS_LIST_NAME = 'isolir'
    const FIREWALL_COMMENT = 'isolir user'

    try {
      // 1. Cek apakah address-list "isolir" sudah ada
      const addressLists = await this.api.write('/ip/firewall/address-list/print', [
        `?list=${ADDRESS_LIST_NAME}`,
      ])

      if (addressLists.length === 0) {
        // Buat placeholder address-list
        await this.api.write('/ip/firewall/address-list/add', [
          `=list=${ADDRESS_LIST_NAME}`,
          '=address=0.0.0.0',
          '=comment=Placeholder - akan dihapus otomatis',
        ])
        console.log(`✅ Address-list "${ADDRESS_LIST_NAME}" berhasil dibuat`)
      } else {
        console.log(`✅ Address-list "${ADDRESS_LIST_NAME}" sudah ada (${addressLists.length} entries)`)
      }

      // 2. Cek apakah firewall filter rule sudah ada
      const filterRules = await this.api.write('/ip/firewall/filter/print', [
        `?comment=${FIREWALL_COMMENT}`,
      ])

      if (filterRules.length === 0) {
        // Buat firewall filter rule untuk drop traffic dari address-list
        await this.api.write('/ip/firewall/filter/add', [
          '=chain=forward',
          `=src-address-list=${ADDRESS_LIST_NAME}`,
          '=action=drop',
          `=comment=${FIREWALL_COMMENT}`,
        ])
        console.log(`✅ Firewall filter rule berhasil dibuat`)
      } else {
        console.log(`✅ Firewall filter rule sudah ada`)
      }

      // 3. NAT redirect rules - SKIP DULU, fokus isolir dulu
      // Akan diimplementasikan setelah isolir berhasil
      console.log('ℹ️ NAT redirect rules akan di-setup setelah isolir berhasil')

      console.log('✅ Setup isolir rules completed (isolir only, no redirect yet)')
    } catch (error: any) {
      console.error('Setup isolir rules error:', error)
      throw new Error(`Failed to setup isolir rules: ${error.message || error}`)
    }
  }

  /**
   * Upload custom login page ke router via /tool/fetch
   * Login page akan redirect ke error page (path relatif internal)
   */
  async uploadLoginPageToRouter(loginPageUrl: string): Promise<void> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    try {
      // Download login page dari backend server ke router
      // Upload ke flash/hotspot/login.html (lokasi yang digunakan oleh hotspot profile)
      const result = (await this.api.write('/tool/fetch', [
        `=url=${loginPageUrl}`,
        '=dst-path=flash/hotspot/login.html',
        '=keep-result=yes',
      ])) as any
      
      const downloadStatus = Array.isArray(result) ? result[0] : result
      if (downloadStatus && downloadStatus.status === 'finished') {
        console.log(`✅ Login page berhasil di-upload ke router: ${downloadStatus.downloaded || 'OK'}`)
      } else {
        console.log(`✅ Login page upload dipicu (status: ${downloadStatus?.status || 'unknown'})`)
      }

      // Tunggu sebentar sebelum verifikasi ukuran file
      await new Promise(resolve => setTimeout(resolve, 1500))
      try {
        const files = (await this.api.write('/file/print', [
          '?name=flash/hotspot/login.html',
        ])) as any[]

        if (files && files.length > 0) {
          console.log(`✅ Login page siap digunakan (size: ${files[0].size || 'unknown'} bytes)`)
        } else {
          console.warn(`⚠️ File login.html belum terlihat di router (akan dicoba ulang nanti)`)
        }
      } catch (fileError: any) {
        console.warn(`⚠️ Tidak bisa membaca file login.html untuk verifikasi: ${fileError.message}`)
      }
    } catch (error: any) {
      console.warn(`⚠️ Gagal upload login page:`, error.message)
      throw error
    }
  }

  /**
   * Setup hotspot server profile untuk pakai custom login page
   * Parameter html-directory harus di-set di hotspot profile, bukan hotspot server!
   */
  async setupHotspotLoginPage(loginPagePath: string = 'flash/hotspot'): Promise<void> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    try {
      console.log(`🔍 [DEBUG] Setup hotspot login page - Path: ${loginPagePath}`)
      
      // Cek hotspot server untuk mendapatkan profile yang digunakan
      const servers = await this.api.write('/ip/hotspot/print', [])
      console.log(`🔍 [DEBUG] Found ${servers.length} hotspot server(s)`)
      
      if (servers.length === 0) {
        throw new Error('Hotspot server tidak ditemukan')
      }

      const server = servers[0]
      const serverProfile = server.profile || 'default'
      console.log(`🔍 [DEBUG] Hotspot server profile: ${serverProfile}`)
      console.log(`🔍 [DEBUG] Current server config:`, JSON.stringify(server, null, 2))

      // Cek hotspot SERVER profile (bukan user profile!)
      // Path yang benar: /ip/hotspot/profile/print (server profile)
      // Bukan: /ip/hotspot/user/profile/print (user profile)
      const profiles = await this.api.write('/ip/hotspot/profile/print', [
        `?name=${serverProfile}`,
      ])
      
      console.log(`🔍 [DEBUG] Found ${profiles.length} hotspot server profile(s) with name "${serverProfile}"`)
      
      if (profiles.length === 0) {
        // Coba list semua profile untuk debug
        const allProfiles = await this.api.write('/ip/hotspot/profile/print', [])
        console.log(`🔍 [DEBUG] All available server profiles:`, allProfiles.map((p: any) => p.name))
        throw new Error(`Hotspot server profile "${serverProfile}" tidak ditemukan`)
      }

      const profile = profiles[0]
      const profileId = profile['.id']
      console.log(`🔍 [DEBUG] Hotspot server profile ID: ${profileId}`)
      console.log(`🔍 [DEBUG] Current profile config:`, JSON.stringify(profile, null, 2))

      // Update hotspot SERVER profile dengan html-directory
      // Path yang benar: /ip/hotspot/profile/set (server profile)
      try {
        console.log(`🔍 [DEBUG] Attempting to set html-directory=${loginPagePath} on server profile`)
        await this.api.write('/ip/hotspot/profile/set', [
          `=.id=${profileId}`,
          `=html-directory=${loginPagePath}`,
        ])
        console.log(`✅ Hotspot server profile "${serverProfile}" di-update untuk pakai custom login page (directory: ${loginPagePath})`)
      } catch (htmlDirError: any) {
        console.error(`❌ [DEBUG] Failed to set html-directory on server profile:`, {
          message: htmlDirError.message,
          profile: serverProfile,
          profileId: profileId,
          path: loginPagePath
        })
        throw new Error(`Gagal set html-directory pada hotspot server profile: ${htmlDirError.message}`)
      }
    } catch (error: any) {
      console.error(`❌ [DEBUG] Setup hotspot login page error details:`, {
        message: error.message,
        stack: error.stack,
        error: error
      })
      throw error
    }
  }

  /**
   * Setup login page redirect untuk semua user yang terisolir
   * Upload login page dan error page ke router (internal, tanpa hardcode IP)
   * Setup hotspot server profile untuk pakai custom login page
   */
  async setupHotspotLoginPageRedirect(errorPageUrl: string): Promise<void> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    try {
      console.log(`🔍 [DEBUG] Setup hotspot login page redirect started`)
      console.log(`🔍 [DEBUG] Error page URL (backend): ${errorPageUrl}`)

      const url = new URL(errorPageUrl)
      const baseOrigin = `${url.protocol}//${url.hostname}${url.port ? `:${url.port}` : ''}`
      const statusCheckUrl =
        process.env.ISOLIR_STATUS_CHECK_URL || `${baseOrigin}/api/isolations/hotspot/status`

      const loginPageUrl = `${baseOrigin}/public/hotspot-login-redirect.html?errorUrl=${encodeURIComponent(
        errorPageUrl
      )}&statusUrl=${encodeURIComponent(statusCheckUrl)}`

      console.log(`🔍 [DEBUG] Login page template URL: ${loginPageUrl}`)
      console.log(`🔍 [DEBUG] Status check URL: ${statusCheckUrl}`)

      console.log(`🔍 [DEBUG] Uploading login page to router...`)
      await this.uploadLoginPageToRouter(loginPageUrl)

      console.log(`🔍 [DEBUG] Attempting to setup hotspot server profile...`)
      try {
        await this.setupHotspotLoginPage('flash/hotspot')
        console.log(`✅ Login page redirect setup selesai`)
      } catch (setupError: any) {
        console.warn(`⚠️ [DEBUG] Setup hotspot login page failed, but login page is uploaded`)
        console.warn(`⚠️ [DEBUG] Error details:`, {
          message: setupError.message,
          stack: setupError.stack,
        })
      }
    } catch (error: any) {
      console.error(`❌ [DEBUG] Setup login page redirect error details:`, {
        message: error.message,
        stack: error.stack,
        error: error
      })
      throw error
    }
  }

  /**
   * Setup redirect untuk hotspot user yang terisolir
   * Method: Hotspot Login Page Redirect (paling reliable)
   * Kompatibel dengan semua versi RouterOS
   * 
   * Strategy:
   * 1. Upload custom login page ke router (redirect ke error page)
   * 2. Setup hotspot server profile untuk pakai custom login page
   * 3. User yang di-disable akan otomatis redirect ke login page, lalu ke error page
   */
  async setupHotspotRedirect(ipAddress: string, errorPageUrl: string): Promise<void> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    const NAT_COMMENT = 'ISOLIR_HOTSPOT_REDIRECT'
    const IP_BINDING_COMMENT = 'ISOLIR_HOTSPOT_REDIRECT'

    try {
      // Parse error page URL
      const errorPageHost = this.parseHostFromUrl(errorPageUrl)
      const errorPagePort = this.parsePortFromUrl(errorPageUrl) || 80
      const errorPagePath = new URL(errorPageUrl).pathname || '/'

      // 1. Setup Walled Garden untuk error page URL
      // Walled Garden memungkinkan user yang di-disable masih bisa akses URL tertentu
      try {
        // Cek apakah hotspot server ada
        const servers = await this.api.write('/ip/hotspot/print', [])
        if (servers.length > 0) {
          // Cek apakah walled garden sudah ada untuk error page
          const walledGarden = await this.api.write('/ip/hotspot/walled-garden/print', [
            `?dst-host=${errorPageHost}`,
          ])

          if (walledGarden.length === 0) {
            // Tambahkan ke walled garden
            await this.api.write('/ip/hotspot/walled-garden/add', [
              `=dst-host=${errorPageHost}`,
              `=action=allow`,
              `=comment=ISOLIR_ERROR_PAGE`,
            ])
            console.log(`✅ Walled Garden ditambahkan untuk ${errorPageHost}`)
          } else {
            console.log(`✅ Walled Garden untuk ${errorPageHost} sudah ada`)
          }
        }
      } catch (wgError: any) {
        console.warn(`⚠️ Gagal setup Walled Garden:`, wgError.message)
        // Jangan throw, lanjut
      }

      // 2. Upload custom login page ke router (satu kali setup)
      // Login page akan redirect ke error page
      try {
        // Parse login page URL dari error page URL
        const errorUrl = new URL(errorPageUrl)
        const baseOrigin = `${errorUrl.protocol}//${errorUrl.hostname}${errorUrl.port ? `:${errorUrl.port}` : ''}`
        const statusCheckUrl =
          process.env.ISOLIR_STATUS_CHECK_URL || `${baseOrigin}/api/isolations/hotspot/status`
        const loginPageUrl = `${baseOrigin}/public/hotspot-login-redirect.html?errorUrl=${encodeURIComponent(
          errorPageUrl
        )}&statusUrl=${encodeURIComponent(statusCheckUrl)}`
        
        // Cek apakah login page sudah ada di router
        await this.uploadLoginPageToRouter(loginPageUrl)
        await this.setupHotspotLoginPage('flash/hotspot')
      } catch (loginPageError: any) {
        console.warn(`⚠️ Gagal setup login page:`, loginPageError.message)
        // Jangan throw, lanjut ke NAT redirect
      }

      // 3. Setup NAT redirect untuk HTTP/HTTPS (fallback)
      // Redirect semua traffic HTTP/HTTPS ke error page
      try {
        // HTTP redirect (port 80)
        const existingHttpNat = await this.api.write('/ip/firewall/nat/print', [
          `?chain=dstnat`,
          `?src-address=${ipAddress}`,
          `?protocol=tcp`,
          `?dst-port=80`,
          `?comment=${NAT_COMMENT}`,
        ])

        if (existingHttpNat.length === 0) {
          await this.api.write('/ip/firewall/nat/add', [
            '=chain=dstnat',
            `=src-address=${ipAddress}`,
            '=protocol=tcp',
            '=dst-port=80',
            '=action=redirect',
            `=to-ports=${errorPagePort || 80}`,
            `=to-addresses=${errorPageHost}`,
            `=comment=${NAT_COMMENT} HTTP`,
          ])
          console.log(`✅ NAT redirect HTTP untuk ${ipAddress} → ${errorPageHost}:${errorPagePort}`)
        } else {
          console.log(`✅ NAT redirect HTTP untuk ${ipAddress} sudah ada`)
        }

        // HTTPS redirect (port 443)
        const existingHttpsNat = await this.api.write('/ip/firewall/nat/print', [
          `?chain=dstnat`,
          `=src-address=${ipAddress}`,
          `?protocol=tcp`,
          `?dst-port=443`,
          `?comment=${NAT_COMMENT}`,
        ])

        if (existingHttpsNat.length === 0) {
          // Pastikan to-addresses adalah IP address, bukan hostname
          await this.api.write('/ip/firewall/nat/add', [
            '=chain=dstnat',
            `=src-address=${ipAddress}`,
            '=protocol=tcp',
            '=dst-port=443',
            '=action=redirect',
            `=to-ports=${errorPagePort || 80}`,
            `=to-addresses=${errorPageHost}`,
            `=comment=${NAT_COMMENT} HTTPS`,
          ])
          console.log(`✅ NAT redirect HTTPS untuk ${ipAddress} → ${errorPageHost}:${errorPagePort}`)
        } else {
          console.log(`✅ NAT redirect HTTPS untuk ${ipAddress} sudah ada`)
        }
      } catch (natError: any) {
        console.warn(`⚠️ Gagal setup NAT redirect:`, natError.message)
        // Jangan throw, karena IP binding mungkin sudah cukup
      }
    } catch (error: any) {
      console.error('Setup hotspot redirect error:', error)
      throw new Error(`Failed to setup hotspot redirect: ${error.message || error}`)
    }
  }

  /**
   * Isolir device via IP address (untuk PPPoE)
   * FOKUS: IP saja, tidak perlu MAC
   */
  async isolateIp(ipAddress: string, comment?: string): Promise<void> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    const ADDRESS_LIST_NAME = 'isolir'

    try {
      // Validasi IP format
      if (!this.isValidIp(ipAddress)) {
        throw new Error(`Invalid IP address format: ${ipAddress}`)
      }

      // Cek apakah IP sudah ada di address-list
      const existing = await this.api.write('/ip/firewall/address-list/print', [
        `?list=${ADDRESS_LIST_NAME}`,
        `?address=${ipAddress}`,
      ])

      if (existing.length > 0) {
        throw new Error(`IP ${ipAddress} sudah terisolir`)
      }

      // Hapus placeholder 0.0.0.0 jika ada
      try {
        const placeholder = await this.api.write('/ip/firewall/address-list/print', [
          `?list=${ADDRESS_LIST_NAME}`,
          '?address=0.0.0.0',
        ])
        if (placeholder.length > 0) {
          for (const entry of placeholder) {
            if (entry['.id']) {
              await this.api.write('/ip/firewall/address-list/remove', [
                `=.id=${entry['.id']}`,
              ])
            }
          }
          console.log('✅ Placeholder 0.0.0.0 dihapus')
        }
      } catch (error) {
        // Ignore jika tidak ada placeholder
      }

      // Tambahkan IP ke address-list
      await this.api.write('/ip/firewall/address-list/add', [
        `=list=${ADDRESS_LIST_NAME}`,
        `=address=${ipAddress}`,
        `=comment=${comment || `Isolir ${new Date().toISOString()}`}`,
      ])

      console.log(`✅ IP ${ipAddress} ditambahkan ke address-list isolir`)

      // Flush connection tracking untuk IP ini agar rules langsung berlaku
      try {
        await this.api.write('/ip/firewall/connection/remove', [
          `?src-address=${ipAddress}`,
        ])
        console.log(`✅ Connection tracking untuk IP ${ipAddress} di-flush`)
      } catch (flushError) {
        console.warn(`⚠️ Gagal flush connection tracking untuk IP ${ipAddress}:`, flushError)
        // Jangan throw error, karena address-list sudah berhasil ditambahkan
      }
    } catch (error: any) {
      console.error('Isolate IP error:', error)
      throw new Error(`Failed to isolate IP: ${error.message || error}`)
    }
  }

  /**
   * Unisolir device via IP address
   */
  async unisolateIp(ipAddress: string): Promise<number> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    const ADDRESS_LIST_NAME = 'isolir'

    try {
      // Validasi IP format
      if (!this.isValidIp(ipAddress)) {
        throw new Error(`Invalid IP address format: ${ipAddress}`)
      }

      // Cari IP di address-list
      const entries = await this.api.write('/ip/firewall/address-list/print', [
        `?list=${ADDRESS_LIST_NAME}`,
        `?address=${ipAddress}`,
      ])

      if (entries.length === 0) {
        throw new Error(`IP ${ipAddress} tidak ditemukan di address-list isolir`)
      }

      // Hapus semua entries dengan IP tersebut
      let removedCount = 0
      for (const entry of entries) {
        if (entry['.id']) {
          await this.api.write('/ip/firewall/address-list/remove', [
            `=.id=${entry['.id']}`,
          ])
          removedCount++
        }
      }

      console.log(`✅ IP ${ipAddress} dihapus dari address-list isolir (${removedCount} entries)`)

      // Flush connection tracking untuk IP ini agar traffic langsung normal
      try {
        await this.api.write('/ip/firewall/connection/remove', [
          `?src-address=${ipAddress}`,
        ])
        console.log(`✅ Connection tracking untuk IP ${ipAddress} di-flush`)
      } catch (flushError) {
        console.warn(`⚠️ Gagal flush connection tracking untuk IP ${ipAddress}:`, flushError)
        // Jangan throw error, karena address-list sudah berhasil dihapus
      }

      return removedCount
    } catch (error: any) {
      console.error('Unisolate IP error:', error)
      throw new Error(`Failed to unisolate IP: ${error.message || error}`)
    }
  }

  /**
   * Cek apakah IP sedang di-isolir
   */
  async getIpStatus(ipAddress: string): Promise<boolean> {
    await this.ensureConnected()

    if (!this.api) {
      return false
    }

    const ADDRESS_LIST_NAME = 'isolir'

    try {
      const entries = await this.api.write('/ip/firewall/address-list/print', [
        `?list=${ADDRESS_LIST_NAME}`,
        `?address=${ipAddress}`,
      ])
      return Array.isArray(entries) && entries.length > 0
    } catch (error) {
      console.error('IP status check error:', error)
      return false
    }
  }

  /**
   * Get list of isolated IPs from address-list
   */
  async getIsolatedIPs(): Promise<Array<{ ipAddress: string; comment: string }>> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    const ADDRESS_LIST_NAME = 'isolir'

    try {
      const entries = await this.api.write('/ip/firewall/address-list/print', [
        `?list=${ADDRESS_LIST_NAME}`,
      ])

      // Filter out placeholder 0.0.0.0
      return entries
        .filter((entry: any) => entry.address && entry.address !== '0.0.0.0')
        .map((entry: any) => ({
          ipAddress: entry.address,
          comment: entry.comment || '',
        }))
    } catch (error: any) {
      console.error('Get isolated IPs error:', error)
      throw new Error(`Failed to get isolated IPs: ${error.message || error}`)
    }
  }

  /**
   * Validasi format IP address
   */
  private isValidIp(ip: string): boolean {
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
    return ipRegex.test(ip.trim())
  }

  /**
   * Parse host dari URL
   */
  private parseHostFromUrl(url: string): string {
    try {
      if (url.startsWith('http://') || url.startsWith('https://')) {
        const parsed = new URL(url)
        return parsed.hostname
      }
      return url.split(':')[0]
    } catch {
      return url.split(':')[0]
    }
  }

  /**
   * Parse port dari URL
   */
  private parsePortFromUrl(url: string): number {
    try {
      if (url.startsWith('http://') || url.startsWith('https://')) {
        const parsed = new URL(url)
        return parsed.port ? parseInt(parsed.port) : (url.startsWith('https://') ? 443 : 80)
      }
      const parts = url.split(':')
      return parts.length > 1 ? parseInt(parts[1]) : 80
    } catch {
      return 80
    }
  }

  /**
   * Isolir hotspot user berdasarkan name/username
   * Method: Disable user + IP binding untuk redirect ke error page
   */
  async isolateHotspotUser(username: string, comment?: string, errorPageUrl?: string): Promise<void> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    const HOTSPOT_BINDING_COMMENT = 'ISOLIR_HOTSPOT_BINDING'

    try {
      // Cek apakah user exists
      const users = await this.api.write('/ip/hotspot/user/print', [
        `?name=${username}`,
      ])

      if (users.length === 0) {
        throw new Error(`Hotspot user "${username}" tidak ditemukan`)
      }

      const user = users[0]

      if (user.profile === 'isolir-profile' || user.comment?.includes('ISOLIR')) {
        throw new Error(`Hotspot user "${username}" sudah diisolir`)
      }

      // Setup user profile dengan redirect URL ke error page (jika ada)
      // User yang di-disable akan otomatis redirect ke login page, lalu ke error page
      if (errorPageUrl) {
        try {
          // Cek apakah profile isolir sudah ada
          const profileName = 'isolir-profile'
          const existingProfile = await this.api.write('/ip/hotspot/user/profile/print', [
            `?name=${profileName}`,
          ])

          if (existingProfile.length === 0) {
            // Buat profile khusus untuk isolir dengan redirect URL
            await this.api.write('/ip/hotspot/user/profile/add', [
              `=name=${profileName}`,
              `=open-status-page=http-login`,
              `=status-autorefresh=1s`,
              `=shared-users=1`,
              `=rate-limit=0`,
              `=comment=ISOLIR_PROFILE`,
            ])
            console.log(`✅ Profile isolir "${profileName}" dibuat`)
          }

          // Assign profile ke user
          await this.api.write('/ip/hotspot/user/set', [
            `=.id=${user['.id']}`,
            `=profile=${profileName}`,
          ])
          console.log(`✅ Profile isolir di-assign ke user "${username}"`)
        } catch (profileError: any) {
          console.warn(`⚠️ Gagal setup profile isolir:`, profileError.message)
          // Lanjut disable user saja
        }
      }

      const isolationComment = comment || `ISOLIR ${new Date().toISOString()}`
      await this.api.write('/ip/hotspot/user/set', [
        `=.id=${user['.id']}`,
        `=comment=${isolationComment}`,
      ])

      console.log(`✅ Hotspot user "${username}" berhasil diisolir (profile isolir & comment set)`)

      // Setup login page redirect (satu kali untuk semua user)
      // User yang di-disable akan otomatis di-redirect ke login page, lalu ke error page
      if (errorPageUrl) {
        console.log(`🔍 [DEBUG] Starting login page redirect setup for user: ${username}`)
        console.log(`🔍 [DEBUG] Error page URL: ${errorPageUrl}`)
        try {
          await this.setupHotspotLoginPageRedirect(errorPageUrl)
          console.log(`✅ [DEBUG] Login page redirect setup completed successfully`)
        } catch (loginPageError: any) {
          console.error(`❌ [DEBUG] Failed to setup login page redirect:`, {
            message: loginPageError.message,
            stack: loginPageError.stack,
            error: loginPageError
          })
          console.warn(`⚠️ Gagal setup login page redirect: ${loginPageError.message}`)
          console.warn(`⚠️ User sudah di-disable, tapi redirect mungkin tidak bekerja`)
          // Jangan throw error, karena user sudah di-disable
        }
      } else {
        console.warn(`⚠️ [DEBUG] No error page URL provided, skipping login page redirect setup`)
      }

      // Get IP dari active session untuk kick user (jika ada)
      try {
        const activeUsers = await this.api.write('/ip/hotspot/active/print', [
          `?user=${username}`,
        ])

        // Kick user dari session aktif
        for (const activeUser of activeUsers) {
          if (activeUser['.id']) {
            await this.api.write('/ip/hotspot/active/remove', [
              `=.id=${activeUser['.id']}`,
            ])
            console.log(`✅ User "${username}" di-kick dari session aktif`)
          }
        }
      } catch (error) {
        console.warn(`⚠️ Gagal kick user:`, error)
        // Jangan throw error, karena user sudah di-disable
      }
    } catch (error: any) {
      console.error('Isolate hotspot user error:', error)
      throw new Error(`Failed to isolate hotspot user: ${error.message || error}`)
    }
  }

  /**
   * Unisolir hotspot user (enable kembali)
   * Hapus semua IP binding dan NAT redirect yang terkait
   */
  async unisolateHotspotUser(username: string): Promise<void> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    const NAT_COMMENT = 'ISOLIR_HOTSPOT_REDIRECT'
    const IP_BINDING_COMMENT = 'ISOLIR_HOTSPOT_REDIRECT'

    try {
      // Cek apakah user exists
      const users = await this.api.write('/ip/hotspot/user/print', [
        `?name=${username}`,
      ])

      if (users.length === 0) {
        throw new Error(`Hotspot user "${username}" tidak ditemukan`)
      }

      const user = users[0]

      // Cari IP user dari active session, IP binding, atau NAT redirect rules sebelum enable
      // Ini penting untuk cleanup redirect rules
      const userIps: string[] = []

      // 1. Cari dari active session (jika ada)
      try {
        const activeUsers = await this.api.write('/ip/hotspot/active/print', [
          `?user=${username}`,
        ])
        for (const activeUser of activeUsers) {
          const ip = activeUser.address || activeUser['src-address']
          if (ip && !userIps.includes(ip)) {
            userIps.push(ip)
          }
        }
      } catch (error) {
        console.warn('⚠️ Gagal cek active session:', error)
      }

      // 2. Cari dari IP binding dengan comment isolir
      try {
        const bindings = await this.api.write('/ip/hotspot/ip-binding/print', [
          `?comment=${IP_BINDING_COMMENT}`,
        ])
        for (const binding of bindings) {
          const ip = binding.address
          if (ip && !userIps.includes(ip)) {
            userIps.push(ip)
          }
        }
      } catch (error) {
        console.warn('⚠️ Gagal cek IP binding:', error)
      }

      // 3. Cari dari NAT redirect rules dengan comment isolir
      try {
        const natRules = await this.api.write('/ip/firewall/nat/print', [
          `?comment=${NAT_COMMENT}`,
        ])
        for (const rule of natRules) {
          const ip = rule['src-address']
          if (ip && !userIps.includes(ip)) {
            userIps.push(ip)
          }
        }
      } catch (error) {
        console.warn('⚠️ Gagal cek NAT rules:', error)
      }

      // Restore profile default dan clear comment
      await this.api.write('/ip/hotspot/user/set', [
        `=.id=${user['.id']}`,
        '=profile=default',
        '=comment=',
      ])

      console.log(`✅ Hotspot user "${username}" berhasil di-unisolir (profile dikembalikan)`)

      // Cleanup: Hapus SEMUA IP binding dan NAT redirect rules untuk user ini
      try {
        // 1. Hapus SEMUA IP binding untuk IP user (tidak hanya yang punya comment)
        // Ini penting karena IP binding bisa menghalangi login
        for (const ip of userIps) {
          // Hapus semua IP binding untuk IP ini (dengan atau tanpa comment)
          const allBindings = await this.api.write('/ip/hotspot/ip-binding/print', [
            `?address=${ip}`,
          ])
          for (const binding of allBindings) {
            // Hapus jika punya comment isolir ATAU type=redirect (kemungkinan dari isolir)
            if (binding.comment === IP_BINDING_COMMENT || binding.type === 'redirect') {
              if (binding['.id']) {
                await this.api.write('/ip/hotspot/ip-binding/remove', [
                  `=.id=${binding['.id']}`,
                ])
                console.log(`✅ IP Binding dihapus untuk IP ${ip} (${binding.type || 'unknown'})`)
              }
            }
          }
        }

        // 2. Hapus semua IP binding dengan comment isolir (untuk semua IP)
        const bindings = await this.api.write('/ip/hotspot/ip-binding/print', [
          `?comment=${IP_BINDING_COMMENT}`,
        ])
        for (const binding of bindings) {
          if (binding['.id']) {
            await this.api.write('/ip/hotspot/ip-binding/remove', [
              `=.id=${binding['.id']}`,
            ])
            console.log(`✅ IP Binding redirect dihapus (${binding.address || 'all'})`)
          }
        }

        // 3. Hapus NAT redirect rules dengan comment isolir hotspot
        const natRules = await this.api.write('/ip/firewall/nat/print', [
          `?comment=${NAT_COMMENT}`,
        ])
        for (const rule of natRules) {
          if (rule['.id']) {
            await this.api.write('/ip/firewall/nat/remove', [
              `=.id=${rule['.id']}`,
            ])
            console.log(`✅ NAT redirect rule dihapus (${rule['src-address'] || 'all'})`)
          }
        }

        // 4. Hapus NAT rules untuk IP spesifik user
        for (const ip of userIps) {
          const ipNatRules = await this.api.write('/ip/firewall/nat/print', [
            `?src-address=${ip}`,
            `?comment=${NAT_COMMENT}`,
          ])
          for (const rule of ipNatRules) {
            if (rule['.id']) {
              await this.api.write('/ip/firewall/nat/remove', [
                `=.id=${rule['.id']}`,
              ])
              console.log(`✅ NAT redirect rule untuk IP ${ip} dihapus`)
            }
          }
        }

        console.log(`✅ Cleanup IP Binding dan NAT redirect selesai`)
      } catch (error) {
        console.warn('⚠️ Gagal cleanup redirect rules:', error)
        // Jangan throw error, karena user sudah di-enable
      }
    } catch (error: any) {
      console.error('Unisolate hotspot user error:', error)
      throw new Error(`Failed to unisolate hotspot user: ${error.message || error}`)
    }
  }

  /**
   * Cek apakah hotspot user sedang di-isolir (berdasar profile/comment)
   */
  async getHotspotUserStatus(username: string): Promise<boolean> {
    await this.ensureConnected()

    if (!this.api) {
      return false
    }

    try {
      const users = await this.api.write('/ip/hotspot/user/print', [
        `?name=${username}`,
      ])

      if (users.length === 0) {
        return false
      }

      const user = users[0]
      return user.profile === 'isolir-profile' || (user.comment || '').includes('ISOLIR')
    } catch (error) {
      console.error('Hotspot user status check error:', error)
      return false
    }
  }

  /**
   * Get list of hotspot users
   */
  async getHotspotUsers(): Promise<Array<{ name: string; isolated: boolean; comment?: string }>> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    try {
      const users = await this.api.write('/ip/hotspot/user/print', [])

      return users.map((user: any) => ({
        name: user.name || '',
        isolated: user.profile === 'isolir-profile' || (user.comment || '').includes('ISOLIR'),
        comment: user.comment || '',
      }))
    } catch (error: any) {
      console.error('Get hotspot users error:', error)
      throw new Error(`Failed to get hotspot users: ${error.message || error}`)
    }
  }

  /**
   * Get hotspot active session by IP address
   * Untuk detect user yang sedang online berdasarkan IP
   */
  async getHotspotActiveByIp(ipAddress: string): Promise<{ user: string; macAddress?: string; uptime?: string } | null> {
    await this.ensureConnected()

    if (!this.api) {
      return null
    }

    try {
      const activeSessions = await this.api.write('/ip/hotspot/active/print', [
        `?address=${ipAddress}`,
      ])

      if (activeSessions.length > 0) {
        const session = activeSessions[0]
        return {
          user: session.user || session.name || '',
          macAddress: session['mac-address'] || session['src-mac-address'] || undefined,
          uptime: session.uptime || undefined,
        }
      }

      return null
    } catch (error: any) {
      console.error('Get hotspot active by IP error:', error)
      return null
    }
  }

  /**
   * Check apakah user sedang diisolir (disabled)
   */
  async checkUserIsolation(username: string): Promise<boolean> {
    await this.ensureConnected()

    if (!this.api) {
      return false
    }

    try {
      const users = await this.api.write('/ip/hotspot/user/print', [
        `?name=${username}`,
      ])

      if (users.length === 0) {
        return false
      }

      return users[0].disabled === 'true'
    } catch (error: any) {
      console.error('Check user isolation error:', error)
      return false
    }
  }

  async testConnection(): Promise<{ success: boolean; logs: string[]; error?: string; details?: any }> {
    const logs: string[] = []
    const startTime = Date.now()
    
    // Create fresh client untuk test (seperti wifi_net pattern)
    let testClient: RouterOSAPI | null = null
    
    try {
      logs.push(`[${new Date().toLocaleTimeString()}] Connecting to ${this.config.host}:${this.config.port}...`)
      
      // Create new client instance untuk test (tidak reuse existing)
      testClient = new RouterOSAPI({
        host: this.config.host,
        user: this.config.username,
        password: this.config.password,
        port: this.config.port || 8728,
        timeout: this.config.timeout || 10, // Gunakan 10 detik seperti wifi_net
        keepalive: false, // No keepalive untuk test
      })
      
      await testClient.connect()
      const connectTime = Date.now() - startTime
      logs.push(`[${new Date().toLocaleTimeString()}] ✅ Connected (${connectTime}ms)`)
      
      // Langsung execute command (seperti wifi_net)
      const cmdStart = Date.now()
      const systemInfo = await testClient.write('/system/resource/print', [])
      const cmdTime = Date.now() - cmdStart
      
      let routerDetails: any = null
      if (systemInfo && systemInfo[0]) {
        const details = systemInfo[0]
        routerDetails = {
          version: details.version ?? 'N/A',
          uptime: details.uptime ?? 'N/A',
          platform: details.platform ?? 'N/A',
          boardName: details['board-name'] ?? 'N/A',
          architecture: details.cpu ?? details['architecture-name'] ?? 'N/A',
        }
        
        logs.push(`[${new Date().toLocaleTimeString()}] ✅ API OK (${cmdTime}ms)`)
        logs.push(`[${new Date().toLocaleTimeString()}] Version: ${routerDetails.version} | Model: ${routerDetails.boardName}`)
      }
      
      await testClient.close()
      const totalTime = Date.now() - startTime
      logs.push(`[${new Date().toLocaleTimeString()}] ✅ Test completed (${totalTime}ms)`)
      
      return { success: true, logs, details: routerDetails }
    } catch (error: any) {
      const errorMsg = error.message || String(error)
      const totalTime = Date.now() - startTime
      logs.push(`[${new Date().toLocaleTimeString()}] ❌ Failed (${totalTime}ms): ${errorMsg}`)
      
      // Close client jika masih ada
      if (testClient) {
        try {
          await testClient.close()
        } catch (closeError) {
          // Ignore close errors
        }
      }
      
      // Detailed error messages
      if (errorMsg.includes('ECONNREFUSED') || errorMsg.includes('timeout') || errorMsg.includes('Timed out')) {
        logs.push(`[${new Date().toLocaleTimeString()}] 💡 Possible causes:`)
        logs.push(`[${new Date().toLocaleTimeString()}]    - RouterOS API not enabled (IP → Services → API)`)
        logs.push(`[${new Date().toLocaleTimeString()}]    - Wrong IP address or port`)
        logs.push(`[${new Date().toLocaleTimeString()}]    - Firewall blocking port ${this.config.port || 8728}`)
        logs.push(`[${new Date().toLocaleTimeString()}]    - Network connectivity issue`)
      } else if (errorMsg.includes('invalid user name or password') || errorMsg.includes('authentication')) {
        logs.push(`[${new Date().toLocaleTimeString()}] 💡 Possible causes:`)
        logs.push(`[${new Date().toLocaleTimeString()}]    - Wrong username or password`)
        logs.push(`[${new Date().toLocaleTimeString()}]    - User doesn't have API access permission`)
        logs.push(`[${new Date().toLocaleTimeString()}]    - Check user group permissions in RouterOS`)
      } else if (errorMsg.includes('ENOTFOUND') || errorMsg.includes('getaddrinfo')) {
        logs.push(`[${new Date().toLocaleTimeString()}] 💡 Possible causes:`)
        logs.push(`[${new Date().toLocaleTimeString()}]    - Host/IP address not reachable`)
        logs.push(`[${new Date().toLocaleTimeString()}]    - Network connectivity issue`)
        logs.push(`[${new Date().toLocaleTimeString()}]    - DNS resolution failed`)
      }
      
      return { success: false, logs, error: errorMsg }
    }
  }

  // Legacy methods untuk MAC-based (tetap ada untuk backward compatibility)
  async isolateDevice(macAddress: string): Promise<string[]> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    const ruleIds: string[] = []

    try {
      // Block device using firewall filter - input chain
      const inputRule: any = await this.api.write('/ip/firewall/filter/add', [
        '=chain=input',
        `=src-mac-address=${macAddress}`,
        '=action=drop',
        `=comment=Isolir-${macAddress}`,
      ])

      if (inputRule && inputRule['.id']) {
        ruleIds.push(inputRule['.id'])
      }

      // Also block in forward chain
      const forwardRule: any = await this.api.write('/ip/firewall/filter/add', [
        '=chain=forward',
        `=src-mac-address=${macAddress}`,
        '=action=drop',
        `=comment=Isolir-${macAddress}`,
      ])

      if (forwardRule && forwardRule['.id']) {
        ruleIds.push(forwardRule['.id'])
      }

      // Flush connection tracking untuk MAC address agar rules langsung berlaku
      try {
        await this.api.write("/ip/firewall/connection/remove", [
          `?src-mac-address=${macAddress}`,
        ])
        console.log(`✅ Connection tracking untuk MAC ${macAddress} di-flush`)
      } catch (flushError) {
        console.warn(`⚠️ Gagal flush connection tracking untuk MAC ${macAddress}:`, flushError)
        // Jangan throw error, karena firewall rules sudah berhasil dibuat
      }

      return ruleIds
    } catch (error: any) {
      console.error('Isolation error:', error)
      throw new Error(`Failed to isolate device: ${error.message || error}`)
    }
  }

  async unisolateDevice(macAddress: string): Promise<number> {
    await this.ensureConnected()

    if (!this.api) {
      throw new Error('API not connected')
    }

    try {
      // Find and remove firewall rules
      const rules = (await this.api.write('/ip/firewall/filter/print', [
        `?comment=Isolir-${macAddress}`,
      ])) as any[]

      let removedCount = 0
      for (const rule of rules) {
        if (rule['.id']) {
          await this.api.write('/ip/firewall/filter/remove', [
            `=.id=${rule['.id']}`,
          ])
          removedCount++
        }
      }

      // Flush connection tracking untuk MAC address agar traffic langsung normal
      try {
        await this.api.write("/ip/firewall/connection/remove", [
          `?src-mac-address=${macAddress}`,
        ])
        console.log(`✅ Connection tracking untuk MAC ${macAddress} di-flush`)
      } catch (flushError) {
        console.warn(`⚠️ Gagal flush connection tracking untuk MAC ${macAddress}:`, flushError)
        // Jangan throw error, karena firewall rules sudah berhasil dihapus
      }

      return removedCount
    } catch (error: any) {
      console.error('Unisolation error:', error)
      throw new Error(`Failed to unisolate device: ${error.message || error}`)
    }
  }

  async getDeviceStatus(macAddress: string): Promise<boolean> {
    await this.ensureConnected()

    if (!this.api) {
      return false
    }

    try {
      const rules = (await this.api.write('/ip/firewall/filter/print', [
        `?comment=Isolir-${macAddress}`,
      ])) as any[]
      return Array.isArray(rules) && rules.length > 0
    } catch (error) {
      console.error('Status check error:', error)
      return false
    }
  }

  async getActiveDevices(): Promise<any[]> {
    await this.ensureConnected()

    if (!this.api) {
      return []
    }

    try {
      const leases = (await this.api.write('/ip/dhcp-server/lease/print', [])) as any[]
      const hotspotActives = (await this.api.write('/ip/hotspot/active/print', [])) as any[]

      const normalizedLeases = Array.isArray(leases)
        ? leases.map((lease) => ({
            type: 'dhcp',
            id: lease['.id'] || '',
            macAddress: lease['mac-address'] || '',
            ipAddress: lease.address || '',
            status: lease.status || 'unknown',
            hostName: lease['host-name'] || '',
            comment: lease.comment || '',
            expiresAfter: lease['expires-after'] || '',
          }))
        : []

      const normalizedHotspot = Array.isArray(hotspotActives)
        ? hotspotActives.map((session) => ({
            type: 'hotspot',
            id: session['.id'] || '',
            user: session.user || '',
            macAddress: session['mac-address'] || '',
            ipAddress: session.address || '',
            uptime: session.uptime || '',
            loginBy: session['login-by'] || '',
            comment: session.comment || '',
          }))
        : []

      return [...normalizedLeases, ...normalizedHotspot]
    } catch (error) {
      console.error('getActiveDevices error:', (error as any)?.message || error)
      return []
    }
  }
}
