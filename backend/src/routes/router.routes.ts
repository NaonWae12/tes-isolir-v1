import { Router } from 'express'
import { prisma } from '../lib/prisma'
import { MikroTikClient } from '../lib/mikrotik'

const router = Router()

// Get all routers
router.get('/', async (req, res) => {
  try {
    const routers = await prisma.router.findMany({
      select: {
        id: true,
        name: true,
        host: true,
        port: true,
        enabled: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    res.json(routers)
  } catch (error: any) {
    console.error('Error fetching routers:', error)
    res.status(500).json({ error: 'Failed to fetch routers' })
  }
})

// Get router by ID
router.get('/:id', async (req, res) => {
  try {
    const router = await prisma.router.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        name: true,
        host: true,
        port: true,
        enabled: true,
        createdAt: true,
      },
    })

    if (!router) {
      return res.status(404).json({ error: 'Router not found' })
    }

    res.json(router)
  } catch (error: any) {
    console.error('Error fetching router:', error)
    res.status(500).json({ error: 'Failed to fetch router' })
  }
})

// Create new router
router.post('/', async (req, res) => {
  try {
    const { name, host, username, password, port } = req.body

    if (!name || !host || !username || !password) {
      return res.status(400).json({
        error: 'Name, host, username, and password are required',
      })
    }

    const router = await prisma.router.create({
      data: {
        name,
        host,
        username,
        password,
        port: port ? parseInt(port) : 8728,
      },
      select: {
        id: true,
        name: true,
        host: true,
        port: true,
        enabled: true,
        createdAt: true,
      },
    })

    res.status(201).json(router)
  } catch (error: any) {
    console.error('Error creating router:', error)
    res.status(500).json({ error: 'Failed to create router' })
  }
})

// Update router
router.patch('/:id', async (req, res) => {
  try {
    const { enabled, name, host, username, password, port } = req.body

    const updateData: any = {}
    if (enabled !== undefined) updateData.enabled = enabled
    if (name) updateData.name = name
    if (host) updateData.host = host
    if (username) updateData.username = username
    if (password) updateData.password = password
    if (port) updateData.port = parseInt(port)

    const router = await prisma.router.update({
      where: { id: req.params.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        host: true,
        port: true,
        enabled: true,
      },
    })

    res.json(router)
  } catch (error: any) {
    console.error('Error updating router:', error)
    res.status(500).json({ error: 'Failed to update router' })
  }
})

// Delete router
router.delete('/:id', async (req, res) => {
  try {
    await prisma.router.delete({
      where: { id: req.params.id },
    })

    res.json({ message: 'Router deleted successfully' })
  } catch (error: any) {
    console.error('Error deleting router:', error)
    res.status(500).json({ error: 'Failed to delete router' })
  }
})

// Test router connection
router.post('/:id/test', async (req, res) => {
  try {
    console.log(`[TEST] Testing connection for router ID: ${req.params.id}`)
    
    const router = await prisma.router.findUnique({
      where: { id: req.params.id },
    })

    if (!router) {
      console.log(`[TEST] Router not found: ${req.params.id}`)
      return res.status(404).json({ error: 'Router not found' })
    }

    console.log(`[TEST] Router config: ${router.host}:${router.port}, user: ${router.username}`)

    const client = new MikroTikClient({
      host: router.host,
      username: router.username,
      password: router.password,
      port: router.port,
      timeout: 10, // Same as wifi_net default
      keepalive: false, // No keepalive for test
    })

    const result = await client.testConnection()
    
    // Log semua log messages ke console
    console.log(`[TEST] Connection test result:`, result.success ? 'SUCCESS' : 'FAILED')
    result.logs.forEach(log => console.log(`[TEST] ${log}`))
    
    if (result.details) {
      console.log(`[TEST] Router details:`, result.details)
    }

    // Return 200 dengan success flag (seperti wifi_net pattern)
    // Connection failure bukan bad request, jadi return 200 dengan success: false
    res.json({ 
      success: result.success,
      message: result.success ? 'Connection successful' : 'Connection failed',
      logs: result.logs,
      details: result.details,
      error: result.error
    })
  } catch (error: any) {
    console.error('[TEST] Error testing connection:', error)
    // Jika ada error yang tidak ter-handle, return 500
    res.status(500).json({
      success: false,
      error: error.message || 'Connection test failed',
      logs: [`Error: ${error.message || 'Unknown error'}`]
    })
  }
})

// Test connection with custom config (for adding new router)
router.post('/test', async (req, res) => {
  try {
    const { host, username, password, port } = req.body

    console.log(`[TEST] Testing connection with custom config`)
    console.log(`[TEST] Host: ${host}, Port: ${port || 8728}, User: ${username}`)

    if (!host || !username || !password) {
      return res.status(400).json({
        error: 'Host, username, and password are required',
        logs: ['Error: Missing required fields (host, username, password)']
      })
    }

    const client = new MikroTikClient({
      host,
      username,
      password,
      port: port ? parseInt(port) : 8728,
      timeout: 10, // Same as wifi_net default
      keepalive: false, // No keepalive for test
    })

    const result = await client.testConnection()
    
    // Log semua log messages ke console
    console.log(`[TEST] Connection test result:`, result.success ? 'SUCCESS' : 'FAILED')
    result.logs.forEach(log => console.log(`[TEST] ${log}`))
    
    if (result.details) {
      console.log(`[TEST] Router details:`, result.details)
    }

    // Return 200 dengan success flag (connection failure bukan bad request)
    res.json({ 
      success: result.success,
      message: result.success ? 'Connection successful' : 'Connection failed',
      logs: result.logs,
      details: result.details,
      error: result.error
    })
  } catch (error: any) {
    console.error('[TEST] Error testing connection:', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Connection test failed',
      logs: [`Error: ${error.message || 'Unknown error'}`]
    })
  }
})

// Get active devices from router (DHCP leases)
router.get('/:id/devices', async (req, res) => {
  try {
    const router = await prisma.router.findUnique({
      where: { id: req.params.id },
    })

    if (!router) {
      return res.status(404).json({ error: 'Router not found' })
    }

    if (!router.enabled) {
      return res.status(400).json({ error: 'Router is disabled' })
    }

    const client = new MikroTikClient({
      host: router.host,
      username: router.username,
      password: router.password,
      port: router.port,
      timeout: 10,
      keepalive: false,
    })

    const devices = await client.getActiveDevices()
    res.json(devices)
  } catch (error: any) {
    console.error('Error getting active devices:', error)
    res.status(500).json({
      error: error.message || 'Failed to get active devices',
    })
  }
})

export default router

