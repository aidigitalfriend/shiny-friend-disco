import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { checkEnvironmentVariables } from '@/lib/environment-checker';

export async function POST(request: NextRequest) {
  try {
    // Check environment first
    const envStatus = checkEnvironmentVariables();
    if (!envStatus.isValid) {
      console.error(
        '❌ Auth login failed - missing environment variables:',
        envStatus.missing
      );
      return NextResponse.json(
        { message: 'Server configuration error' },
        { status: 503 }
      );
    }

    const { email, password } = await request.json();

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { message: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Find user by email using Prisma
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      return NextResponse.json(
        { message: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Check password
    const isPasswordValid = user.password
      ? await bcrypt.compare(password, user.password)
      : false;
    if (!isPasswordValid) {
      return NextResponse.json(
        { message: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Generate secure session ID
    const sessionId = crypto.randomBytes(32).toString('hex');
    const sessionExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Update user with session info and last login time
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        sessionId,
        sessionExpiry,
        lastLoginAt: new Date()
      }
    });

    // Create response without token in JSON (security improvement)
    const response = NextResponse.json(
      {
        message: 'Login successful',
        success: true,
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          name: updatedUser.name,
          authMethod: updatedUser.authMethod,
          createdAt: updatedUser.createdAt,
          lastLoginAt: updatedUser.lastLoginAt,
        },
      },
      { status: 200 }
    );

    // Determine if we're in production (HTTPS)
    const isProduction = request.headers.get('x-forwarded-proto') === 'https' || 
                        request.url.startsWith('https://');
    
    // Set secure HttpOnly session cookies (not accessible to JavaScript)
    // Set both cookie names for compatibility (some code uses session_id, some uses sessionId)
    // Domain set to .onelastai.co for cross-subdomain sharing (e.g., maula.onelastai.co)
    const cookieDomain = isProduction ? '.onelastai.co' : undefined;
    
    // Clear any existing session cookies first to avoid duplicates
    // Delete from both root domain and current domain
    response.cookies.delete('session_id');
    response.cookies.delete('sessionId');
    if (isProduction) {
      // Also try to clear cookies that might be set on onelastai.co without the dot
      response.cookies.set('session_id', '', { maxAge: 0, path: '/', domain: 'onelastai.co' });
      response.cookies.set('sessionId', '', { maxAge: 0, path: '/', domain: 'onelastai.co' });
    }
    
    response.cookies.set('session_id', sessionId, {
      httpOnly: true, // Prevents XSS attacks
      secure: isProduction, // HTTPS in production only
      sameSite: 'lax', // Allow cookies for same-site navigation
      maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
      path: '/',
      domain: cookieDomain,
    });
    
    response.cookies.set('sessionId', sessionId, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
      domain: cookieDomain,
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
