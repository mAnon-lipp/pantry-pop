'use client';

import { getDaysRemaining } from '@/lib/shelf-life';

export interface PantryItem {
  id: string;
  barcode: string | null;
  custom_name: string;
  image_url: string | null;
  status: 'opened' | 'closed';
  opened_at: string | null;
  dlc_date: string | null;
  effective_expiry_date: string;
}

interface ProductCardProps {
  item: PantryItem;
  onMarkOpened: (item: PantryItem) => void;
  onExtendOneDay: (item: PantryItem) => void;
  onConsume: (id: string) => void;
}

export default function ProductCard({
  item,
  onMarkOpened,
  onExtendOneDay,
  onConsume,
}: ProductCardProps) {
  const daysLeft = getDaysRemaining(item.effective_expiry_date);

  const getBadgeStyle = () => {
    if (daysLeft < 0) return 'bg-red-100 text-red-800 border-red-200';
    if (daysLeft === 0) return 'bg-red-100 text-red-800 border-red-200';
    if (daysLeft <= 2) return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  };

  const getCountdownLabel = () => {
    if (daysLeft < 0) return `Dépassé (${Math.abs(daysLeft)}j)`;
    if (daysLeft === 0) return "Aujourd'hui";
    if (daysLeft === 1) return 'Demain';
    return `Dans ${daysLeft} jours`;
  };

  return (
    <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs flex flex-col gap-3">
      <div className="flex items-center gap-3">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.custom_name}
            className="w-12 h-12 rounded-xl object-cover border border-stone-100 shrink-0"
          />
        ) : (
          <div className="w-12 h-12 rounded-xl bg-stone-100 flex items-center justify-center text-stone-400 text-xs font-bold shrink-0">
            {item.custom_name.slice(0, 2).toUpperCase()}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-stone-900 text-sm truncate">
            {item.custom_name}
          </h3>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${getBadgeStyle()}`}
            >
              {getCountdownLabel()}
            </span>
            <span className="text-xs text-stone-400">
              {item.status === 'opened' ? 'Ouvert' : 'Fermé'}
            </span>
          </div>
        </div>
      </div>

      {/* Actions rapides */}
      <div className="flex items-center gap-2 pt-1 border-t border-stone-100">
        {item.status === 'closed' && (
          <button
            onClick={() => onMarkOpened(item)}
            className="flex-1 py-2 rounded-xl bg-teal-50 text-teal-800 text-xs font-semibold hover:bg-teal-100"
          >
            Ouvrir maintenant
          </button>
        )}

        <button
          onClick={() => onExtendOneDay(item)}
          className="px-3 py-2 rounded-xl bg-stone-100 text-stone-700 text-xs font-semibold hover:bg-stone-200"
        >
          +1j
        </button>

        <button
          onClick={() => onConsume(item.id)}
          className="flex-1 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
        >
          Terminé
        </button>
      </div>
    </div>
  );
}