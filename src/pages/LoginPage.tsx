import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Leaf, Lock, Mail, Sparkles, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { signIn, signUp, signInDemo } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Mohon isi email dan kata sandi terlebih dahulu.');
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(email.trim(), password);
        if (error) {
          setErrorMsg(error);
        } else {
          navigate('/');
        }
      } else {
        const displayName = username.trim() || email.split('@')[0];
        const { error } = await signUp(email.trim(), password, displayName);
        if (error) {
          setErrorMsg(error);
        } else if (isSupabaseConfigured) {
          setInfoMsg('Akun berhasil dibuat! Jika diminta verifikasi email, cek kotak masukmu lalu masuk.');
          navigate('/');
        } else {
          navigate('/');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = () => {
    signInDemo('Nadia Putri');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-sage-tint/50 flex items-center justify-center p-gutter-lg">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 bg-light-surface rounded-xl border-2 border-light-outline-variant overflow-hidden">
        {/* Left Calming Brand Panel */}
        <div className="bg-sage-tint p-gutter-xl flex flex-col justify-between gap-gutter-lg border-b-2 lg:border-b-0 lg:border-r-2 border-light-outline-variant">
          <div className="flex items-center gap-gutter-sm">
            <img
              src="/assets/brand/logo-icon.png"
              alt="Logo Tutur Tangan"
              className="w-14 h-14 rounded-lg bg-light-surface border-2 border-light-outline-variant object-contain shrink-0"
            />
            <div className="flex flex-col">
              <span className="font-headline text-headline-md leading-none">
                <span className="text-light-on-surface">tutur </span>
                <span className="text-emerald-brand">tangan</span>
              </span>
              <span className="font-label text-label-sm text-sage-text uppercase tracking-wider">
                Belajar Bahasa Isyarat
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-md">
            <span className="inline-flex items-center gap-gutter-xs self-start px-3.5 py-1.5 rounded-full bg-light-surface text-sage-text border border-sage-green font-label text-label-sm">
              <Leaf className="w-4 h-4" />
              26 Huruf BISINDO (A–Z Lengkap!)
            </span>

            <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-sage-text text-balance">
              Belajar BISINDO dengan ritme tenang & sehat.
            </h1>

            <p className="font-body text-body-md text-sage-text/90">
              Latihan abjad Bahasa Isyarat Indonesia & eja kata secara interaktif lewat kamera realtime, lengkap dengan{' '}
              <strong>Mode Santai</strong>, <strong>Latihan Napas</strong>, dan pengingat <strong>Jeda Digital 20-20-20</strong> untuk menjaga kesehatan mata & tanganmu.
            </p>
          </div>

          <div className="grid grid-cols-4 gap-gutter-sm pt-gutter-sm">
            {(['H', 'A', 'L', 'O'] as const).map((letter) => (
              <div
                key={letter}
                className="bg-light-surface rounded-md border-2 border-light-outline-variant p-2 flex flex-col items-center gap-1"
              >
                <img
                  src={`/assets/signs/${letter}.svg`}
                  alt={`Isyarat huruf ${letter}`}
                  className="w-12 h-12 object-contain"
                />
                <span className="font-label text-label-sm text-light-on-surface">
                  {letter}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-gutter-xl flex flex-col justify-center gap-gutter-lg bg-light-surface">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 p-1 rounded-md bg-light-surface-container border-2 border-light-outline-variant">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-sm font-label text-label-lg transition-colors ${
                mode === 'login'
                  ? 'bg-light-surface text-light-on-surface border-2 border-light-outline-variant'
                  : 'text-light-on-surface-variant hover:text-light-on-surface border-2 border-transparent'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-sm font-label text-label-lg transition-colors ${
                mode === 'register'
                  ? 'bg-light-surface text-light-on-surface border-2 border-light-outline-variant'
                  : 'text-light-on-surface-variant hover:text-light-on-surface border-2 border-transparent'
              }`}
            >
              Daftar Baru
            </button>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {mode === 'login' ? 'Selamat datang kembali!' : 'Buat akun Tutur Tangan'}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {mode === 'login'
                ? 'Lanjutkan perjalanan belajar BISINDO dengan santai.'
                : 'Simpan progres belajar, XP, dan suasana hatimu di Supabase.'}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-md bg-red-50 border-2 border-light-error text-light-error font-body text-body-md">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-md bg-sage-tint border-2 border-sage-green text-sage-text font-body text-body-md">
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            {mode === 'register' && (
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wide">
                  Nama Panggilan
                </span>
                <div className="relative">
                  <User className="w-5 h-5 text-light-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: Nadia Putri"
                    className="w-full pl-11 pr-4 py-3 rounded-md bg-light-surface-container border-2 border-light-outline-variant font-body text-body-md text-light-on-surface focus:outline-none focus:border-sky-brand focus:bg-light-surface transition-colors"
                  />
                </div>
              </label>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wide">
                Email
              </span>
              <div className="relative">
                <Mail className="w-5 h-5 text-light-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full pl-11 pr-4 py-3 rounded-md bg-light-surface-container border-2 border-light-outline-variant font-body text-body-md text-light-on-surface focus:outline-none focus:border-sky-brand focus:bg-light-surface transition-colors"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wide">
                Kata Sandi
              </span>
              <div className="relative">
                <Lock className="w-5 h-5 text-light-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-11 pr-4 py-3 rounded-md bg-light-surface-container border-2 border-light-outline-variant font-body text-body-md text-light-on-surface focus:outline-none focus:border-sky-brand focus:bg-light-surface transition-colors"
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg tracking-wide transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
            >
              {submitting
                ? 'Memproses...'
                : mode === 'login'
                  ? 'Masuk ke Tutur Tangan'
                  : 'Daftar & Mulai Belajar'}
            </button>
          </form>

          <div className="relative flex items-center justify-center">
            <div className="w-full border-t-2 border-light-outline-variant" />
            <span className="px-3 bg-light-surface font-label text-label-sm text-light-on-surface-variant shrink-0">
              atau coba langsung
            </span>
            <div className="w-full border-t-2 border-light-outline-variant" />
          </div>

          <button
            type="button"
            onClick={handleDemo}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-md bg-light-secondary-container text-light-on-secondary-container border-2 border-sky-brand border-b-4 font-label text-label-lg transition-transform duration-button-press hover:brightness-95 active:translate-y-0.5 active:border-b-2"
          >
            <Sparkles className="w-5 h-5" />
            Masuk Mode Demo Instan
          </button>

          {!isSupabaseConfigured && (
            <p className="text-center font-body text-xs text-light-on-surface-variant">
              Supabase belum dikonfigurasi di <code>.env</code> — login akan otomatis berjalan dengan penyimpanan lokal.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
