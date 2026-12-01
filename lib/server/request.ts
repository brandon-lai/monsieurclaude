import type { NextRequest } from "next/server"
import { ipKey, shortId } from "./crypto"

export const DEVICE_COOKIE = "mc_device"

/** The client's IP as Vercel reports it, never stored: only its daily keyed hash. */
export function clientIp(req: NextRequest): string {
  return req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "0.0.0.0"
}

/** A random device id in a long-lived cookie, for the per-device limit. */
export function deviceId(req: NextRequest): { id: string; fresh: boolean } {
  const existing = req.cookies.get(DEVICE_COOKIE)?.value
  if (existing && /^[2-9a-zA-Z]{16}$/.test(existing)) return { id: existing, fresh: false }
  return { id: shortId(16), fresh: true }
}

export async function limitKeys(req: NextRequest) {
  const device = deviceId(req)
  return { ip: await ipKey(clientIp(req)), device: `dev:${device.id}`, deviceCookie: device }
}
