import { Router } from 'express'
import { prisma } from '../lib/prisma'
import { MikroTikClient } from '../lib/mikrotik'

const router = Router()

// Isolate device
router.post('/isolate', async (req, res) => {
  try {
    const { deviceId, macAddress, reason, routerId } = req.body

    if (!deviceId || !macAddress) {
      return res.status(400).json({
        error: 'Device ID and MAC address are required',
      })
    }

    // Get device
    const device = await prisma.device.findUnique({
      where: { id: deviceId },
    })

    if (!device) {
      return res.status(404).json({ error: 'Device not found' })
    }

    // Normalize MAC address
    const normalizedMac = macAddress.toUpperCase().replace(/[:-]/g, ':')

    // Get routers to isolate on
    const routers = routerId
      ? await prisma.router.findMany({
          where: { id: routerId, enabled: true },
        })
      : await prisma.router.findMany({
          where: { enabled: true },
        })

    if (routers.length === 0) {
      return res.status(400).json({ error: 'No active routers found' })
    }

    const results = []

    for (const router of routers) {
      try {
        // Connect to MikroTik and isolate
        const client = new MikroTikClient({
          host: router.host,
          username: router.username,
          password: router.password,
          port: router.port,
          timeout: 10,
          keepalive: false,
        })

        await client.connect()
        const ruleIds = await client.isolateDevice(normalizedMac)
        await client.disconnect()

        // Save to database
        const isolation = await prisma.isolation.upsert({
          where: {
            routerId_deviceId: {
              routerId: router.id,
              deviceId: deviceId,
            },
          },
          update: {
            isActive: true,
            reason: reason || null,
            updatedAt: new Date(),
          },
          create: {
            routerId: router.id,
            deviceId: deviceId,
            isActive: true,
            reason: reason || null,
          },
        })

        results.push({
          router: router.name,
          success: true,
          ruleIds,
          isolation,
        })
      } catch (error: any) {
        console.error(`Error isolating on router ${router.name}:`, error)
        results.push({
          router: router.name,
          success: false,
          error: error.message || 'Unknown error',
        })
      }
    }

    const allSuccess = results.every((r) => r.success)

    res.status(allSuccess ? 200 : 207).json({
      success: allSuccess,
      message: allSuccess
        ? 'Device isolated successfully'
        : 'Device isolated with some errors',
      results,
    })
  } catch (error: any) {
    console.error('Error isolating device:', error)
    res.status(500).json({
      error: error.message || 'Failed to isolate device',
    })
  }
})

// Unisolate device
router.post('/unisolate', async (req, res) => {
  try {
    const { deviceId, macAddress, routerId } = req.body

    if (!deviceId || !macAddress) {
      return res.status(400).json({
        error: 'Device ID and MAC address are required',
      })
    }

    // Normalize MAC address
    const normalizedMac = macAddress.toUpperCase().replace(/[:-]/g, ':')

    // Get routers to unisolate on
    const routers = routerId
      ? await prisma.router.findMany({
          where: { id: routerId, enabled: true },
        })
      : await prisma.router.findMany({
          where: { enabled: true },
        })

    const results = []

    for (const router of routers) {
      try {
        // Connect to MikroTik and unisolate
        const client = new MikroTikClient({
          host: router.host,
          username: router.username,
          password: router.password,
          port: router.port,
          timeout: 10,
          keepalive: false,
        })

        await client.connect()
        const removedCount = await client.unisolateDevice(normalizedMac)
        await client.disconnect()

        // Update database
        await prisma.isolation.updateMany({
          where: {
            routerId: router.id,
            deviceId: deviceId,
            isActive: true,
          },
          data: {
            isActive: false,
            updatedAt: new Date(),
          },
        })

        results.push({
          router: router.name,
          success: true,
          removedCount,
        })
      } catch (error: any) {
        console.error(`Error unisolating on router ${router.name}:`, error)
        results.push({
          router: router.name,
          success: false,
          error: error.message || 'Unknown error',
        })
      }
    }

    const allSuccess = results.every((r) => r.success)

    res.status(allSuccess ? 200 : 207).json({
      success: allSuccess,
      message: allSuccess
        ? 'Device unisolated successfully'
        : 'Device unisolated with some errors',
      results,
    })
  } catch (error: any) {
    console.error('Error unisolating device:', error)
    res.status(500).json({
      error: error.message || 'Failed to unisolate device',
    })
  }
})

