'use client';

import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';

interface BarcodeScannerProps {
  onScanSuccess: (barcode: string) => void;
  onClose: () => void;
}

export default function BarcodeScanner({ onScanSuccess, onClose }: BarcodeScannerProps) {
  const [error, setError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasScannedRef = useRef(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let animationFrameId: number;
    let zxingControls: { stop: () => void } | null = null;

    const triggerSuccess = (code: string) => {
      if (hasScannedRef.current) return;
      hasScannedRef.current = true;
      if (navigator.vibrate) navigator.vibrate(80);
      onScanSuccess(code);
    };

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        // 1. Priorité à l'API native du navigateur (ultra-rapide sur Android/Chrome)
        if ('BarcodeDetector' in window) {
          // @ts-expect-error BarcodeDetector n'est pas encore dans les types TS standard
          const detector = new window.BarcodeDetector({
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'],
          });

          const detectLoop = async () => {
            if (hasScannedRef.current || !videoRef.current) return;
            try {
              const barcodes = await detector.detect(videoRef.current);
              if (barcodes.length > 0 && barcodes[0].rawValue) {
                triggerSuccess(barcodes[0].rawValue);
                return;
              }
            } catch {
              // Frame ignorée
            }
            animationFrameId = requestAnimationFrame(detectLoop);
          };

          detectLoop();
        } else {
          // 2. Fallback ZXing moderne pour Safari / iOS / Firefox
          const reader = new BrowserMultiFormatReader();
          zxingControls = await reader.decodeFromVideoElement(video, (result) => {
            if (result) {
              triggerSuccess(result.getText());
            }
          });
        }
      } catch {
        setError("Impossible d'accéder à la caméra.");
      }
    };

    startCamera();

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (zxingControls) zxingControls.stop();
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };
  }, [onScanSuccess]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col justify-between p-5 text-white">
      <div className="flex justify-between items-center">
        <span className="font-semibold text-base">Scanner un produit</span>
        <button
          onClick={onClose}
          className="px-4 py-1.5 rounded-full bg-white/15 text-sm font-medium"
        >
          Fermer
        </button>
      </div>

      <div className="w-full max-w-sm mx-auto flex flex-col items-center my-auto relative">
        {error ? (
          <div className="bg-red-500/20 border border-red-400 text-red-100 p-4 rounded-2xl text-sm text-center">
            {error}
          </div>
        ) : (
          <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-stone-900">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            {/* Viseur visuel purement décoratif (ne restreint pas la zone de détection) */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-64 h-32 border-2 border-teal-400 rounded-xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
            </div>
          </div>
        )}
      </div>

      <div className="w-full max-w-sm mx-auto space-y-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (manualCode.trim()) onScanSuccess(manualCode.trim());
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            inputMode="numeric"
            placeholder="Ou tape les chiffres (ex: 7622210449283)"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-stone-400 focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-teal-600 text-sm font-semibold"
          >
            OK
          </button>
        </form>

        <button
          onClick={() => onScanSuccess('')}
          className="w-full py-3 rounded-xl bg-white text-stone-900 font-semibold text-sm"
        >
          Produit frais / Sans code-barres
        </button>
      </div>
    </div>
  );
}