'use client';

import { useState } from 'react';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';
import { calculateEffectiveExpiry } from '@/lib/shelf-life';
import type { ScannedProduct } from '@/lib/openfoodfacts';

interface AddProductDrawerProps {
  initialProduct: ScannedProduct | null;
  onClose: () => void;
  onAdded: () => void;
}

const DAY_OPTIONS = [1, 2, 3, 5, 7];

export default function AddProductDrawer({
  initialProduct,
  onClose,
  onAdded,
}: AddProductDrawerProps) {
  const todayStr = new Date().toISOString().split('T')[0];

  const [name, setName] = useState(
    initialProduct
      ? `${initialProduct.name}${initialProduct.brand ? ` (${initialProduct.brand})` : ''}`
      : ''
  );
  const [status, setStatus] = useState<'opened' | 'closed'>('opened');
  const [openedDays, setOpenedDays] = useState<number>(
    initialProduct?.default_opened_days ?? 3
  );
  const [dlcDate, setDlcDate] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const supabase = createClient();

  const addDaysToToday = (days: number) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    setDlcDate(date.toISOString().split('T')[0]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (status === 'closed' && !dlcDate) {
      setErrorMsg('Ajoute la date limite pour un produit fermé.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setErrorMsg('Ta session a expiré. Reconnecte-toi pour ajouter ce produit.');
      setSaving(false);
      return;
    }

    const effectiveExpiry = calculateEffectiveExpiry({
      status,
      openedAt: status === 'opened' ? todayStr : null,
      openedDurationDays: openedDays,
      dlcDate: dlcDate || null,
    });

    const { error } = await supabase.from('pantry_items').insert({
      user_id: user.id,
      barcode: initialProduct?.barcode || null,
      custom_name: name.trim(),
      image_url: initialProduct?.image_url || null,
      status,
      opened_at: status === 'opened' ? todayStr : null,
      dlc_date: dlcDate || null,
      effective_expiry_date: effectiveExpiry,
    });

    setSaving(false);
    if (error) {
      setErrorMsg('Impossible d’ajouter ce produit. Réessaie dans un instant.');
      return;
    }

    onAdded();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-pantry-green/60"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        onClick={(event) => event.stopPropagation()}
        className="max-h-screen w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-pantry-cream px-6 pt-3 pb-6 text-pantry-green"
        aria-labelledby="add-product-title"
      >
        <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-pantry-green" aria-hidden="true" />
        <h2 className="mb-4 text-3xl leading-tight font-extrabold tracking-tight" id="add-product-title">
          Ajouter un produit
        </h2>

        <div className="flex min-h-20 items-center gap-3 rounded-3xl border-2 border-pantry-green bg-pantry-product p-3">
          {initialProduct?.image_url ? (
            <Image
              src={initialProduct.image_url}
              alt=""
              width={56}
              height={56}
              unoptimized
              className="h-14 w-14 rounded-2xl object-cover"
            />
          ) : (
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-pantry-yellow" aria-hidden="true">
              <svg viewBox="0 0 28 30" className="h-8 w-8">
                <circle cx="14" cy="19" r="9" className="fill-amber-600" />
                <path d="M14 10c0-4 2-7 7-8-1 4-3 7-7 8Z" className="fill-pantry-green" />
              </svg>
            </div>
          )}
          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor="product-name">Nom du produit</label>
            <input
              id="product-name"
              type="text"
              required
              placeholder="Nom du produit"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-14 w-full rounded-2xl border-2 border-pantry-green bg-pantry-cream px-4 text-lg font-bold text-pantry-green outline-none focus:ring-2 focus:ring-pantry-green/20"
            />
            {initialProduct?.barcode && (
              <p className="mt-1 mb-0 font-mono text-sm text-stone-600">{initialProduct.barcode}</p>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-1 rounded-3xl border-2 border-pantry-green p-1" role="group" aria-label="État du produit">
          <button
            type="button"
            aria-pressed={status === 'opened'}
            onClick={() => setStatus('opened')}
            className={`min-h-12 rounded-2xl border-0 text-base font-bold ${
              status === 'opened'
                ? 'bg-pantry-green text-pantry-cream'
                : 'bg-transparent text-pantry-green'
            }`}
          >
            Déjà ouvert
          </button>
          <button
            type="button"
            aria-pressed={status === 'closed'}
            onClick={() => setStatus('closed')}
            className={`min-h-12 rounded-2xl border-0 text-base font-bold ${
              status === 'closed'
                ? 'bg-pantry-green text-pantry-cream'
                : 'bg-transparent text-pantry-green'
            }`}
          >
            Fermé
          </button>
        </div>

        <div className="mt-4 grid gap-4">
          {status === 'opened' ? (
            <div className="grid gap-2">
              <span className="font-mono text-xs tracking-widest text-pantry-muted uppercase">
                À consommer sous
              </span>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Durée après ouverture">
                {[...new Set([...DAY_OPTIONS, openedDays])]
                  .sort((a, b) => a - b)
                  .map((days) => (
                    <button
                      key={days}
                      type="button"
                      aria-pressed={openedDays === days}
                      onClick={() => setOpenedDays(days)}
                      className={`min-h-12 min-w-12 rounded-2xl border-2 border-pantry-green px-3 font-bold ${
                        openedDays === days
                        ? 'bg-pantry-green text-pantry-cream'
                        : 'bg-transparent text-pantry-green'
                      }`}
                    >
                      {days}j
                    </button>
                  ))}
              </div>
            </div>
          ) : (
            <div className="grid gap-2">
              <label className="font-mono text-xs tracking-widest text-pantry-muted uppercase" htmlFor="closed-date">
                Date limite
              </label>
              <div className="flex gap-2" aria-label="Raccourcis de date">
                {[2, 4, 7].map((days) => (
                  <button
                    key={days}
                    type="button"
                    aria-label={`Dans ${days} jours`}
                    onClick={() => addDaysToToday(days)}
                    className="min-h-12 min-w-12 rounded-2xl border-2 border-pantry-green px-3 font-bold text-pantry-green"
                  >
                    +{days}j
                  </button>
                ))}
              </div>
              <input
                id="closed-date"
                type="date"
                required
                value={dlcDate}
                min={todayStr}
                onChange={(e) => setDlcDate(e.target.value)}
                className="min-h-14 w-full rounded-2xl border-2 border-pantry-green bg-pantry-cream px-4 text-lg text-pantry-green"
              />
            </div>
          )}

          {status === 'opened' && (
            <div className="grid gap-2">
              <label className="font-mono text-xs tracking-widest text-pantry-muted uppercase" htmlFor="opened-date">
                Date limite
              </label>
              <input
                id="opened-date"
                type="date"
                value={dlcDate}
                min={todayStr}
                onChange={(e) => setDlcDate(e.target.value)}
                className="min-h-14 w-full rounded-2xl border-2 border-pantry-green bg-pantry-cream px-4 text-lg text-pantry-green"
              />
            </div>
          )}
        </div>

        {errorMsg && (
          <p className="mt-4 rounded-xl border border-pantry-red bg-pantry-error-bg p-3 text-sm text-pantry-error" role="alert">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="mt-4 min-h-16 w-full rounded-2xl border-0 bg-pantry-red px-5 py-4 text-xl font-extrabold text-pantry-cream disabled:cursor-wait disabled:opacity-65"
        >
          {saving ? 'Enregistrement...' : 'Ranger dans le frigo'}
        </button>
      </form>
    </div>
  );
}
