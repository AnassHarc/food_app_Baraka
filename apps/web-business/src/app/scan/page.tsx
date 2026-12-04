'use client';

import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { getApiErrorMessage, reservationsApi } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface ScanResult {
  id: string;
  quantity: number;
  totalPrice: number;
  offer: {
    title: string;
  };
}

export default function ScanPage() {
  const ready = useRequireRole('BUSINESS');
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [scanKey, setScanKey] = useState(0);

  useEffect(() => {
    if (!ready || scanResult || error) return;

    const scanner = new Html5QrcodeScanner(
      'reader',
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        rememberLastUsedCamera: true,
      },
      /* verbose= */ false,
    );

    let handled = false;

    const onScanSuccess = async (decodedText: string) => {
      if (handled) return;
      handled = true;

      scanner.clear().catch(() => undefined);
      setLoading(true);
      setError(null);

      try {
        const response = await reservationsApi.validateQr(decodedText.trim());
        setScanResult(response.data);
      } catch (err) {
        setError(
          getApiErrorMessage(
            err,
            'QR code invalide, expiré ou déjà utilisé.',
          ),
        );
      } finally {
        setLoading(false);
      }
    };

    scanner.render(onScanSuccess, () => {
      // Ignore per-frame decoding failures while the camera is warming up.
    });

    return () => {
      scanner.clear().catch(() => undefined);
    };
  }, [ready, scanKey, scanResult, error]);

  const resetScanner = () => {
    setScanResult(null);
    setError(null);
    setLoading(false);
    setScanKey((value) => value + 1);
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 p-8 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 p-8">
        <header className="mb-8 text-center max-w-xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Scanner un QR Code
          </h1>
          <p className="text-gray-500">
            Scannez le code du client pour confirmer la collecte du panier.
          </p>
        </header>

        <div className="max-w-xl mx-auto">
          {!scanResult && !error && !loading && (
            <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
              <div id="reader" className="w-full"></div>
            </div>
          )}

          {loading && (
            <div className="bg-white p-12 rounded-3xl border border-gray-100 shadow-sm text-center">
              <RefreshCw
                className="animate-spin text-green-600 mx-auto mb-4"
                size={48}
              />
              <p className="text-gray-500">Validation en cours...</p>
            </div>
          )}

          {scanResult && (
            <div className="bg-white p-8 rounded-3xl border border-green-100 shadow-sm text-center">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="text-green-600" size={40} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Collecte Validée !
              </h2>
              <p className="text-green-600 font-medium mb-8">
                Le panier a été marqué comme récupéré.
              </p>

              <div className="bg-gray-50 rounded-2xl p-6 text-left space-y-4 mb-8">
                <div className="flex justify-between border-b border-gray-200 pb-2">
                  <span className="text-gray-500">Code Réservation</span>
                  <span className="font-bold text-gray-900">
                    #{scanResult.id.slice(0, 8)}
                  </span>
                </div>
                <div className="flex justify-between border-b border-gray-200 pb-2">
                  <span className="text-gray-500">Panier</span>
                  <span className="font-bold text-gray-900">
                    {scanResult.offer?.title}
                  </span>
                </div>
                <div className="flex justify-between border-b border-gray-200 pb-2">
                  <span className="text-gray-500">Quantité</span>
                  <span className="font-bold text-gray-900">
                    {scanResult.quantity}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Total à payer</span>
                  <span className="font-bold text-green-600">
                    {scanResult.totalPrice} MAD
                  </span>
                </div>
              </div>

              <button
                onClick={resetScanner}
                className="w-full bg-green-600 text-white font-bold py-4 rounded-2xl hover:bg-green-700 transition-colors shadow-lg"
              >
                Scanner un autre code
              </button>
            </div>
          )}

          {error && (
            <div className="bg-white p-8 rounded-3xl border border-red-100 shadow-sm text-center">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="text-red-600" size={40} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Erreur de validation
              </h2>
              <p className="text-red-600 font-medium mb-8">{error}</p>

              <button
                onClick={resetScanner}
                className="w-full bg-gray-100 text-gray-900 font-bold py-4 rounded-2xl hover:bg-gray-200 transition-colors"
              >
                Réessayer
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
