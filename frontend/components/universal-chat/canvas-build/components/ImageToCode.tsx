'use client';
/**
 * ImageToCode — Upload image and convert to HTML/React code for canvas-build
 * Uses AI vision to analyze UI mockups and generate code
 */
import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Image, Loader2, Sparkles, X } from 'lucide-react';

interface ImageToCodeProps {
  onGenerate: (code: string) => void;
  onClose: () => void;
  outputType?: 'html' | 'react';
}

const ImageToCode: React.FC<ImageToCodeProps> = ({ onGenerate, onClose, outputType = 'html' }) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [outputLanguage, setOutputLanguage] = useState<'html' | 'react'>(outputType);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const imageFile = acceptedFiles[0];
    if (!imageFile) return;
    if (!imageFile.type.startsWith('image/')) { setError('Please upload an image file'); return; }
    if (imageFile.size > 10 * 1024 * 1024) { setError('Image must be less than 10MB'); return; }
    setFile(imageFile);
    setError(null);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(imageFile);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif'] },
    maxFiles: 1,
  });

  const handleGenerate = async () => {
    if (!file || !preview) return;
    setIsGenerating(true);
    setError(null);
    try {
      const base64 = preview.split(',')[1];
      const response = await fetch('/api/canvas/image-to-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ image: base64, mimeType: file.type, language: outputLanguage }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Failed to convert image');
      onGenerate(data.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[#0a0a0a] rounded-3xl shadow-2xl p-8 w-full max-w-lg relative border border-cyan-900/30">
        <button onClick={onClose} className="absolute top-4 right-4 p-2 hover:bg-cyan-500/10 rounded-xl transition-colors">
          <X className="w-5 h-5 text-gray-500" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-gradient-to-br from-cyan-900/50 to-emerald-900/50 rounded-xl">
            <Image className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-200">Image to Code</h2>
            <p className="text-sm text-gray-500">Upload a UI mockup to generate code</p>
          </div>
        </div>

        {/* Output type selector */}
        <div className="flex gap-2 mb-4">
          {(['html', 'react'] as const).map(lang => (
            <button key={lang} onClick={() => setOutputLanguage(lang)} className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${outputLanguage === lang ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'bg-white/[0.04] text-gray-500 border border-white/[0.06] hover:bg-white/[0.06]'}`}>
              {lang === 'html' ? 'HTML/CSS' : 'React/TSX'}
            </button>
          ))}
        </div>

        {/* Upload zone */}
        {!preview ? (
          <div {...getRootProps()} className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors ${isDragActive ? 'border-cyan-500 bg-cyan-500/10' : 'border-white/[0.1] hover:border-cyan-500/50 bg-white/[0.02]'}`}>
            <input {...getInputProps()} />
            <Upload className="w-10 h-10 text-gray-500 mx-auto mb-3" />
            <p className="text-sm text-gray-400">{isDragActive ? 'Drop image here...' : 'Drag & drop or click to upload'}</p>
            <p className="text-xs text-gray-600 mt-1">PNG, JPG, WebP up to 10MB</p>
          </div>
        ) : (
          <div className="relative mb-4">
            <img src={preview} alt="Preview" className="w-full max-h-64 object-contain rounded-xl border border-white/[0.06]" />
            <button onClick={() => { setPreview(null); setFile(null); setError(null); }} className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-black/80 rounded-lg">
              <X className="w-4 h-4 text-gray-300" />
            </button>
          </div>
        )}

        {error && (
          <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {preview && (
          <button onClick={handleGenerate} disabled={isGenerating} className="w-full mt-4 py-3 rounded-xl text-sm font-medium bg-gradient-to-r from-cyan-500 to-emerald-500 text-white disabled:opacity-50 hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
            {isGenerating ? <><Loader2 className="w-4 h-4 animate-spin" />Generating...</> : <><Sparkles className="w-4 h-4" />Generate Code</>}
          </button>
        )}
      </div>
    </div>
  );
};

export default ImageToCode;
