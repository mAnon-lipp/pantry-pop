'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import fridgeArtwork from '@/assets/fridge.svg';
import stickerArtwork from '@/assets/sticker.svg';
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
    <main className="relative mx-auto flex min-h-screen w-full max-w-3xl flex-col overflow-hidden bg-pantry-lime px-6 pt-7 pb-6 text-pantry-green md:px-12">
      <Image
        src={stickerArtwork}
        alt=""
        width={150}
        height={150}
        priority
        className="pointer-events-none absolute top-6 right-3 z-0 h-40 w-40"
      />
      <Image
        src={fridgeArtwork}
        alt=""
        width={97}
        height={101}
        priority
        className="pointer-events-none absolute top-12 left-6 h-auto w-20"
      />

      <section className="relative z-10 mt-40 mb-7 md:mt-44" aria-labelledby="login-title">
        <p className="mb-3 font-mono text-sm tracking-widest uppercase">
          Frigo partagé · Alertes malin
        </p>
        <h1 className="m-0 text-5xl leading-none font-black tracking-tight sm:text-6xl md:text-7xl" id="login-title">
          PantryPop
        </h1>
        <p className="mt-4 mb-0 max-w-xl text-xl leading-relaxed md:text-2xl">
          Scanne, pose, oublie. On te prévient avant que ça tourne.
        </p>
      </section>

      <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-5">
        <div
          className="grid grid-cols-2 gap-1 rounded-3xl border-2 border-pantry-green bg-pantry-cream p-1"
          role="group"
          aria-label="Type d’accès"
        >
          <button
            type="button"
            aria-pressed={!isSignUp}
            onClick={() => {
              setIsSignUp(false);
              setErrorMsg(null);
            }}
            className={`min-h-14 rounded-2xl border-0 text-lg font-bold ${
              isSignUp
                ? 'bg-transparent text-pantry-green'
                : 'bg-pantry-green text-pantry-cream'
            }`}
          >
            Se connecter
          </button>
          <button
            type="button"
            aria-pressed={isSignUp}
            onClick={() => {
              setIsSignUp(true);
              setErrorMsg(null);
            }}
            className={`min-h-14 rounded-2xl border-0 px-2 text-lg font-bold ${
              isSignUp
                ? 'bg-pantry-green text-pantry-cream'
                : 'bg-transparent text-pantry-green'
            }`}
          >
            Créer un espace
          </button>
        </div>

        <label className="grid gap-2">
          <span className="pl-0.5 font-mono text-sm tracking-widest uppercase">
            Prénom ou pseudo
          </span>
          <input
            type="text"
            required
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="username"
            placeholder="Camille"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="min-h-16 w-full rounded-2xl border-2 border-pantry-green bg-pantry-cream px-5 text-lg text-pantry-green outline-none focus:ring-2 focus:ring-pantry-green/20"
          />
        </label>

        <label className="grid gap-2">
          <span className="pl-0.5 font-mono text-sm tracking-widest uppercase">
            Mot de passe
          </span>
          <input
            type="password"
            required
            minLength={6}
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            placeholder="6 caractères minimum"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-16 w-full rounded-2xl border-2 border-pantry-green bg-pantry-cream px-5 text-lg text-pantry-green outline-none focus:ring-2 focus:ring-pantry-green/20"
          />
        </label>

        {errorMsg && (
          <p
            className="m-0 rounded-xl border border-pantry-red bg-pantry-error-bg p-3 text-sm text-pantry-error"
            role="alert"
          >
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-auto min-h-16 w-full rounded-2xl border-0 bg-pantry-red px-5 py-4 text-xl font-extrabold text-pantry-cream transition hover:brightness-95 active:scale-95 disabled:cursor-wait disabled:opacity-65"
        >
          {loading
            ? 'Chargement...'
            : isSignUp
              ? 'Créer mon frigo'
              : 'Ouvrir mon frigo'}
        </button>
      </form>
    </main>
  );
}
