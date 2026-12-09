'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { X, Camera, AlertTriangle, Loader2 } from 'lucide-react';

interface QRScannerProps {
  onClose: () => void;
}

export default function QRScanner({ onClose }: QRScannerProps) {
  const router = useRouter();
  const scannerRef = useRef<unknown>(null);
  const containerId = 'qr-scanner-container';

  const [status, setStatus] = useState<'loading' | 'scanning' | 'error' | 'success'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [scannedValue, setScannedValue] = useState<string>('');

  useEffect(() => {
    let mounted = true;

    async function initScanner() {
      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        if (!mounted) return;

        const scanner = new Html5Qrcode(containerId);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0,
          },
          (decodedText) => {
            if (!mounted) return;
            setScannedValue(decodedText);
            setStatus('success');
            scanner.stop().catch(() => {});

            // Extract asset tag from URL or use raw value
            let assetTag = decodedText;
            try {
              const url = new URL(decodedText);
              const searchParam = url.searchParams.get('search');
              if (searchParam) assetTag = searchParam;
            } catch {
              // Not a URL, use raw value
            }

            setTimeout(() => {
              onClose();
              router.push(`/assets?search=${encodeURIComponent(assetTag)}`);
            }, 1000);
          },
          () => {
            // Scanning in progress, ignore intermediate errors
          }
        );

        if (mounted) setStatus('scanning');
      } catch (err) {
        if (!mounted) return;
        console.error('QR Scanner error:', err);
        const errMsg = err instanceof Error ? err.message : String(err);
        if (
          errMsg.includes('Permission') ||
          errMsg.includes('permission') ||
          errMsg.includes('NotAllowed')
        ) {
          setErrorMessage('Không có quyền truy cập camera. Vui lòng cấp quyền trong cài đặt trình duyệt.');
        } else if (errMsg.includes('NotFound') || errMsg.includes('no cameras')) {
          setErrorMessage('Không tìm thấy camera trên thiết bị này.');
        } else {
          setErrorMessage(`Lỗi khởi động camera: ${errMsg}`);
        }
        setStatus('error');
      }
    }

    initScanner();

    return () => {
      mounted = false;
      if (scannerRef.current) {
        const scanner = scannerRef.current as { stop: () => Promise<void>; clear: () => void };
        scanner.stop().catch(() => {}).finally(() => {
          scanner.clear();
        });
      }
    };
  }, [router, onClose]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-gray-900">Quét mã QR</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5">
          {/* Camera container - always rendered but hidden when not scanning */}
          <div
            className={`relative rounded-xl overflow-hidden bg-black ${
              status === 'scanning' || status === 'loading' ? 'block' : 'hidden'
            }`}
          >
            <div id={containerId} className="w-full" />
            {status === 'loading' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black text-white">
                <Loader2 className="w-10 h-10 animate-spin mb-3" />
                <p className="text-sm">Đang khởi động camera...</p>
              </div>
            )}
          </div>

          {/* Success state */}
          {status === 'success' && (
            <div className="flex flex-col items-center py-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Camera className="w-8 h-8 text-green-600" />
              </div>
              <p className="text-green-600 font-semibold text-lg">Quét thành công!</p>
              <p className="text-gray-500 text-sm mt-2 text-center break-all max-w-xs">
                {scannedValue}
              </p>
              <p className="text-xs text-gray-400 mt-3">Đang chuyển hướng...</p>
            </div>
          )}

          {/* Error state */}
          {status === 'error' && (
            <div className="flex flex-col items-center py-8">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="w-8 h-8 text-red-500" />
              </div>
              <p className="text-red-600 font-semibold">Không thể mở camera</p>
              <p className="text-gray-500 text-sm mt-2 text-center max-w-xs">
                {errorMessage}
              </p>
              <div className="mt-5 space-y-2 w-full">
                <button
                  onClick={() => {
                    setStatus('loading');
                    setErrorMessage('');
                    // Re-trigger by re-mounting (force remount trick)
                    window.location.reload();
                  }}
                  className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
                >
                  Thử lại
                </button>
                <button
                  onClick={onClose}
                  className="w-full py-2.5 border border-gray-200 text-gray-600 rounded-lg text-sm hover:bg-gray-50 transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>
          )}

          {status === 'scanning' && (
            <div className="mt-4 text-center">
              <p className="text-sm text-gray-500">
                Hướng camera vào mã QR trên tài sản
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Giữ camera ổn định để quét chính xác
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
