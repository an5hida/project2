'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PixelButton, PixelBadge } from '@/components/ui/pixel';
import { PixelIcon } from '@/components/icons/pixel-icon';
import { cn } from '@/lib/utils';

export type CapturedPhoto = {
  blob: Blob;
  previewUrl: string;
};

interface CameraCaptureProps {
  open: boolean;
  onClose: () => void;
  onCapture: (photo: CapturedPhoto) => void;
}

export function CameraCapture({ open, onClose, onCapture }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  const startCamera = async (mode: 'user' | 'environment' = facingMode) => {
    setError(null);
    setLoading(true);
    setPhoto(null);
    // stop existing stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1080 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (e: any) {
      if (e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError') {
        setError('Camera permission denied. Enable it in your browser settings.');
      } else if (e?.name === 'NotFoundError' || e?.name === 'DevicesNotFoundError') {
        setError('No camera found. Plug one in or upload a photo instead.');
      } else {
        setError(e?.message ?? 'Failed to open the camera.');
      }
    } finally {
      setLoading(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  // Open camera when modal opens
  useEffect(() => {
    if (open) {
      startCamera();
    } else {
      stopCamera();
      setPhoto(null);
    }
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const capture = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    // Square crop to match snap wall aspect ratio
    const size = Math.min(video.videoWidth, video.videoHeight);
    const sx = (video.videoWidth - size) / 2;
    const sy = (video.videoHeight - size) / 2;
    canvas.width = 640;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Mirror if front facing
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, size, size, 0, 0, canvas.width, canvas.height);
    // Reset transform
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const previewUrl = URL.createObjectURL(blob);
      setPhoto({ blob, previewUrl });
      stopCamera();
    }, 'image/jpeg', 0.9);
  };

  const retake = () => {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(null);
    startCamera();
  };

  const confirm = () => {
    if (!photo) return;
    onCapture(photo);
    // Parent will close after upload
  };

  const flip = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    startCamera(next);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        className="absolute inset-0 bg-black/70"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        initial={{ scale: 0.85, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 10 }}
        transition={{ type: 'spring', stiffness: 400, damping: 22 }}
        className="relative bg-card rounded-md w-full max-w-md"
        style={{ border: '3px solid hsl(var(--foreground))', boxShadow: '6px 6px 0 0 hsl(var(--shadow-color) / 0.6)' }}
      >
        <div
          className="flex items-center justify-between px-4 py-3 border-b-2"
          style={{ borderColor: 'hsl(var(--foreground))' }}
        >
          <div className="flex items-center gap-2">
            <PixelIcon name="snap" size={18} />
            <span className="font-heading font-semibold text-lg">Take a snap</span>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-muted rounded-md">
            <PixelIcon name="close" size={16} />
          </button>
        </div>

        <div className="p-4">
          {error ? (
            <div className="aspect-square rounded-md bg-destructive/10 border-2 border-destructive flex flex-col items-center justify-center p-6 text-center">
              <motion.div animate={{ rotate: [0, -5, 5, 0] }} transition={{ duration: 1, repeat: Infinity }}>
                <PixelIcon name="bell" size={48} className="text-destructive" />
              </motion.div>
              <p className="text-sm text-destructive mt-3 mb-4">{error}</p>
              <PixelButton size="sm" onClick={() => startCamera()}>
                <PixelIcon name="play" size={14} /> Try again
              </PixelButton>
            </div>
          ) : photo ? (
            <div className="aspect-square rounded-md overflow-hidden bg-secondary border-2 border-foreground">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.previewUrl} alt="snap preview" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="relative aspect-square rounded-md overflow-hidden bg-black border-2 border-foreground">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={cn('w-full h-full object-cover', facingMode === 'user' && 'scale-x-[-1]')}
              />
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center text-white">
                  <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}>
                    <PixelIcon name="spark" size={32} />
                  </motion.div>
                </div>
              )}
              {/* Viewfinder overlay — pixel grid corners */}
              <div className="pointer-events-none absolute inset-0">
                {[
                  'top-2 left-2 border-t-2 border-l-2',
                  'top-2 right-2 border-t-2 border-r-2',
                  'bottom-2 left-2 border-b-2 border-l-2',
                  'bottom-2 right-2 border-b-2 border-r-2',
                ].map((cls) => (
                  <div key={cls} className={cn('absolute w-6 h-6 border-white/70', cls)} />
                ))}
              </div>
            </div>
          )}

          <canvas ref={canvasRef} className="hidden" />

          {/* Controls */}
          <div className="mt-4 flex items-center justify-center gap-3">
            {!photo && !error && (
              <>
                <PixelButton variant="secondary" size="icon" onClick={flip} title="Flip camera">
                  <PixelIcon name="arrow" size={16} className="rotate-90" />
                </PixelButton>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={capture}
                  className="w-16 h-16 rounded-full bg-card flex items-center justify-center"
                  style={{ border: '4px solid hsl(var(--primary))', boxShadow: '0 0 0 4px hsl(var(--background))' }}
                  disabled={loading}
                  aria-label="Capture photo"
                >
                  <span className="w-10 h-10 rounded-full bg-primary" />
                </motion.button>
                <PixelButton variant="secondary" size="icon" onClick={onClose} title="Cancel">
                  <PixelIcon name="close" size={16} />
                </PixelButton>
              </>
            )}
            {photo && (
              <>
                <PixelButton variant="secondary" onClick={retake}>
                  <PixelIcon name="arrow" size={14} className="-rotate-180" /> Retake
                </PixelButton>
                <PixelButton onClick={confirm}>
                  <PixelIcon name="check" size={14} /> Use photo
                </PixelButton>
              </>
            )}
          </div>

          {photo && (
            <div className="mt-3 text-center">
              <PixelBadge color="bg-success text-white" size="xs">
                ✓ captured
              </PixelBadge>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