// Get isolation history
router.get('/history', async (req, res) => {
  try {
    const isolations = await prisma.isolation.findMany({
      include: {
        device: {
          select: {
            name: true,
            macAddress: true,
          },
        },
        router: {
          select: {
            name: true,
            host: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 100,
    })

    res.json(isolations)
  } catch (error: any) {
    console.error('Error fetching isolation history:', error)
    res.status(500).json({ error: 'Failed to fetch isolation history' })
  }
})

// Setup isolir rules (harus dipanggil sekali sebelum isolir pertama kali)
router.post('/setup/:routerId', async (req, res) => {
  try {
    const { routerId } = req.params

    const router = await prisma.router.findUnique({
      where: { id: routerId },
    })

    if (!router) {
      return res.status(404).json({ error: 'Router not found' })
    }

    const client = new MikroTikClient({
      host: router.host,
      username: router.username,
      password: router.password,
      port: router.port,
      timeout: 10,
      keepalive: false,
    })

    await client.connect()
    await client.setupIsolirRules()
    await client.disconnect()

    res.json({
      success: true,
      message: 'Isolir rules setup completed',
      routerId,
    })
  } catch (error: any) {
    console.error('Error setting up isolir rules:', error)
    res.status(500).json({
      error: error.message || 'Failed to setup isolir rules',
    })
  }
})

// Isolate device via IP (untuk PPPoE/Hotspot)
router.post('/isolate-ip', async (req, res) => {
  try {
    const { routerId, ipAddress, reason, deviceId } = req.body

    if (!routerId || !ipAddress) {
      return res.status(400).json({
        error: 'Router ID and IP address are required',
      })
    }

    // Validasi IP format
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
    if (!ipRegex.test(ipAddress.trim())) {
      return res.status(400).json({
        error: 'Invalid IP address format',
      })
    }

    const router = await prisma.router.findUnique({
      where: { id: routerId },
    })

    if (!router) {
      return res.status(404).json({ error: 'Router not found' })
    }

    const client = new MikroTikClient({
      host: router.host,
      username: router.username,
      password: router.password,
      port: router.port,
      timeout: 10,
      keepalive: false,
    })

    await client.connect()
    
    // Setup rules jika belum ada
    try {
      await client.setupIsolirRules()
    } catch (setupError: any) {
      console.warn('Setup rules warning (mungkin sudah ada):', setupError.message)
    }
    
    // Isolir IP
    await client.isolateIp(ipAddress, reason || `Isolir ${new Date().toISOString()}`)
    await client.disconnect()

    // Save to database jika ada deviceId (optional, untuk tracking)
    // Jika tidak ada deviceId, tetap bisa isolir IP langsung
    if (deviceId) {
      const device = await prisma.device.findUnique({
        where: { id: deviceId },
      })

      if (device) {
        await prisma.isolation.upsert({
          where: {
            routerId_deviceId: {
              routerId: router.id,
              deviceId: deviceId,
            },
          },
          update: {
            isActive: true,
            reason: reason || null,
            updatedAt: new Date(),
          },
          create: {
            routerId: router.id,
            deviceId: deviceId,
            isActive: true,
            reason: reason || null,
          },
        })
      }
    }

    res.json({
      success: true,
      message: `IP ${ipAddress} berhasil diisolir`,
      ipAddress,
      routerId,
    })
  } catch (error: any) {
    console.error('Error isolating IP:', error)
    res.status(500).json({
      error: error.message || 'Failed to isolate IP',
    })
  }
})

// Unisolate device via IP
router.post('/unisolate-ip', async (req, res) => {
  try {
    const { routerId, ipAddress, deviceId } = req.body

    if (!routerId || !ipAddress) {
      return res.status(400).json({
        error: 'Router ID and IP address are required',
      })
    }

    const router = await prisma.router.findUnique({
      where: { id: routerId },
    })

    if (!router) {
      return res.status(404).json({ error: 'Router not found' })
    }

    const client = new MikroTikClient({
      host: router.host,
      username: router.username,
      password: router.password,
      port: router.port,
      timeout: 10,
      keepalive: false,
    })

    await client.connect()
    const removedCount = await client.unisolateIp(ipAddress)
    await client.disconnect()

    // Update database jika ada deviceId
    if (deviceId) {
      await prisma.isolation.updateMany({
        where: {
          routerId: router.id,
          deviceId: deviceId,
          isActive: true,
        },
        data: {
          isActive: false,
          updatedAt: new Date(),
        },
      })
    }

    res.json({
      success: true,
      message: `IP ${ipAddress} berhasil di-unisolir`,
      ipAddress,
      routerId,
      removedCount,
    })
  } catch (error: any) {
    console.error('Error unisolating IP:', error)
    res.status(500).json({
      error: error.message || 'Failed to unisolate IP',
    })
  }
})

// Get list of isolated IPs from router
router.get('/isolated-ips/:routerId', async (req, res) => {
  try {
    const { routerId } = req.params

    const router = await prisma.router.findUnique({
      where: { id: routerId },
    })

    if (!router) {
      return res.status(404).json({ error: 'Router not found' })
    }

    const client = new MikroTikClient({
      host: router.host,
      username: router.username,
      password: router.password,
      port: router.port,
      timeout: 10,
      keepalive: false,
    })

    await client.connect()
    const isolatedIPs = await client.getIsolatedIPs()
    await client.disconnect()

    // Format response
    const formatted = isolatedIPs.map((item) => ({
      ipAddress: item.ipAddress,
      comment: item.comment,
      routerId: router.id,
      routerName: router.name,
    }))

    res.json(formatted)
  } catch (error: any) {
    console.error('Error fetching isolated IPs:', error)
    res.status(500).json({
      error: error.message || 'Failed to fetch isolated IPs',
    })
  }
})

// Check IP isolation status
router.get('/check-ip/:routerId/:ipAddress', async (req, res) => {
  try {
    const { routerId, ipAddress } = req.params

    const router = await prisma.router.findUnique({
      where: { id: routerId },
    })

    if (!router) {
      return res.status(404).json({ error: 'Router not found' })
    }

    const client = new MikroTikClient({
      host: router.host,
      username: router.username,
      password: router.password,
      port: router.port,
      timeout: 10,
      keepalive: false,
    })

    await client.connect()
    const isIsolated = await client.getIpStatus(ipAddress)
    await client.disconnect()

    res.json({
      ipAddress,
      routerId,
      isIsolated,
    })
  } catch (error: any) {
    console.error('Error checking IP status:', error)
    res.status(500).json({
      error: error.message || 'Failed to check IP status',
    })
  }
})

// Isolate hotspot user by name/username
router.post('/isolate-hotspot-user', async (req, res) => {
  try {
    const { routerId, username, reason } = req.body

    if (!routerId || !username) {
      return res.status(400).json({
        error: 'Router ID and username are required',
      })
    }

    const router = await prisma.router.findUnique({
      where: { id: routerId },
    })

    if (!router) {
      return res.status(404).json({ error: 'Router not found' })
    }

    // Get error page URL dari env atau router config
    // Pastikan menggunakan IP address, bukan localhost (router tidak bisa resolve localhost)
    const os = require('os')
    const networkInterfaces = os.networkInterfaces()
    let serverIp = 'localhost'
    for (const interfaceName in networkInterfaces) {
      const interfaces = networkInterfaces[interfaceName]
      for (const iface of interfaces) {
        if (iface.family === 'IPv4' && !iface.internal) {
          serverIp = iface.address
          break
        }
      }
      if (serverIp !== 'localhost') break
    }
    
    const errorPageUrl = process.env.ISOLIR_ERROR_PAGE_URL || 
                        `http://${serverIp}:${process.env.PORT || 3001}/public/isolir-error-page.html`

    const client = new MikroTikClient({
      host: router.host,
      username: router.username,
      password: router.password,
      port: router.port,
      timeout: 10,
      keepalive: false,
    })

    await client.connect()
    await client.isolateHotspotUser(
      username.trim(), 
      reason || `Isolir ${new Date().toISOString()}`,
      errorPageUrl
    )
    await client.disconnect()

    res.json({
      success: true,
      message: `Hotspot user "${username}" berhasil diisolir`,
      username,
      routerId,
    })
  } catch (error: any) {
    console.error('Error isolating hotspot user:', error)
    res.status(500).json({
      error: error.message || 'Failed to isolate hotspot user',
    })
  }
})

// Unisolate hotspot user
router.post('/unisolate-hotspot-user', async (req, res) => {
  try {
    const { routerId, username } = req.body

    if (!routerId || !username) {
      return res.status(400).json({
        error: 'Router ID and username are required',
      })
    }

    const router = await prisma.router.findUnique({
      where: { id: routerId },
    })

    if (!router) {
      return res.status(404).json({ error: 'Router not found' })
    }

    const client = new MikroTikClient({
      host: router.host,
      username: router.username,
      password: router.password,
      port: router.port,
      timeout: 10,
      keepalive: false,
    })

    await client.connect()
    await client.unisolateHotspotUser(username.trim())
    await client.disconnect()

    // Cleanup cookie untuk user yang di-unisolir
    // Cookie akan dihapus saat user akses error page lagi
    // Tapi kita juga bisa cleanup di sini untuk memastikan
    res.clearCookie('isolir_username')
    res.clearCookie('isolir_timestamp')

    res.json({
      success: true,
      message: `Hotspot user "${username}" berhasil di-unisolir`,
      username,
      routerId,
    })
  } catch (error: any) {
    console.error('Error unisolating hotspot user:', error)
    res.status(500).json({
      error: error.message || 'Failed to unisolate hotspot user',
    })
  }
})

// Check isolation status by IP address (untuk error page handler)
router.get('/check-isolation', async (req, res) => {
  try {
    const { ip, routerId } = req.query

    if (!ip) {
      return res.status(400).json({ error: 'IP address is required' })
    }

    // Jika routerId tidak diberikan, cek semua router
    const routers = routerId
      ? await prisma.router.findMany({ where: { id: routerId as string, enabled: true } })
      : await prisma.router.findMany({ where: { enabled: true } })

    if (routers.length === 0) {
      return res.json({ isIsolated: false, message: 'No routers found' })
    }

    // Cek di semua router
    for (const router of routers) {
      try {
        const client = new MikroTikClient({
          host: router.host,
          username: router.username,
          password: router.password,
          port: router.port,
          timeout: 10,
          keepalive: false,
        })

        await client.connect()

        // Cek Hotspot Active session untuk IP ini
        const activeSession = await client.getHotspotActiveByIp(ip as string)

        if (activeSession && activeSession.user) {
          // Cek apakah user diisolir
          const isIsolated = await client.checkUserIsolation(activeSession.user)
          await client.disconnect()

          if (isIsolated) {
            return res.json({
              isIsolated: true,
              username: activeSession.user,
              routerId: router.id,
              routerName: router.name,
            })
          }
        }

        await client.disconnect()
      } catch (error: any) {
        console.warn(`Error checking router ${router.name}:`, error.message)
        // Continue ke router berikutnya
      }
    }

    // Tidak ditemukan user yang terisolir
    res.json({ isIsolated: false })
  } catch (error: any) {
    console.error('Error checking isolation:', error)
    res.status(500).json({ error: error.message || 'Failed to check isolation' })
  }
})

// Check hotspot user isolation status
router.get('/check-hotspot-user/:routerId/:username', async (req, res) => {
  try {
    const { routerId, username } = req.params

    const router = await prisma.router.findUnique({
      where: { id: routerId },
    })

    if (!router) {
      return res.status(404).json({ error: 'Router not found' })
    }

    const client = new MikroTikClient({
      host: router.host,
      username: router.username,
      password: router.password,
      port: router.port,
      timeout: 10,
      keepalive: false,
    })

    await client.connect()
    const isIsolated = await client.getHotspotUserStatus(username)
    await client.disconnect()

    res.json({
      username,
      routerId,
      isIsolated,
    })
  } catch (error: any) {
    console.error('Error checking hotspot user status:', error)
    res.status(500).json({
      error: error.message || 'Failed to check hotspot user status',
    })
  }
})

// Get list of hotspot users
router.get('/hotspot-users/:routerId', async (req, res) => {
  try {
    const { routerId } = req.params

    const router = await prisma.router.findUnique({
      where: { id: routerId },
    })

    if (!router) {
      return res.status(404).json({ error: 'Router not found' })
    }

    const client = new MikroTikClient({
      host: router.host,
      username: router.username,
      password: router.password,
      port: router.port,
      timeout: 10,
      keepalive: false,
    })

    await client.connect()
    const users = await client.getHotspotUsers()
    await client.disconnect()

    res.json(users)
  } catch (error: any) {
    console.error('Error fetching hotspot users:', error)
    res.status(500).json({
      error: error.message || 'Failed to fetch hotspot users',
    })
  }
})

// Get active isolations
router.get('/active', async (req, res) => {
  try {
    const isolations = await prisma.isolation.findMany({
      where: {
        isActive: true,
      },
      include: {
        device: {
          select: {
            name: true,
            macAddress: true,
            ipAddress: true,
          },
        },
        router: {
          select: {
            name: true,
            host: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    })

    res.json(isolations)
  } catch (error: any) {
    console.error('Error fetching active isolations:', error)
    res.status(500).json({ error: 'Failed to fetch active isolations' })
  }
})

export default router

