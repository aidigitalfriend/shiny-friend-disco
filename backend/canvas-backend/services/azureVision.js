/**
 * Azure Computer Vision Service
 * Provides image analysis, OCR, captioning, object detection, and content moderation
 * using Azure AI Vision (Image Analysis 4.0).
 * 
 * Env vars: AZURE_CV_ENDPOINT, AZURE_CV_KEY
 */

import { readFile } from 'fs/promises';
import { extname } from 'path';

const ENDPOINT = process.env.AZURE_CV_ENDPOINT;
const KEY = process.env.AZURE_CV_KEY;
const API_VERSION = '2024-02-01';

// Feature name mapping for Azure API
const FEATURE_MAP = {
    caption: 'caption',
    dense_captions: 'denseCaptions',
    tags: 'tags',
    objects: 'objects',
    people: 'people',
    smart_crop: 'smartCrops',
    read: 'read',
};

/**
 * Check if Azure Computer Vision credentials are configured
 */
export function isConfigured() {
    return !!(ENDPOINT && KEY);
}

/**
 * Get content type from file path
 */
function getContentType(filePath) {
    const ext = extname(filePath).toLowerCase();
    const types = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.bmp': 'image/bmp',
        '.webp': 'image/webp',
        '.tiff': 'image/tiff',
        '.tif': 'image/tiff',
    };
    return types[ext] || 'application/octet-stream';
}

/**
 * Analyze an image using Azure Computer Vision 4.0
 * 
 * @param {string} inputPath - Path to the image file, OR a URL string, OR base64 data
 * @param {object} options
 * @param {string[]} options.features - Array of features: caption, dense_captions, tags, objects, people, smart_crop, read
 * @param {string} [options.language='en'] - Language for captions/tags
 * @param {boolean} [options.genderNeutral=true] - Use gender-neutral captions
 * @param {number[]} [options.smartCropAspectRatios=[1.0]] - Aspect ratios for smart cropping
 * @returns {object} Results keyed by feature name
 */
export async function analyzeImage(inputPath, options = {}) {
    if (!isConfigured()) {
        throw new Error('Azure Computer Vision not configured. Set AZURE_CV_ENDPOINT + AZURE_CV_KEY');
    }

    const features = (options.features || ['caption']).map(f => FEATURE_MAP[f] || f);
    const language = options.language || 'en';
    const genderNeutral = options.genderNeutral !== false;

    // Build query params
    const params = new URLSearchParams({
        'api-version': API_VERSION,
        features: features.join(','),
        language,
        'gender-neutral-caption': String(genderNeutral),
    });

    if (features.includes('smartCrops') && options.smartCropAspectRatios) {
        params.set('smartcrops-aspect-ratios', options.smartCropAspectRatios.join(','));
    }

    const url = `${ENDPOINT.replace(/\/$/, '')}/computervision/imageanalysis:analyze?${params}`;

    let body, contentType;

    // Determine input type
    if (inputPath.startsWith('http://') || inputPath.startsWith('https://')) {
        // URL input
        body = JSON.stringify({ url: inputPath });
        contentType = 'application/json';
    } else if (inputPath.startsWith('data:')) {
        // Base64 data URL — extract raw bytes
        const base64Data = inputPath.split(',')[1];
        body = Buffer.from(base64Data, 'base64');
        contentType = 'application/octet-stream';
    } else {
        // File path
        body = await readFile(inputPath);
        contentType = getContentType(inputPath);
    }

    const res = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': contentType,
            'Ocp-Apim-Subscription-Key': KEY,
        },
        body,
    });

    if (!res.ok) {
        const errText = await res.text();
        console.error(`[AzureVision] API error ${res.status}:`, errText);
        throw new Error(`Azure Vision API error ${res.status}: ${errText}`);
    }

    const data = await res.json();
    const results = {};

    // Map response to friendly result keys
    if (data.captionResult) {
        results.caption = {
            text: data.captionResult.text,
            confidence: data.captionResult.confidence,
        };
    }

    if (data.denseCaptionsResult) {
        results.dense_captions = data.denseCaptionsResult.values.map(v => ({
            text: v.text,
            confidence: v.confidence,
            boundingBox: v.boundingBox,
        }));
    }

    if (data.tagsResult) {
        results.tags = data.tagsResult.values.map(t => ({
            name: t.name,
            confidence: t.confidence,
        }));
    }

    if (data.objectsResult) {
        results.objects = data.objectsResult.values.map(o => ({
            name: o.tags?.[0]?.name || 'unknown',
            confidence: o.tags?.[0]?.confidence || 0,
            boundingBox: o.boundingBox,
        }));
    }

    if (data.peopleResult) {
        results.people = data.peopleResult.values.map(p => ({
            confidence: p.confidence,
            boundingBox: p.boundingBox,
        }));
    }

    if (data.smartCropsResult) {
        results.smart_crop = data.smartCropsResult.values.map(c => ({
            aspectRatio: c.aspectRatio,
            boundingBox: c.boundingBox,
        }));
    }

    if (data.readResult) {
        const lines = [];
        const words = [];
        for (const block of data.readResult.blocks || []) {
            for (const line of block.lines || []) {
                lines.push({
                    text: line.text,
                    boundingPolygon: line.boundingPolygon,
                });
                for (const word of line.words || []) {
                    words.push({
                        text: word.text,
                        confidence: word.confidence,
                        boundingPolygon: word.boundingPolygon,
                    });
                }
            }
        }
        results.read = {
            text: lines.map(l => l.text).join('\n'),
            lines,
            words,
            wordCount: words.length,
        };
        // Also expose as 'ocr' alias
        results.ocr = results.read;
    }

    if (data.metadata) {
        results.imageMetadata = {
            width: data.metadata.width,
            height: data.metadata.height,
        };
    }

    return results;
}

