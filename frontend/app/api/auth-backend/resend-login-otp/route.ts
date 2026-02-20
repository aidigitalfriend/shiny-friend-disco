import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const backendBase = process.env.BACKEND_BASE_URL || 'http://127.0.0.1:3005';
    const body = await request.json();

    console.log('[auth-backend/resend-login-otp] Proxying to backend:', backendBase);

    const response = await fetch(`${backendBase}/api/auth/resend-login-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        cookie: request.headers.get('cookie') || '',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = await response.json();
    console.log('[auth-backend/resend-login-otp] Backend response status:', response.status, 'success:', data.success);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('Error proxying /api/auth-backend/resend-login-otp:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to resend OTP - server error' },
      { status: 500 }
    );
  }
}
