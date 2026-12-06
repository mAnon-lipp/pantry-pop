'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { lookupBarcode, type ScannedProduct } from '@/lib/openfoodfacts';
import { calculateEffectiveExpiry } from '@/lib/shelf-life';
import BarcodeScanner from '@/components/BarcodeScanner';
import AddProductDrawer from '@/components/AddProductDrawer';
import ProductCard, { type PantryItem } from '@/components/ProductCard';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function HomePage() {
  const [items, setItems] = useState<PantryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [drawerProduct, setDrawerProduct] = useState<ScannedProduct | null | undefined>(
    undefined
  );

  const router = useRouter();
  const supabase = createClient();

  const fetchItems = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push('/login');
      return;
    }

    const { data } = await supabase
      .from('pantry_items')
      .select('*')
      .order('effective_expiry_date', { ascending: true });

    if (data) setItems(data as PantryItem[]);
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'granted') {
      setPushEnabled(true);
    }
  }, []);

  const handleEnablePush = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      alert(
        "Les notifications ne sont pas supportées sur ce navigateur (ajoute d'abord l'appli à l'écran d'accueil sur iPhone)."
      );
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return;

    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;

    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(
        process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!
      ),
    });

    await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(subscription),
    });

    setPushEnabled(true);
  };

  const handleScanSuccess = async (barcode: string) => {
    setScanning(false);

    if (!barcode) {
      // Ajout manuel (produit sans code-barres)
      setDrawerProduct(null);
      return;
    }

    setLookingUp(true);
    const product = await lookupBarcode(barcode);
    setLookingUp(false);

    // Si trouvé dans Open Food Facts, on pré-remplit ; sinon on ouvre vide avec le code-barres
    setDrawerProduct(
      product ?? {
        barcode,
        name: '',
        brand: null,
        image_url: null,
        default_opened_days: 4,
      }
    );
  };

  const handleMarkOpened = async (item: PantryItem) => {
    const todayStr = new Date().toISOString().split('T')[0];

    // Récupérer la durée par défaut du catalogue si le produit a un code-barres
    let defaultDays = 4;
    if (item.barcode) {
      const { data } = await supabase
        .from('products_catalog')
        .select('default_opened_days')
        .eq('barcode', item.barcode)
        .single();
      if (data?.default_opened_days) defaultDays = data.default_opened_days;
    }

    const newExpiry = calculateEffectiveExpiry({
      status: 'opened',
      openedAt: todayStr,
      openedDurationDays: defaultDays,
      dlcDate: item.dlc_date,
    });

    await supabase
      .from('pantry_items')
      .update({
        status: 'opened',
        opened_at: todayStr,
        effective_expiry_date: newExpiry,
      })
      .eq('id', item.id);

    fetchItems();
  };

  const handleExtendOneDay = async (item: PantryItem) => {
    const current = new Date(item.effective_expiry_date);
    current.setDate(current.getDate() + 1);
    const nextDayStr = current.toISOString().split('T')[0];

    await supabase
      .from('pantry_items')
      .update({ effective_expiry_date: nextDayStr })
      .eq('id', item.id);

    fetchItems();
  };

  const handleConsume = async (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    await supabase.from('pantry_items').delete().eq('id', id);
  };

  return (
    <main className="min-h-screen bg-stone-50 pb-28">
      {/* En-tête */}
      <header className="sticky top-0 z-10 bg-stone-50/90 backdrop-blur-md px-5 py-4 border-b border-stone-200 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-teal-800">PantryPop</h1>
          <p className="text-xs text-stone-500">
            {items.length} produit{items.length > 1 ? 's' : ''} à surveiller
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!pushEnabled ? (
            <button
              onClick={handleEnablePush}
              className="px-3 py-1.5 rounded-full bg-teal-50 text-teal-800 text-xs font-semibold hover:bg-teal-100"
            >
              Activer les rappels
            </button>
          ) : (
            <span className="text-xs text-teal-700 font-medium">Rappels actifs</span>
          )}

          <button
            onClick={async () => {
              await supabase.auth.signOut();
              router.push('/login');
            }}
            className="text-xs text-stone-400 hover:text-stone-700"
          >
            Déconnexion
          </button>
        </div>
      </header>

      {/* Liste des produits */}
      <div className="max-w-md mx-auto p-5 space-y-3">
        {lookingUp && (
          <div className="p-4 rounded-2xl bg-teal-50 text-teal-800 text-sm text-center animate-pulse">
            Recherche du produit scanné...
          </div>
        )}

        {loading ? (
          <p className="text-center text-sm text-stone-400 py-12">Chargement...</p>
        ) : items.length === 0 ? (
          <div className="text-center py-16 px-4 space-y-2">
            <p className="font-semibold text-stone-700">Ton frigo est nickel</p>
            <p className="text-xs text-stone-400">
              Scanne un produit ouvert ou avec une date courte pour ne pas l&apos;oublier.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <ProductCard
              key={item.id}
              item={item}
              onMarkOpened={handleMarkOpened}
              onExtendOneDay={handleExtendOneDay}
              onConsume={handleConsume}
            />
          ))
        )}
      </div>

      {/* Bouton flottant de scan */}
      <div className="fixed bottom-6 inset-x-0 flex justify-center px-5 z-20">
        <button
          onClick={() => setScanning(true)}
          className="w-full max-w-md py-4 rounded-2xl bg-teal-700 text-white font-semibold shadow-lg shadow-teal-900/20 hover:bg-teal-800 active:scale-[0.99] transition"
        >
          + Scanner un produit
        </button>
      </div>

      {/* Modales */}
      {scanning && (
        <BarcodeScanner
          onScanSuccess={handleScanSuccess}
          onClose={() => setScanning(false)}
        />
      )}

      {drawerProduct !== undefined && (
        <AddProductDrawer
          initialProduct={drawerProduct}
          onClose={() => setDrawerProduct(undefined)}
          onAdded={() => {
            setDrawerProduct(undefined);
            fetchItems();
          }}
        />
      )}
    </main>
  );
}