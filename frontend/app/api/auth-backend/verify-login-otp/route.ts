import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const backendBase = process.env.AUTH_BACKEND_URL || 'http://127.0.0.1:3005';
    const body = await request.json();

    console.log('[auth-backend/verify-login-otp] Proxying to backend:', backendBase);

    // Forward real client IP headers so the backend sees the actual user IP
    const clientIp = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '';

    const response = await fetch(`${backendBase}/api/auth/verify-login-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        cookie: request.headers.get('cookie') || '',
        'x-forwarded-for': clientIp,
        'x-real-ip': request.headers.get('x-real-ip') || clientIp.split(',')[0]?.trim() || '',
        'user-agent': request.headers.get('user-agent') || '',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = await response.json();
    console.log('[auth-backend/verify-login-otp] Backend response status:', response.status, 'success:', data.success);

    // Create response with the same status
    const nextResponse = NextResponse.json(data, { status: response.status });

    // If verification was successful, set the session cookie properly
    if (response.ok && data.success && data.user) {
      const setCookieHeader = response.headers.get('set-cookie');
      console.log('[auth-backend/verify-login-otp] Set-Cookie header:', setCookieHeader);
      
      if (setCookieHeader) {
        const allMatches = [...setCookieHeader.matchAll(/sessionId=([^;,\s]+)/g)];
        const sessionMatch = allMatches.length > 0 ? allMatches[allMatches.length - 1] : null;
        
        if (sessionMatch) {
          const sessionId = sessionMatch[1];
          console.log('[auth-backend/verify-login-otp] Found', allMatches.length, 'sessionId cookies');
          console.log('[auth-backend/verify-login-otp] Using last sessionId:', sessionId.substring(0, 10) + '... (length:', sessionId.length + ')');
          
          const isProduction = request.headers.get('x-forwarded-proto') === 'https' || 
                              request.url.startsWith('https://');
          
          // Set cookies WITH domain to match backend and prevent duplicate cookies
          const cookieDomain = isProduction ? '.onelastai.co' : undefined;
          nextResponse.cookies.set('sessionId', sessionId, {
            httpOnly: true,
            secure: isProduction,
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60,
            path: '/',
            ...(cookieDomain && { domain: cookieDomain }),
          });
          nextResponse.cookies.set('session_id', sessionId, {
            httpOnly: true,
            secure: isProduction,
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60,
            path: '/',
            ...(cookieDomain && { domain: cookieDomain }),
          });

          // Clear stale hostname-scoped cookies (set without domain) to prevent duplicates
          if (isProduction) {
            nextResponse.headers.append('Set-Cookie', 'session_id=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax');
            nextResponse.headers.append('Set-Cookie', 'sessionId=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax');
          }
        } else {
          console.log('[auth-backend/verify-login-otp] Could not parse sessionId from Set-Cookie');
        }
      } else {
        console.log('[auth-backend/verify-login-otp] No Set-Cookie header from backend');
      }
    }

    return nextResponse;
  } catch (error) {
    console.error('Error proxying /api/auth-backend/verify-login-otp:', error);
    return NextResponse.json(
      { success: false, message: 'Email OTP verification failed - server error' },
      { status: 500 }
    );
  }
}