/**
 * Moderate an image for adult/racy/gory content
 * Uses the Content Safety image analysis endpoint
 * 
 * @param {string} inputPath - Path to image file, URL, or base64
 * @returns {{ adult: boolean, racy: boolean, gory: boolean, categories: object }}
 */
export async function moderateImage(inputPath) {
    if (!isConfigured()) {
        throw new Error('Azure Computer Vision not configured');
    }

    // Use Content Safety endpoint if available, otherwise fall back to CV analysis
    const contentSafetyEndpoint = process.env.AZURE_CONTENT_SAFETY_ENDPOINT;
    const contentSafetyKey = process.env.AZURE_CONTENT_SAFETY_KEY;

    if (contentSafetyEndpoint && contentSafetyKey) {
        // Use Content Safety image moderation
        let imageData;
        if (inputPath.startsWith('http://') || inputPath.startsWith('https://')) {
            // Download and convert to base64
            const imgRes = await fetch(inputPath);
            const buf = Buffer.from(await imgRes.arrayBuffer());
            imageData = buf.toString('base64');
        } else if (inputPath.startsWith('data:')) {
            imageData = inputPath.split(',')[1];
        } else {
            const buf = await readFile(inputPath);
            imageData = buf.toString('base64');
        }

        const url = `${contentSafetyEndpoint.replace(/\/$/, '')}/contentsafety/image:analyze?api-version=2024-09-01`;
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Ocp-Apim-Subscription-Key': contentSafetyKey,
            },
            body: JSON.stringify({
                image: { content: imageData },
                categories: ['Hate', 'SelfHarm', 'Sexual', 'Violence'],
                outputType: 'FourSeverityLevels',
            }),
        });

        if (!res.ok) {
            console.error(`[AzureVision] Image moderation error ${res.status}:`, await res.text());
            return { safe: true, error: 'Moderation API failed' };
        }

        const data = await res.json();
        const categories = {};
        let safe = true;
        for (const item of data.categoriesAnalysis || []) {
            categories[item.category] = item.severity;
            if (item.severity >= 4) safe = false;
        }

        return {
            safe,
            adult: (categories.Sexual || 0) >= 4,
            racy: (categories.Sexual || 0) >= 2,
            gory: (categories.Violence || 0) >= 4,
            categories,
        };
    }

    // Fallback: no moderation available
    return { safe: true, adult: false, racy: false, gory: false, categories: {} };
}
