import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { isLaunched } from '@/lib/launch'

/**
 * Pre-launch gate.
 * Until LAUNCH_AT (src/lib/launch.ts), every page except /waitlist redirects to /waitlist.
 * Early users get in through a private link:  https://www.kauchy.com/early-access?code=YOUR_CODE
 * which sets a cookie for 30 days. Codes come from the server-only env var EARLY_ACCESS_CODES
 * (comma-separated, e.g. "kauchy-vip,campus-reps"). Removing a code from the list locks
 * out everyone who used it. Set PRELAUNCH_GATE=off to turn the gate off entirely.
 */
const COOKIE = 'kauchy_early'
const OPEN_PATHS = ['/waitlist']

/** Codes are matched case-insensitively; stray quotes or spaces from the hosting dashboard are ignored. */
function normalise(code: string): string {
  return code.trim().replace(/^["']+|["']+$/g, '').trim().toLowerCase()
}

function validCodes(): string[] {
  return (process.env.EARLY_ACCESS_CODES || '')
    .split(/[,\n]/)
    .map(normalise)
    .filter(Boolean)
}

export function middleware(request: NextRequest) {
  if (process.env.PRELAUNCH_GATE === 'off' || isLaunched()) return NextResponse.next()

  const { pathname, searchParams } = request.nextUrl
  const codes = validCodes()

  // Early-access link: /early-access?code=...
  if (pathname === '/early-access') {
    const code = normalise(searchParams.get('code') || '')
    const url = request.nextUrl.clone()
    url.search = ''
    if (code && codes.includes(code)) {
      url.pathname = '/'
      const res = NextResponse.redirect(url)
      res.cookies.set(COOKIE, code, {
        httpOnly: true,
        secure: request.nextUrl.protocol === 'https:',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      })
      return res
    }
    url.pathname = '/waitlist'
    return NextResponse.redirect(url)
  }

  if (OPEN_PATHS.some(p => pathname === p || pathname.startsWith(p + '/'))) return NextResponse.next()

  const cookieCode = normalise(request.cookies.get(COOKIE)?.value || '')
  if (cookieCode && codes.includes(cookieCode)) return NextResponse.next()

  const url = request.nextUrl.clone()
  url.pathname = '/waitlist'
  url.search = ''
  return NextResponse.redirect(url)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     * - public files (having an extension)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\..*).*)',
  ],
}
