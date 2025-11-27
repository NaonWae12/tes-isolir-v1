import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import http from 'http'
import cookieParser from 'cookie-parser'
import routerRoutes from './routes/router.routes'
import deviceRoutes from './routes/device.routes'
import isolationRoutes from './routes/isolation.routes'
import uploadRoutes from './routes/upload.routes'
import { detectIsolationStatus } from './utils/isolationStatus'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}))
app.use(cookieParser())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Error page handler dengan isolation check
// Import isolation routes untuk direct call (lebih efisien)
import { prisma } from './lib/prisma'
import { MikroTikClient } from './lib/mikrotik'

app.get('/public/isolir-error-page.html', async (req, res) => {
  try {
    const result = await detectIsolationStatus(req)
    const cookieUsername = req.cookies?.isolir_username || req.headers.cookie?.match(/isolir_username=([^;]+)/)?.[1]

    if (result.isIsolated && result.username) {
      console.log(`✅ [DEBUG] User ${result.username} is isolated, showing error page`)

      if (!cookieUsername) {
        const expiryDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        res.cookie('isolir_username', result.username, { expires: expiryDate, httpOnly: false, sameSite: 'lax' })
        res.cookie('isolir_timestamp', Date.now().toString(), { expires: expiryDate, httpOnly: false, sameSite: 'lax' })
        console.log(`🍪 [DEBUG] Set isolir cookie for ${result.username}`)
      }

      return res.sendFile('isolir-error-page.html', { root: 'public' })
    }

    if (cookieUsername) {
      res.clearCookie('isolir_username')
      res.clearCookie('isolir_timestamp')
      console.log(`🧹 [DEBUG] Cleaned up isolir cookie for ${cookieUsername} - user is not isolated`)
    }

    console.log(`ℹ️ [DEBUG] User is not isolated, not showing error page`)
    return res.status(404).json({
      error: 'Page not found',
      message: 'User is not isolated',
    })
  } catch (error) {
    console.error('Error in error page handler:', error)
    res.sendFile('isolir-error-page.html', { root: 'public' })
  }
})

// API endpoint for login page to check isolation status
app.get('/api/isolations/hotspot/status', async (req, res) => {
  try {
    const origin = req.headers.origin || req.headers.referer || '*'
    if (origin !== '*') {
      res.header('Access-Control-Allow-Origin', origin)
      res.header('Vary', 'Origin')
    } else {
      res.header('Access-Control-Allow-Origin', '*')
    }
    res.header('Access-Control-Allow-Credentials', 'true')

    if (req.method === 'OPTIONS') {
      return res.sendStatus(204)
    }

    const status = await detectIsolationStatus(req)

    const os = require('os')
    const networkInterfaces = os.networkInterfaces()
    let serverIp = 'localhost'
    for (const interfaceName in networkInterfaces) {
      const interfaces = networkInterfaces[interfaceName]
      if (!interfaces) continue
      for (const iface of interfaces) {
        if (iface.family === 'IPv4' && !iface.internal) {
          serverIp = iface.address
          break
        }
      }
      if (serverIp !== 'localhost') break
    }

    const errorPageUrl =
      process.env.ISOLIR_ERROR_PAGE_URL || `http://${serverIp}:${PORT}/public/isolir-error-page.html`

    res.json({
      isolated: status.isIsolated,
      username: status.username,
      errorPageUrl,
    })
  } catch (error) {
    console.error('Error checking hotspot status:', error)
    res.status(500).json({ isolated: false, error: 'Failed to determine status' })
  }
})

// Serve hotspot login template with dynamic URLs for router download
app.get('/public/hotspot-login-redirect.html', async (req, res) => {
  try {
    const os = require('os')
    const networkInterfaces = os.networkInterfaces()
    let serverIp = 'localhost'
    for (const interfaceName in networkInterfaces) {
      const interfaces = networkInterfaces[interfaceName]
      if (!interfaces) continue
      for (const iface of interfaces) {
        if (iface.family === 'IPv4' && !iface.internal) {
          serverIp = iface.address
          break
        }
      }
      if (serverIp !== 'localhost') break
    }

    const defaultErrorPageUrl =
      process.env.ISOLIR_ERROR_PAGE_URL || `http://${serverIp}:${PORT}/public/isolir-error-page.html`
    const defaultStatusUrl =
      process.env.ISOLIR_STATUS_CHECK_URL || `http://${serverIp}:${PORT}/api/isolations/hotspot/status`

    const errorPageUrl = (req.query.errorUrl as string) || defaultErrorPageUrl
    const statusCheckUrl = (req.query.statusUrl as string) || defaultStatusUrl

    const fs = require('fs')
    const path = require('path')
    const filePath = path.join(__dirname, '../public/hotspot-login-redirect.html')

    let content = fs.readFileSync(filePath, 'utf8')
    content = content
      .replace(/ERROR_PAGE_URL_PLACEHOLDER/g, errorPageUrl)
      .replace(/STATUS_CHECK_URL_PLACEHOLDER/g, statusCheckUrl)

    res.setHeader('Content-Type', 'text/html')
    res.send(content)
  } catch (error) {
    console.error('Error loading login page template:', error)
    res.status(500).send('Error loading login page')
  }
})

// Serve static files lainnya
app.use('/public', express.static('public'))

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Isolir API is running' })
})

app.use('/api/routers', routerRoutes)
app.use('/api/devices', deviceRoutes)
app.use('/api/isolations', isolationRoutes)
app.use('/api/upload', uploadRoutes)

// Error handling
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err)
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  })
})

app.listen(PORT, () => {
  const os = require('os')
  const networkInterfaces = os.networkInterfaces()
  
  // Cari IP address yang bukan localhost
  let serverIp = 'localhost'
  for (const interfaceName in networkInterfaces) {
    const interfaces = networkInterfaces[interfaceName]
    for (const iface of interfaces) {
      // Skip internal (i.e. 127.0.0.1) and non-IPv4 addresses
      if (iface.family === 'IPv4' && !iface.internal) {
        serverIp = iface.address
        break
      }
    }
    if (serverIp !== 'localhost') break
  }
  
  console.log(`🚀 Backend server running on http://localhost:${PORT}`)
  console.log(`🌐 Backend server IP: http://${serverIp}:${PORT}`)
  console.log(`📡 API Health: http://localhost:${PORT}/api/health`)
  console.log(`📄 Error Page: http://localhost:${PORT}/public/isolir-error-page.html`)
  const errorPageUrl = process.env.ISOLIR_ERROR_PAGE_URL || `http://${serverIp}:${PORT}/public/isolir-error-page.html`
  console.log(`🔗 Isolir Error Page URL: ${errorPageUrl}`)
  console.log(`\n💡 TIP: Gunakan IP ${serverIp} untuk akses dari router/MikroTik!`)
})

