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
          const reader = new BrowserMultiFormatReader();
          zxingControls = await reader.decodeFromVideoElement(video, (result) => {
            if (result) triggerSuccess(result.getText());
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
    <main className="fixed inset-0 z-50 mx-auto flex min-h-screen w-full max-w-3xl flex-col bg-pantry-dark-scanner p-6 text-pantry-cream">
      <header className="relative flex min-h-14 items-center justify-center">
        <button
          type="button"
          onClick={onClose}
          className="absolute left-0 grid h-12 w-12 place-items-center rounded-full border-2 border-pantry-cream bg-transparent text-3xl font-light text-pantry-cream"
          aria-label="Fermer le scanner"
        >
          ×
        </button>
        <p className="m-0 text-base font-bold tracking-widest">SCANNER</p>
      </header>

      <h1 className="mt-8 mb-5 text-4xl leading-tight font-black tracking-tight sm:text-5xl">
        Vise le code-barres
      </h1>

      <div className="relative mx-auto aspect-square w-full max-w-xl overflow-hidden rounded-3xl bg-pantry-viewfinder">
        <video
          ref={videoRef}
          playsInline
          muted
          className="h-full w-full object-cover"
          aria-label="Aperçu de la caméra"
        />
        <div className="pointer-events-none absolute inset-6 flex items-center" aria-hidden="true">
          <div className="absolute inset-0 rounded-3xl border-4 border-dashed border-pantry-yellow" />
          <div className="z-10 mx-6 h-1 w-full rounded-full bg-pantry-red" />
        </div>
        {error && (
          <p className="absolute right-4 bottom-4 left-4 z-20 rounded-xl bg-pantry-dark-scanner/90 p-3 text-center text-sm" role="alert">
            {error}
          </p>
        )}
      </div>

      <p className="my-4 text-center font-mono text-sm tracking-widest text-pantry-caption uppercase">
        Cadre le code, ça se lit tout seul
      </p>
      <p className="mb-2 font-mono text-sm tracking-widest text-pantry-caption uppercase">
        Ou tape les chiffres
      </p>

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
          autoComplete="off"
          placeholder="3017620422003"
          value={manualCode}
          onChange={(e) => setManualCode(e.target.value)}
          className="min-h-14 min-w-0 flex-1 rounded-2xl border-2 border-pantry-input-border bg-pantry-cream px-4 text-lg text-pantry-green outline-none focus:ring-2 focus:ring-pantry-yellow"
          aria-label="Code-barres"
        />
        <button type="submit" className="min-h-14 min-w-16 rounded-2xl border-0 bg-pantry-yellow px-4 text-lg font-extrabold text-pantry-green">
          OK
        </button>
      </form>

      <button
        type="button"
        onClick={() => onScanSuccess('')}
        className="mt-auto min-h-16 w-full rounded-2xl border-2 border-pantry-cream bg-transparent px-4 text-lg font-bold text-pantry-cream"
      >
        Produit frais, sans code-barres
      </button>
    </main>
  );
}
