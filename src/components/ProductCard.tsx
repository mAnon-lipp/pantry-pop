'use client';

import { useState } from 'react';
import Image from 'next/image';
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
  const [expanded, setExpanded] = useState(daysLeft <= 0);
  const tone =
    daysLeft <= 0 ? 'urgent' : daysLeft <= 2 ? 'soon' : 'later';
  const countdownLabel =
    daysLeft < 0
      ? 'Dépassé'
      : daysLeft === 0
        ? "Aujourd’hui"
        : `J-${daysLeft}`;
  const cardTone = {
    urgent: 'bg-pantry-urgent',
    soon: 'bg-pantry-soon',
    later: 'bg-pantry-later',
  }[tone];
  const iconTone = {
    urgent: 'bg-pantry-red',
    soon: 'bg-pantry-icon-soon',
    later: 'bg-pantry-icon-later',
  }[tone];
  const fruitTone = {
    urgent: 'text-pantry-cream',
    soon: 'text-white',
    later: 'text-pantry-apple',
  }[tone];
  const badgeTone = {
    urgent: 'bg-pantry-red text-white',
    soon: 'bg-pantry-yellow text-pantry-green',
    later: 'bg-pantry-badge text-pantry-green',
  }[tone];

  return (
    <article className={`rounded-3xl border-2 border-pantry-green p-3 ${cardTone}`}>
      <div className="flex min-w-0 items-center gap-3">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt=""
            width={54}
            height={54}
            unoptimized
            className="h-12 w-12 shrink-0 rounded-xl object-cover sm:h-14 sm:w-14 sm:rounded-2xl"
          />
        ) : (
          <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl sm:h-14 sm:w-14 sm:rounded-2xl ${iconTone}`} aria-hidden="true">
            <svg viewBox="0 0 28 30" className={`h-7 w-7 sm:h-8 sm:w-8 ${fruitTone}`}>
              <circle cx="14" cy="19" r="9" fill="currentColor" />
              <path d="M14 10c0-4 2-7 7-8-1 4-3 7-7 8Z" className="fill-pantry-green" />
            </svg>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h2 className="m-0 truncate text-base font-extrabold sm:text-lg">{item.custom_name}</h2>
          <p className="mt-1 mb-0 text-xs tracking-wide text-pantry-muted uppercase sm:text-sm">
            {item.status === 'opened' ? 'Ouvert' : 'Fermé'}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className={`rounded-full px-2 py-1 font-mono text-xs font-bold sm:px-3 sm:py-2 sm:text-sm ${badgeTone}`}>
            {countdownLabel}
          </span>
          <button
            type="button"
            aria-label={`${expanded ? 'Masquer' : 'Afficher'} les actions pour ${item.custom_name}`}
            aria-expanded={expanded}
            aria-controls={`product-actions-${item.id}`}
            onClick={() => setExpanded((current) => !current)}
            className="grid h-7 w-7 place-items-center rounded-full border border-pantry-green bg-transparent text-pantry-green sm:h-8 sm:w-8"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
            >
              <path
                d="m5 7.5 5 5 5-5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {expanded && (
        <div
          id={`product-actions-${item.id}`}
          className="mt-3 flex gap-2"
          role="group"
          aria-label={`Actions pour ${item.custom_name}`}
        >
          <button
            type="button"
            className="min-h-10 flex-1 rounded-xl border-2 border-pantry-green bg-pantry-green px-3 text-sm font-bold text-pantry-cream sm:min-h-12 sm:rounded-2xl"
            onClick={() => onConsume(item.id)}
          >
            Terminé
          </button>
          <button
            type="button"
            className="min-h-10 rounded-xl border-2 border-pantry-green bg-transparent px-3 text-sm font-bold text-pantry-green sm:min-h-12 sm:rounded-2xl"
            onClick={() => onExtendOneDay(item)}
          >
            +1j
          </button>
          {item.status === 'closed' && (
            <button
              type="button"
              className="min-h-10 flex-1 rounded-xl border-2 border-pantry-green bg-transparent px-3 text-sm font-bold text-pantry-green sm:min-h-12 sm:rounded-2xl"
              onClick={() => onMarkOpened(item)}
            >
              Ouvrir
            </button>
          )}
        </div>
      )}
    </article>
  );
}
