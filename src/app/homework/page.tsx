"use client"

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface HomeworkSession {
  id: string;
  title: string | null;
  status: string;
  dueAt: string | null;
  createdAt: string;
  updatedAt: string;
  itemsSummary: {
    total: number;
    highConfidence: number;
    needsConfirmation: number;
    confirmed: number;
  };
}

export default function HomeworkPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<HomeworkSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  useEffect(() => {
    fetchSessions();
  }, []);
  
  const fetchSessions = async () => {
    try {
      const response = await fetch('/api/homework');
      if (!response.ok) {
        if (response.status === 401) {
          router.push('/auth/child-login');
          return;
        }
        throw new Error('Failed to fetch sessions');
      }
      const data = await response.json();
      setSessions(data.sessions || []);
    } catch {
      setError('Failed to load worksheets. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleFileSelect = (file: File | null) => {
    setSelectedFile(file);
    setUploadError(null);
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  };
  
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };
  
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };
  
  const handleUpload = async () => {
    if (!selectedFile) return;
    
    setUploading(true);
    setUploadError(null);
    
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      const response = await fetch('/api/homework/upload', {
        method: 'POST',
        body: formData,
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Upload failed');
      }
      
      // Redirect to worksheet review page
      if (data.redirectTo) {
        router.push(data.redirectTo);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };
  
  const handleManualEntry = () => {
    router.push('/homework/manual');
  };
  
  const handleSessionClick = (sessionId: string) => {
    router.push(`/homework/${sessionId}`);
  };
  
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };
  
  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'OCR_READY': return 'Ready to Solve';
      case 'OCR_NEEDS_CONFIRMATION': return 'Needs Your Check';
      case 'OCR_PENDING': return 'Processing…';
      case 'OCR_MANUAL_FALLBACK': return 'Manual Entry';
      default: return status;
    }
  };
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OCR_READY': return 'var(--status-high-bg, #DCFCE7)';
      case 'OCR_NEEDS_CONFIRMATION': return 'var(--status-med-bg, #FEF3C7)';
      case 'OCR_PENDING': return 'var(--bg-surface)';
      case 'OCR_MANUAL_FALLBACK': return 'var(--bg-elevated)';
      default: return 'var(--bg-surface)';
    }
  };
  
  const getStatusTextColor = (status: string) => {
    switch (status) {
      case 'OCR_READY': return 'var(--status-high-fg, #166534)';
      case 'OCR_NEEDS_CONFIRMATION': return 'var(--status-med-fg, #92400E)';
      case 'OCR_PENDING': return 'var(--text-secondary)';
      case 'OCR_MANUAL_FALLBACK': return 'var(--text-primary)';
      default: return 'var(--text-secondary)';
    }
  };
  
  return (
    <main 
      style={{ 
        padding: '1.5rem', 
        maxWidth: '720px', 
        margin: '0 auto',
        minHeight: '100vh',
      }}
    >
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.5rem', fontWeight: '700' }}>
          Homework
        </h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          Snap a photo of your worksheet or type a problem to get started
        </p>
      </header>
      
      {/* Upload Section */}
      <section aria-labelledby="upload-title" style={{ marginBottom: '2rem' }}>
        <h2 id="upload-title" style={{ margin: '0 0 1rem', fontSize: '1.125rem', fontWeight: '600' }}>
          New Worksheet
        </h2>
        
        <div 
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          style={{
            border: '2px dashed var(--border-default)',
            borderRadius: 'var(--radius-card, 0.75rem)',
            padding: '2rem',
            textAlign: 'center',
            backgroundColor: selectedFile ? 'var(--bg-elevated)' : 'var(--bg-surface)',
            transition: 'border-color 0.2s, background-color 0.2s',
            cursor: selectedFile ? 'default' : 'pointer',
          }}
          role="button"
          tabIndex={selectedFile ? -1 : 0}
          onKeyDown={(e) => { if (!selectedFile && (e.key === 'Enter' || e.key === ' ')) fileInputRef.current?.click(); }}
          aria-label={selectedFile ? 'File selected, click to change' : 'Dropzone for worksheet image, press Enter to select file'}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
            style={{ display: 'none' }}
            id="worksheet-upload"
            disabled={uploading}
          />
          
          {previewUrl ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <img
                src={previewUrl}
                alt="Worksheet preview"
                style={{ 
                  maxWidth: '100%', 
                  maxHeight: '200px', 
                  borderRadius: 'var(--radius-card, 0.75rem)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                }}
              />
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => handleFileSelect(null)}
                  disabled={uploading}
                  className="px-4 py-2 rounded-lg border text-sm font-medium"
                  style={{ minWidth: '44px', minHeight: '44px' }}
                >
                  Change Photo
                </button>
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={uploading}
                  className="px-4 py-2 rounded-lg text-sm font-medium"
                  style={{ 
                    minWidth: '44px', 
                    minHeight: '44px',
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-on-primary)',
                    border: 'none',
                  }}
                >
                  {uploading ? 'Scanning…' : 'Scan Worksheet'}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <svg 
                width="48" 
                height="48" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="1.5"
                style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <p style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>
                Drag & drop a worksheet photo, or click to browse
              </p>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                JPEG, PNG, or WebP · Up to 10 MB
              </p>
              <label htmlFor="worksheet-upload" style={{ cursor: 'pointer' }}>
                <button
                  type="button"
                  disabled={uploading}
                  className="px-4 py-2 rounded-lg border text-sm font-medium"
                  style={{ minWidth: '44px', minHeight: '44px' }}
                >
                  Choose File
                </button>
              </label>
            </div>
          )}
        </div>
        
        {uploadError && (
          <div 
            role="alert"
            style={{ 
              marginTop: '1rem', 
              padding: '1rem', 
              borderRadius: 'var(--radius-card, 0.75rem)',
              backgroundColor: 'var(--status-low-bg, #FEE2E2)',
              color: 'var(--status-low-fg, #991B1B)',
              border: '1px solid var(--status-low-fg, #991B1B)',
            }}
          >
            {uploadError}
          </div>
        )}
        
        <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Or skip the photo and type a problem directly
          </p>
          <button
            type="button"
            onClick={handleManualEntry}
            className="px-4 py-2 rounded-lg border text-sm font-medium"
            style={{ minWidth: '44px', minHeight: '44px' }}
          >
            Type Problem Manually
          </button>
        </div>
      </section>
      
      {/* Recent Worksheets */}
      <section aria-labelledby="recent-title">
        <h2 id="recent-title" style={{ margin: '0 0 1rem', fontSize: '1.125rem', fontWeight: '600' }}>
          Recent Worksheets
        </h2>
        
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            Loading worksheets…
          </div>
        ) : error ? (
          <div 
            role="alert"
            style={{ 
              padding: '1.5rem', 
              borderRadius: 'var(--radius-card, 0.75rem)',
              backgroundColor: 'var(--status-low-bg, #FEE2E2)',
              color: 'var(--status-low-fg, #991B1B)',
              border: '1px solid var(--status-low-fg, #991B1B)',
              textAlign: 'center',
            }}
          >
            {error}
            <button
              type="button"
              onClick={() => { setError(null); setLoading(true); fetchSessions(); }}
              className="mt-2 px-4 py-2 rounded-lg border text-sm font-medium"
              style={{ minWidth: '44px', minHeight: '44px' }}
            >
              Try Again
            </button>
          </div>
        ) : sessions.length === 0 ? (
          <div 
            style={{ 
              padding: '3rem', 
              borderRadius: 'var(--radius-card, 0.75rem)',
              backgroundColor: 'var(--bg-surface)',
              border: '2px dashed var(--border-default)',
              textAlign: 'center',
            }}
          >
            <svg 
              width="48" 
              height="48" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="1.5"
              style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            <p style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: '500' }}>
              No worksheets yet
            </p>
            <p style={{ margin: '0 0 1.5rem', color: 'var(--text-secondary)' }}>
              Got a worksheet? Snap a photo and we&apos;ll check the symbols together — or type a problem to jump right in.
            </p>
            <label htmlFor="worksheet-upload" style={{ cursor: 'pointer' }}>
              <button
                type="button"
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{ 
                  minWidth: '44px', 
                  minHeight: '44px',
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-on-primary)',
                  border: 'none',
                }}
              >
                Add Your First Worksheet
              </button>
            </label>
          </div>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {sessions.map(session => (
              <li key={session.id}>
                <button
                  type="button"
                  onClick={() => handleSessionClick(session.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '1rem 1.25rem',
                    borderRadius: 'var(--radius-card, 0.75rem)',
                    border: '2px solid var(--border-default)',
                    backgroundColor: 'var(--bg-surface)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'border-color 0.2s, box-shadow 0.2s',
                    minHeight: '56px',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent-primary)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-default)'; }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                      <span style={{ fontWeight: '600', fontSize: '1rem', color: 'var(--text-primary)' }}>
                        {session.title || 'Untitled Worksheet'}
                      </span>
                      <span
                        style={{
                          padding: '0.25rem 0.75rem',
                          borderRadius: '9999px',
                          fontSize: '0.75rem',
                          fontWeight: '600',
                          backgroundColor: getStatusColor(session.status),
                          color: getStatusTextColor(session.status),
                        }}
                      >
                        {getStatusLabel(session.status)}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                      {session.itemsSummary.total} problem{session.itemsSummary.total !== 1 ? 's' : ''} • {formatDate(session.createdAt)}
                    </div>
                  </div>
                  <svg 
                    width="20" 
                    height="20" 
                    viewBox="0 0 24 24" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="2"
                    style={{ color: 'var(--text-secondary)', flexShrink: 0, marginLeft: '1rem' }}
                    aria-hidden="true"
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
