import { Router } from 'express'
import { prisma } from '../lib/prisma'

const router = Router()

// Get all devices with isolation status
router.get('/', async (req, res) => {
  try {
    const devices = await prisma.device.findMany({
      include: {
        isolations: {
          where: {
            isActive: true,
          },
          take: 1,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    const devicesWithStatus = devices.map((device) => ({
      id: device.id,
      name: device.name,
      macAddress: device.macAddress,
      ipAddress: device.ipAddress,
      description: device.description,
      isIsolated: device.isolations.length > 0,
      createdAt: device.createdAt,
      updatedAt: device.updatedAt,
    }))

    res.json(devicesWithStatus)
  } catch (error: any) {
    console.error('Error fetching devices:', error)
    res.status(500).json({ error: 'Failed to fetch devices' })
  }
})

// Get device by ID
router.get('/:id', async (req, res) => {
  try {
    const device = await prisma.device.findUnique({
      where: { id: req.params.id },
      include: {
        isolations: {
          include: {
            router: {
              select: {
                id: true,
                name: true,
                host: true,
              },
            },
          },
        },
      },
    })

    if (!device) {
      return res.status(404).json({ error: 'Device not found' })
    }

    res.json(device)
  } catch (error: any) {
    console.error('Error fetching device:', error)
    res.status(500).json({ error: 'Failed to fetch device' })
  }
})

// Create new device
router.post('/', async (req, res) => {
  try {
    const { name, macAddress, ipAddress, description } = req.body

    if (!name || !macAddress) {
      return res.status(400).json({
        error: 'Name and MAC address are required',
      })
    }

    // Normalize MAC address
    const normalizedMac = macAddress.toUpperCase().replace(/[:-]/g, ':')

    const device = await prisma.device.create({
      data: {
        name,
        macAddress: normalizedMac,
        ipAddress: ipAddress || null,
        description: description || null,
      },
    })

    res.status(201).json(device)
  } catch (error: any) {
    console.error('Error creating device:', error)
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'MAC address already exists' })
    }
    res.status(500).json({ error: 'Failed to create device' })
  }
})

// Update device
router.patch('/:id', async (req, res) => {
  try {
    const { name, ipAddress, description } = req.body

    const updateData: any = {}
    if (name) updateData.name = name
    if (ipAddress !== undefined) updateData.ipAddress = ipAddress
    if (description !== undefined) updateData.description = description

    const device = await prisma.device.update({
      where: { id: req.params.id },
      data: updateData,
    })

    res.json(device)
  } catch (error: any) {
    console.error('Error updating device:', error)
    res.status(500).json({ error: 'Failed to update device' })
  }
})

// Delete device
router.delete('/:id', async (req, res) => {
  try {
    await prisma.device.delete({
      where: { id: req.params.id },
    })

    res.json({ message: 'Device deleted successfully' })
  } catch (error: any) {
    console.error('Error deleting device:', error)
    res.status(500).json({ error: 'Failed to delete device' })
  }
})

export default router

