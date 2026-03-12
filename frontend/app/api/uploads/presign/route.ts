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

const ALLOWED_CONTENT_TYPES = new Set([
  'image/jpeg','image/png','image/gif','image/webp','image/svg+xml','image/bmp','image/tiff',
  'application/pdf','text/plain','text/markdown','text/csv','application/json',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/html','text/css','text/javascript','application/javascript',
  'audio/mpeg','audio/wav','audio/webm','audio/ogg','audio/mp4',
  'video/mp4','video/webm','video/ogg',
  'application/zip','application/x-zip-compressed',
  'application/octet-stream',
]);

const SERVER_MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

function sanitizeFilename(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function POST(request: NextRequest) {
  if (!bucket || !region) {
    return NextResponse.json(
      { message: 'S3 is not configured. Set S3_REGION and S3_UPLOAD_BUCKET env vars.' },
      { status: 500 }
    );
  }

  try {
    const { filename, contentType, size } = await request.json();

    if (!filename || !contentType) {
      return NextResponse.json(
        { message: 'filename and contentType are required' },
        { status: 400 }
      );
    }

    const normalizedType = String(contentType).split(';')[0].trim().toLowerCase();
    if (!ALLOWED_CONTENT_TYPES.has(normalizedType) && !normalizedType.startsWith('text/')) {
      return NextResponse.json(
        { message: `File type '${normalizedType}' is not allowed.` },
        { status: 400 }
      );
    }

    if (typeof size === 'number' && size > SERVER_MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { message: 'File exceeds the maximum allowed size of 25 MB.' },
        { status: 400 }
      );
    }

    const safeFilename = sanitizeFilename(filename);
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
