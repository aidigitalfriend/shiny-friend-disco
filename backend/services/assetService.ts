/**
 * assetService — Asset (images, fonts, icons) management
 * Upload, list, delete, optimize assets
 */
const API_BASE = '/api/canvas/assets';

export interface Asset {
  id: string;
  name: string;
  url: string;
  thumbnailUrl?: string;
  size: number;
  type: 'image' | 'font' | 'icon' | 'video' | 'other';
  mimeType: string;
  width?: number;
  height?: number;
  uploadedAt: string;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percent: number;
}

export const assetService = {
  async upload(
    file: File,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<Asset> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append('file', file);

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress({
            loaded: e.loaded,
            total: e.total,
            percent: Math.round((e.loaded / e.total) * 100),
          });
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(JSON.parse(xhr.responseText));
        } else {
          reject(new Error(`Upload failed: ${xhr.statusText}`));
        }
      });

      xhr.addEventListener('error', () => reject(new Error('Upload failed')));
      xhr.withCredentials = true;
      xhr.open('POST', `${API_BASE}/upload`);
      xhr.send(formData);
    });
  },

  async list(projectId?: string): Promise<Asset[]> {
    const url = projectId ? `${API_BASE}?projectId=${projectId}` : API_BASE;
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) throw new Error(`Failed to list assets: ${res.statusText}`);
    return res.json();
  },

  async delete(assetId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/${assetId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to delete asset: ${res.statusText}`);
  },

  async optimize(assetId: string, options?: { quality?: number; maxWidth?: number }): Promise<Asset> {
    const res = await fetch(`${API_BASE}/${assetId}/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(options || {}),
    });
    if (!res.ok) throw new Error(`Failed to optimize asset: ${res.statusText}`);
    return res.json();
  },

  /** Get a file type classification */
  getFileType(mimeType: string): Asset['type'] {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.includes('font')) return 'font';
    if (mimeType.includes('svg')) return 'icon';
    return 'other';
  },

  /** Format file size */
  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  },
};

export default assetService;
