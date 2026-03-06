import { NextRequest, NextResponse } from 'next/server';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const region = process.env.S3_REGION || process.env.AWS_REGION;
const bucket =
  process.env.S3_UPLOAD_BUCKET ||
  process.env.S3_BUCKET ||
  process.env.AWS_S3_BUCKET;
const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

if (!bucket || !region) {
  console.warn('S3 upload is not configured. Missing bucket or region.');
}

const s3Client = new S3Client({
  region: region || 'ap-southeast-1',
  credentials:
    accessKeyId && secretAccessKey
      ? {
          accessKeyId,
          secretAccessKey,
        }
      : undefined,
});

function sanitizeFilename(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function POST(request: NextRequest) {
  try {
    const { filename, contentType } = await request.json();

    if (!filename || !contentType) {
      return NextResponse.json(
        { message: 'filename and contentType are required' },
        { status: 400 }
      );
    }

    const safeFilename = sanitizeFilename(filename);

    // If S3 is not configured, use local file storage
    if (!bucket || !region) {
      const key = `${Date.now()}-${crypto.randomUUID()}-${safeFilename}`;
      const origin = request.headers.get('origin') || request.headers.get('x-forwarded-proto') + '://' + request.headers.get('host') || '';

      return NextResponse.json({
        uploadUrl: `${origin}/api/uploads/local?key=${encodeURIComponent(key)}`,
        fileUrl: `${origin}/chat-uploads/${key}`,
        key,
        expiresIn: 300,
        storage: 'local',
      });
    }

    const key = `chat-uploads/${Date.now()}-${crypto.randomUUID()}-${safeFilename}`;

    const uploadUrl = await getSignedUrl(
      s3Client,
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        ContentType: contentType,
        // Note: ACL removed - using signed URLs for both upload and download
        // (bucket has "Bucket owner enforced" which disables ACLs)
      }),
      { expiresIn: 300 }
    );

    // Generate a signed URL for reading the file (valid for 7 days)
    // This is necessary because the bucket doesn't have public read access
    const fileUrl = await getSignedUrl(
      s3Client,
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
      { expiresIn: 60 * 60 * 24 * 7 } // 7 days
    );

    return NextResponse.json({
      uploadUrl,
      fileUrl,
      key,
      expiresIn: 300,
    });
  } catch (error) {
    console.error('Presign upload error:', error);
    return NextResponse.json(
      { message: 'Failed to create upload URL' },
      { status: 500 }
    );
  }
}
