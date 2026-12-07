'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import fridgeArtwork from '@/assets/fridge.svg';
import { createClient } from '@/lib/supabase/client';
import { lookupBarcode, type ScannedProduct } from '@/lib/openfoodfacts';
import { calculateEffectiveExpiry, getDaysRemaining } from '@/lib/shelf-life';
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
  const [greetingName, setGreetingName] = useState('toi');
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

    const username = user.email?.split('@')[0];
    if (username) {
      setGreetingName(username.charAt(0).toUpperCase() + username.slice(1));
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

  const handleScanSuccess = useCallback(async (barcode: string) => {
    setScanning(false);

    if (!barcode) {
      setDrawerProduct(null);
      return;
    }

    setLookingUp(true);
    const product = await lookupBarcode(barcode);
    setLookingUp(false);

    setDrawerProduct(
      product ?? {
        barcode,
        name: '',
        brand: null,
        image_url: null,
        default_opened_days: 4,
      }
    );
  }, []);

  const handleMarkOpened = async (item: PantryItem) => {
    const todayStr = new Date().toISOString().split('T')[0];

    let defaultDays = 4;
    if (item.barcode) {
      const { data } = await supabase
        .from('products_catalog')
        .select('default_opened_days')
        .eq('barcode', item.barcode)
        .maybeSingle();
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

  const expiringItem = items.find(
    (item) => getDaysRemaining(item.effective_expiry_date) <= 0
  );

  return (
    <main className="mx-auto min-h-screen w-full min-w-0 max-w-3xl bg-pantry-lime px-3 pt-4 pb-24 text-pantry-green sm:px-6 sm:pt-5">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-2 sm:mb-8 sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <Image
            src={fridgeArtwork}
            alt=""
            width={48}
            height={52}
            priority
            className="h-auto w-10 sm:w-12"
          />
          <p className="m-0 text-xl font-black tracking-tight sm:text-2xl">PantryPop</p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3.5">
          <button
            type="button"
            onClick={handleEnablePush}
            disabled={pushEnabled}
            className="grid h-10 w-10 place-items-center rounded-full border-2 border-pantry-green bg-pantry-cream text-pantry-green disabled:cursor-default sm:h-14 sm:w-14"
            aria-label={pushEnabled ? 'Rappels activés' : 'Activer les rappels'}
            title={pushEnabled ? 'Rappels activés' : 'Activer les rappels'}
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
              <path
                d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={async () => {
              await supabase.auth.signOut();
              router.push('/login');
            }}
            className="border-0 bg-transparent py-2 text-base font-bold text-pantry-green underline underline-offset-2"
          >
            Quitter
          </button>
        </div>
      </header>

      <section aria-labelledby="fridge-title">
        <p className="mb-2 font-mono text-sm tracking-widest uppercase">
          {items.length} produit{items.length > 1 ? 's' : ''} surveillé
          {items.length > 1 ? 's' : ''}
        </p>
        <h1 className="mb-6 text-3xl leading-tight font-black tracking-tight sm:text-4xl md:text-5xl" id="fridge-title">
          Salut {greetingName},
        </h1>

        {expiringItem && (
          <div className="mb-5 rounded-2xl border-2 border-pantry-green bg-pantry-yellow p-4 text-lg leading-relaxed">
            Le {expiringItem.custom_name} expire aujourd’hui. On commence par lui ?
          </div>
        )}

        {lookingUp && (
          <div className="mb-5 rounded-2xl border-2 border-pantry-green bg-pantry-yellow p-4 text-lg leading-relaxed" role="status">
            Recherche du produit scanné...
          </div>
        )}

        {loading ? (
          <p className="px-5 py-12 text-center" role="status">Chargement...</p>
        ) : items.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <h2 className="mb-2 text-xl font-bold">Ton frigo est nickel</h2>
            <p className="m-0 text-sm leading-relaxed text-pantry-muted">
              Scanne un produit ouvert ou avec une date courte pour ne pas
              l&apos;oublier.
            </p>
          </div>
        ) : (
          <div className="grid w-full min-w-0 grid-cols-1 gap-2">
            {items.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                onMarkOpened={handleMarkOpened}
                onExtendOneDay={handleExtendOneDay}
                onConsume={handleConsume}
              />
            ))}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={() => setScanning(true)}
        className="fixed right-4 bottom-4 z-50 grid h-14 w-14 place-items-center rounded-full border-4 border-pantry-green bg-pantry-red text-white shadow-lg sm:right-6 sm:bottom-6 sm:h-20 sm:w-20"
        aria-label="Ajouter un produit"
      >
        <svg
          aria-hidden="true"
          className="h-7 w-7 sm:h-8 sm:w-8"
          viewBox="0 0 24 24"
          fill="none"
        >
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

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
