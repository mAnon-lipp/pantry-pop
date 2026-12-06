'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { calculateEffectiveExpiry } from '@/lib/shelf-life';
import type { ScannedProduct } from '@/lib/openfoodfacts';

interface AddProductDrawerProps {
  initialProduct: ScannedProduct | null;
  onClose: () => void;
  onAdded: () => void;
}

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
    initialProduct?.default_opened_days ?? 4
  );
  const [dlcDate, setDlcDate] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const supabase = createClient();

  const addDaysToToday = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setDlcDate(d.toISOString().split('T')[0]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (status === 'closed' && !dlcDate) return;

    setSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const effectiveExpiry = calculateEffectiveExpiry({
      status,
      openedAt: status === 'opened' ? todayStr : null,
      openedDurationDays: openedDays,
      dlcDate: dlcDate || null,
    });

    await supabase.from('pantry_items').insert({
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
    onAdded();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center">
      <form
        onSubmit={handleSave}
        className="w-full max-w-md bg-white rounded-t-3xl p-6 space-y-5 animate-in slide-in-from-bottom"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-stone-900">Ajouter au frigo</h2>
          <button type="button" onClick={onClose} className="text-sm text-stone-400">
            Annuler
          </button>
        </div>

        {/* Nom du produit */}
        <div className="flex items-center gap-3">
          {initialProduct?.image_url && (
            <img
              src={initialProduct.image_url}
              alt={name}
              className="w-12 h-12 rounded-xl object-cover border border-stone-200"
            />
          )}
          <input
            type="text"
            required
            placeholder="Nom du produit (ex: Crème fraîche)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="flex-1 px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-teal-700"
          />
        </div>

        {/* Switch Ouvert vs Fermé */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-2xl">
          <button
            type="button"
            onClick={() => setStatus('opened')}
            className={`py-2.5 rounded-xl text-sm font-semibold transition ${
              status === 'opened'
                ? 'bg-white text-teal-800 shadow-sm'
                : 'text-stone-500'
            }`}
          >
            Déjà ouvert
          </button>
          <button
            type="button"
            onClick={() => setStatus('closed')}
            className={`py-2.5 rounded-xl text-sm font-semibold transition ${
              status === 'closed'
                ? 'bg-white text-teal-800 shadow-sm'
                : 'text-stone-500'
            }`}
          >
            Fermé (date courte)
          </button>
        </div>

        {status === 'opened' ? (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-stone-500 mb-2">
                À consommer sous combien de jours ?
              </label>
              <div className="flex gap-2">
                {[2, 3, 5, 7, 15, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setOpenedDays(d)}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border ${
                      openedDays === d
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'border-stone-200 text-stone-700'
                    }`}
                  >
                    {d}j
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-500 mb-1">
                DLC emballage (optionnel, si très proche)
              </label>
              <input
                type="date"
                value={dlcDate}
                min={todayStr}
                onChange={(e) => setDlcDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <label className="block text-xs font-medium text-stone-500">
              Date limite de consommation (DLC)
            </label>
            <div className="flex gap-2">
              {[2, 4, 7, 14].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => addDaysToToday(d)}
                  className="flex-1 py-2 rounded-xl text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200"
                >
                  +{d}j
                </button>
              ))}
            </div>
            <input
              type="date"
              required
              value={dlcDate}
              min={todayStr}
              onChange={(e) => setDlcDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-2xl bg-teal-700 text-white font-semibold text-sm hover:bg-teal-800 disabled:opacity-50"
        >
          {saving ? 'Enregistrement...' : 'Ajouter à ma liste'}
        </button>
      </form>
    </div>
  );
}