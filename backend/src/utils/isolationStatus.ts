import { Request } from 'express'
import { prisma } from '../lib/prisma'
import { MikroTikClient } from '../lib/mikrotik'

export interface IsolationDetectionResult {
  isIsolated: boolean
  username: string | null
}

const IGNORED_IPS = new Set(['::1', '127.0.0.1'])

export async function detectIsolationStatus(req: Request): Promise<IsolationDetectionResult> {
  // Read cookies either from cookie-parser or raw header (in case middleware not applied)
  const cookieHeader = req.cookies
    ? req.cookies
    : Object.fromEntries(
        (req.headers.cookie || '')
          .split(';')
          .map((pair) => pair.trim())
          .filter(Boolean)
          .map((pair) => {
            const [key, ...rest] = pair.split('=')
            return [key, rest.join('=')]
          })
      )

  const cookieUsername =
    cookieHeader?.isolir_username || req.headers.cookie?.match(/isolir_username=([^;]+)/)?.[1] || null

  const clientIp =
    (req.headers['x-forwarded-for']?.toString().split(',')[0] || '').trim() ||
    req.ip ||
    (req.connection as any)?.remoteAddress ||
    (req.socket as any)?.remoteAddress ||
    null

  let isIsolated = false
  let isolatedUsername = cookieUsername ? decodeURIComponent(cookieUsername) : null

  const routers = await prisma.router.findMany({ where: { enabled: true } })

  // 1. Check by cookie username if available
  if (isolatedUsername) {
    for (const router of routers) {
      if (isIsolated) break
      try {
        const client = new MikroTikClient({
          host: router.host,
          username: router.username,
          password: router.password,
          port: router.port,
          timeout: 5,
          keepalive: false,
        })

        await client.connect()
        const userIsolated = await client.getHotspotUserStatus(isolatedUsername)
        await client.disconnect()

        if (userIsolated) {
          isIsolated = true
          break
        }
      } catch (error) {
        console.warn(`detectIsolationStatus cookie-check error on router ${router.name}:`, (error as any)?.message)
      }
    }
  }

  // 2. If not isolated yet, check via active session by IP
  if (!isIsolated && clientIp && !IGNORED_IPS.has(clientIp)) {
    for (const router of routers) {
      if (isIsolated) break
      try {
        const client = new MikroTikClient({
          host: router.host,
          username: router.username,
          password: router.password,
          port: router.port,
          timeout: 5,
          keepalive: false,
        })

        await client.connect()
        const session = await client.getHotspotActiveByIp(clientIp)

        if (session?.user) {
          const userIsolated = await client.getHotspotUserStatus(session.user)
          await client.disconnect()

          if (userIsolated) {
            isIsolated = true
            isolatedUsername = session.user
            break
          }
        } else {
          await client.disconnect()
        }
      } catch (error) {
        console.warn(`detectIsolationStatus IP-check error on router ${router.name}:`, (error as any)?.message)
      }
    }
  }

  return {
    isIsolated,
    username: isIsolated ? isolatedUsername : null,
  }
}





