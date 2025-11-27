import { RouterOSAPI } from 'node-routeros'

const testConnection = async (
  host: string,
  port: number,
  username: string,
  password: string
) => {
  console.log(`\n=== Testing MikroTik Connection ===`)
  console.log(`Host: ${host}`)
  console.log(`Port: ${port}`)
  console.log(`Username: ${username}`)
  console.log(`Password: ${password ? '***' : '(empty)'}`)
  console.log(`\nAttempting to connect...`)
  
  // Test network connectivity first
  const net = require('net')
  const socket = new net.Socket()
  const networkTest = new Promise((resolve, reject) => {
    socket.setTimeout(3000)
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('timeout', () => {
      socket.destroy()
      reject(new Error('Network timeout - cannot reach host'))
    })
    socket.once('error', (err: any) => {
      socket.destroy()
      reject(new Error(`Network error: ${err.message}`))
    })
    socket.connect(port, host)
  })
  
  try {
    console.log('Testing network connectivity...')
    await networkTest
    console.log('✅ Network reachable')
  } catch (netError: any) {
    console.error('❌ Network test failed:', netError.message)
    console.error('\n💡 Possible causes:')
    console.error('   - Router is not reachable from this computer')
    console.error('   - Wrong IP address')
    console.error('   - Firewall blocking port', port)
    console.error('   - Router is offline')
    throw netError
  }
  
  const client = new RouterOSAPI({
    host,
    port,
    user: username,
    password,
    timeout: 10,
    keepalive: false,
  })

  try {
    console.log('\nAttempting RouterOS API connection...')
    const startTime = Date.now()
    await client.connect()
    const connectTime = Date.now() - startTime
    console.log(`✅ Connected (${connectTime}ms)`)

    console.log('Testing /system/resource/print command...')
    const cmdStart = Date.now()
    const response = await client.write('/system/resource/print', [])
    const cmdTime = Date.now() - cmdStart
    
    const resource = response?.[0] ?? {}
    console.log(`✅ Command OK (${cmdTime}ms)`)
    console.log('Router Info:', {
      version: resource.version,
      uptime: resource.uptime,
      platform: resource.platform,
      boardName: resource['board-name'],
    })

    await client.close()
    const totalTime = Date.now() - startTime
    console.log(`✅ Test completed (${totalTime}ms)`)
    return { success: true, resource }
  } catch (error: any) {
    console.error('❌ Connection failed:', {
      error: error?.message || error,
      code: error?.code,
      name: error?.name,
    })
    try {
      await client.close()
    } catch (closeError) {
      // Ignore
    }
    throw error
  }
}

// Test dengan kredensial dari command line atau default
const host = process.argv[2] || '192.168.5.11'
const port = parseInt(process.argv[3]) || 8728
const username = process.argv[4] || 'admin'
const password = process.argv[5] || ''

testConnection(host, port, username, password)
  .then(() => {
    console.log('✅ Test successful!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Test failed:', error)
    process.exit(1)
  })

