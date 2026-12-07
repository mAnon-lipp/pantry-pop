'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    // Transforme le prénom/pseudo en identifiant technique pour Supabase (zéro mail envoyé)
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (cleanUsername.length < 2) {
      setErrorMsg('Choisis un pseudo d’au moins 2 lettres.');
      setLoading(false);
      return;
    }

    const fakeEmail = `${cleanUsername}@pantrypop.app`;

    const { error } = isSignUp
      ? await supabase.auth.signUp({ email: fakeEmail, password })
      : await supabase.auth.signInWithPassword({ email: fakeEmail, password });

    setLoading(false);

    if (error) {
      setErrorMsg(
        error.message.includes('Invalid login')
          ? 'Pseudo ou mot de passe incorrect.'
          : error.message.includes('already registered')
          ? 'Ce pseudo est déjà pris.'
          : error.message
      );
      return;
    }

    router.push('/');
    router.refresh();
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-stone-50 p-6">
      <div className="w-full max-w-sm bg-white rounded-3xl p-8 shadow-sm border border-stone-200">
        <h1 className="text-2xl font-bold text-teal-800 mb-1">PantryPop</h1>
        <p className="text-sm text-stone-500 mb-6">
          {isSignUp ? 'Crée ton frigo en 5 secondes' : 'Accède à ton frigo'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            required
            autoCapitalize="none"
            autoCorrect="off"
            placeholder="Ton prénom ou pseudo (ex: manon)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-teal-700"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Mot de passe (6 caractères min.)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-teal-700"
          />

          {errorMsg && (
            <p className="text-xs text-red-600 bg-red-50 p-3 rounded-xl">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-teal-700 text-white font-semibold text-sm hover:bg-teal-800 disabled:opacity-50"
          >
            {loading
              ? 'Chargement...'
              : isSignUp
              ? 'Créer mon frigo'
              : 'Entrer'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp);
            setErrorMsg(null);
          }}
          className="w-full mt-4 text-xs text-stone-500 hover:text-teal-800"
        >
          {isSignUp
            ? 'Déjà un frigo ? Se connecter'
            : 'Première fois ? Créer mon frigo'}
        </button>
      </div>
    </main>
  );
}