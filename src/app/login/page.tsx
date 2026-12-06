'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setLoading(false);
    if (!error) setSent(true);
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-stone-50 p-6">
      <div className="w-full max-w-sm bg-white rounded-3xl p-8 shadow-sm border border-stone-200">
        <h1 className="text-2xl font-bold text-teal-800 mb-1">PantryPop</h1>
        <p className="text-sm text-stone-500 mb-6">
          Connecte-toi pour accéder à ton frigo.
        </p>

        {sent ? (
          <div className="bg-teal-50 text-teal-900 p-4 rounded-2xl text-sm">
            Lien envoyé à <strong>{email}</strong> ! Vérifie ta boîte mail et clique dessus pour entrer.
          </div>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="email"
              required
              placeholder="ton.email@exemple.fr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-stone-300 focus:outline-none focus:border-teal-700"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-teal-700 text-white font-semibold hover:bg-teal-800 disabled:opacity-50"
            >
              {loading ? 'Envoi...' : 'Recevoir mon lien magique'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}