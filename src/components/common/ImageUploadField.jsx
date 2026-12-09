import React, { useRef, useState } from 'react';
import { uploadFileToStorage } from '../../firebase/storage';

/**
 * Reusable image uploader with device file upload (click or drag-and-drop),
 * live thumbnail preview, and fallback URL input.
 */
export const ImageUploadField = ({
  label = 'Image',
  value = '',
  onChange,
  storagePath = 'uploads',
  placeholder = 'https://images.unsplash.com/...',
  onUploadingChange,
  onNotify
}) => {
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);

  const isDataUrl = typeof value === 'string' && value.startsWith('data:');

  const setUploadingState = (next) => {
    setIsUploading(next);
    if (onUploadingChange) onUploadingChange(next);
  };

  const processFile = async (file) => {
    if (!file) return;
    setErrorMsg('');
    setPreviewFailed(false);

    if (file.type && !file.type.startsWith('image/')) {
      const msg = 'Please select a valid image file (JPG, PNG, WEBP).';
      setErrorMsg(msg);
      if (onNotify) onNotify(msg, 'error');
      return;
    }

    setUploadingState(true);
    try {
      const uploadedUrl = await uploadFileToStorage(file, storagePath);
      if (uploadedUrl) {
        onChange(uploadedUrl);
        if (onNotify) onNotify('Image uploaded successfully!', 'success');
      }
    } catch (err) {
      const msg = err?.message || 'Failed to upload image. Please try again.';
      setErrorMsg(msg);
      if (onNotify) onNotify(msg, 'error');
    } finally {
      setUploadingState(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (e.target) e.target.value = '';
    await processFile(file);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    await processFile(file);
  };

  return (
    <div className="form-group" style={{ marginBottom: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <label style={{ margin: 0 }}>{label}</label>
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setPreviewFailed(false);
              setErrorMsg('');
            }}
            style={{
              background: 'none',
              border: 'none',
              color: '#EF4444',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
              padding: 0
            }}
          >
            Remove Image
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div
        onClick={() => !isUploading && fileInputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          padding: '10px 12px',
          borderRadius: '12px',
          border: `1.5px dashed ${isDragging ? '#2563EB' : '#CBD5E1'}`,
          background: isDragging ? '#EFF6FF' : '#F8FAFC',
          cursor: isUploading ? 'wait' : 'pointer',
          transition: 'border-color 0.2s ease, background 0.2s ease',
          marginBottom: '8px'
        }}
      >
        <div
          style={{
            width: '76px',
            height: '56px',
            borderRadius: '8px',
            overflow: 'hidden',
            background: '#E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            border: '1px solid #CBD5E1'
          }}
        >
          {value && !previewFailed ? (
            <img
              src={value}
              alt="Preview"
              onError={() => setPreviewFailed(true)}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <span style={{ fontSize: '1.35rem', color: '#64748B' }}>🖼️</span>
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-block',
                padding: '5px 11px',
                borderRadius: '8px',
                background: isUploading ? '#93C5FD' : '#2563EB',
                color: '#FFFFFF',
                fontSize: '0.78rem',
                fontWeight: 700
              }}
            >
              {isUploading ? 'Uploading...' : '📁 Upload Image'}
            </span>
            {isDataUrl && !isUploading && (
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: '#059669',
                  background: '#D1FAE5',
                  padding: '2px 8px',
                  borderRadius: '999px'
                }}
              >
                Uploaded
              </span>
            )}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px' }}>
            Click or drop JPG, PNG, WEBP (max 5MB)
          </div>
        </div>
      </div>

      <input
        type="url"
        className="form-input"
        value={isDataUrl ? '' : value}
        onChange={(e) => {
          setPreviewFailed(false);
          setErrorMsg('');
          onChange(e.target.value);
        }}
        placeholder={isDataUrl ? 'Uploaded from device — or paste an https:// URL to replace' : placeholder}
        disabled={isUploading}
      />

      {errorMsg && (
        <div style={{ color: '#DC2626', fontSize: '0.76rem', fontWeight: 600, marginTop: '4px' }}>
          {errorMsg}
        </div>
      )}
    </div>
  );
};

export default ImageUploadField;
