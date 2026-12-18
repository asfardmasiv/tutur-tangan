import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Check, Lock, Sparkles, Star, Trophy } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { MoodCheckIn } from '../components/MoodCheckIn';
import { useAuth } from '../contexts/AuthContext';

const NODE_OFFSETS = ['-translate-x-8', 'translate-x-10', '-translate-x-4', 'translate-x-8'];

export const DashboardPage: React.FC = () => {
  const { lessons, progress, profile } = useAuth();

  const completedIds = useMemo(
    () => new Set(progress.filter((p) => p.is_completed).map((p) => p.lesson_id)),
    [progress]
  );

  const masteredLetterCount = useMemo(() => {
    const mastered = new Set<string>();
    for (const lesson of lessons) {
      if (completedIds.has(lesson.id)) {
        for (const letter of lesson.target_letters) {
          mastered.add(letter);
        }
      }
    }
    return mastered.size;
  }, [lessons, completedIds]);

  const alphabetPercent = Math.round((masteredLetterCount / 26) * 100);

  const unit1Lessons = useMemo(() => lessons.filter((l) => l.order_index <= 4), [lessons]);
  const unit2Lessons = useMemo(
    () => lessons.filter((l) => l.order_index >= 5 && l.order_index <= 6),
    [lessons]
  );
  const unit3Lessons = useMemo(
    () => lessons.filter((l) => l.order_index >= 7 && l.order_index <= 8),
    [lessons]
  );
  const unit4Lessons = useMemo(
    () => lessons.filter((l) => l.order_index >= 9 && l.order_index <= 10),
    [lessons]
  );
  const unit5Lessons = useMemo(
    () => lessons.filter((l) => l.order_index >= 11 && l.order_index <= 12),
    [lessons]
  );
  const unit6Lessons = useMemo(
    () => lessons.filter((l) => l.order_index >= 13 && l.order_index <= 14),
    [lessons]
  );
  const unit7Lessons = useMemo(() => lessons.filter((l) => l.order_index >= 15), [lessons]);

  // Determine the first incomplete lesson across all active units
  const firstIncompleteIdx = lessons.findIndex((l) => !completedIds.has(l.id));
  const activeLessonId =
    firstIncompleteIdx === -1 ? lessons[lessons.length - 1]?.id : lessons[firstIncompleteIdx]?.id;

  const renderLessonNode = (lesson: (typeof lessons)[number], idx: number, isUnitFinal: boolean) => {
    const isCompleted = completedIds.has(lesson.id);
    const isActive = lesson.id === activeLessonId && !isCompleted;
    const isLocked = !isCompleted && !isActive;
    const offsetClass = NODE_OFFSETS[idx % NODE_OFFSETS.length];

    return (
      <div key={lesson.id} className={`flex flex-col items-center gap-gutter-xs ${offsetClass}`}>
        {isActive && (
          <div className="mb-1 px-gutter-md py-1.5 rounded-md bg-light-surface border-2 border-light-outline-variant text-sky-text font-label text-label-lg uppercase tracking-wide relative animate-gentle-pulse">
            <span>{profile?.current_mood === 'lelah' ? 'MULAI SANTAI' : 'MULAI'}</span>
            <span
              className="w-3 h-3 bg-light-surface border-r-2 border-b-2 border-light-outline-variant rotate-45 absolute -bottom-2 left-1/2 -translate-x-1/2"
              aria-hidden="true"
            />
          </div>
        )}

        {isLocked ? (
          <button
            type="button"
            disabled
            aria-label={`${lesson.title}, terkunci`}
            className="w-20 h-20 rounded-full bg-light-surface-container border-2 border-light-outline-variant border-b-4 flex items-center justify-center text-light-on-surface-variant cursor-not-allowed"
          >
            {isUnitFinal ? <Trophy className="w-8 h-8" /> : <Lock className="w-7 h-7" />}
          </button>
        ) : isActive ? (
          <Link
            to={`/lesson/${lesson.id}`}
            aria-label={`Mulai ${lesson.title}`}
            className="w-24 h-24 rounded-full bg-sky-brand border-4 border-sky-depth border-b-4 ring-8 ring-light-secondary-container flex items-center justify-center text-light-on-surface transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5"
          >
            {isUnitFinal ? (
              <Trophy className="w-10 h-10 fill-amber-brand text-light-on-surface" />
            ) : (
              <Star className="w-10 h-10 fill-light-surface text-light-on-surface" />
            )}
          </Link>
        ) : (
          <Link
            to={`/lesson/${lesson.id}`}
            aria-label={`${lesson.title}, selesai — klik untuk mengulang`}
            className="w-20 h-20 rounded-full bg-emerald-brand border-2 border-emerald-depth border-b-4 flex items-center justify-center text-light-on-surface transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5"
          >
            <Check className="w-9 h-9" strokeWidth={3} />
          </Link>
        )}

        <div className="flex flex-col items-center text-center">
          <span
            className={`font-title ${
              isActive
                ? 'text-title-lg text-sky-text'
                : isCompleted
                  ? 'text-title-md text-light-on-surface'
                  : 'text-title-md text-light-on-surface-variant'
            }`}
          >
            {lesson.title}
          </span>
          <span className="font-body text-xs text-light-on-surface-variant">
            {lesson.target_letters.join(' · ')} · +{lesson.xp_reward} XP
          </span>
        </div>
      </div>
    );
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <AppShell>
      {/* Gentle Mood Check-in Card */}
      <MoodCheckIn />

      {/* Compact Quick-Jump Unit Bar */}
      <nav aria-label="Pintasan Unit Belajar" className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => scrollToSection('unit-1-section')}
          className="px-3 py-1.5 rounded-full bg-sage-tint text-sage-text border border-sage-green font-label text-xs hover:brightness-95 transition-colors"
        >
          Unit 1 · 1 Tangan
        </button>
        {unit2Lessons.length > 0 && (
          <button
            type="button"
            onClick={() => scrollToSection('unit-2-section')}
            className="px-3 py-1.5 rounded-full bg-light-secondary-container text-sky-text border border-sky-brand font-label text-xs hover:brightness-95 transition-colors"
          >
            Unit 2 · 2 Tangan
          </button>
        )}
        {unit3Lessons.length > 0 && (
          <button
            type="button"
            onClick={() => scrollToSection('unit-3-section')}
            className="px-3 py-1.5 rounded-full bg-light-tertiary-container text-amber-text border border-amber-depth font-label text-xs hover:brightness-95 transition-colors"
          >
            Unit 3 · F, W, Y
          </button>
        )}
        {unit4Lessons.length > 0 && (
          <button
            type="button"
            onClick={() => scrollToSection('unit-4-section')}
            className="px-3 py-1.5 rounded-full bg-sage-light text-sage-text border border-sage-green font-label text-xs hover:brightness-95 transition-colors"
          >
            Unit 4 · E, D, P
          </button>
        )}
        {unit5Lessons.length > 0 && (
          <button
            type="button"
            onClick={() => scrollToSection('unit-5-section')}
            className="px-3 py-1.5 rounded-full bg-light-secondary-container text-sky-text border border-sky-brand font-label text-xs hover:brightness-95 transition-colors"
          >
            Unit 5 · H, M, N
          </button>
        )}
        {unit6Lessons.length > 0 && (
          <button
            type="button"
            onClick={() => scrollToSection('unit-6-section')}
            className="px-3 py-1.5 rounded-full bg-light-tertiary-container text-amber-text border border-amber-depth font-label text-xs hover:brightness-95 transition-colors"
          >
            Unit 6 · B–S
          </button>
        )}
        {unit7Lessons.length > 0 && (
          <button
            type="button"
            onClick={() => scrollToSection('unit-7-section')}
            className="px-3 py-1.5 rounded-full bg-emerald-brand/20 text-sage-text border border-emerald-depth font-label text-xs hover:brightness-95 transition-colors"
          >
            Unit 7 · J & Z
          </button>
        )}
        <button
          type="button"
          onClick={() => scrollToSection('roadmap-section')}
          className="px-3 py-1.5 rounded-full bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant font-label text-xs hover:text-light-on-surface transition-colors"
        >
          Progres A–Z ({masteredLetterCount}/26)
        </button>
      </nav>

      {/* Unit 1 Banner */}
      <section
        id="unit-1-section"
        aria-labelledby="unit-1-title"
        className="scroll-mt-6 p-gutter-lg rounded-xl bg-emerald-brand border-2 border-emerald-depth border-b-4 flex flex-wrap items-center justify-between gap-gutter-md"
      >
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface">
            Kurikulum Pemula · 6 Huruf Statis
          </span>
          <h2 id="unit-1-title" className="font-headline text-headline-md text-light-on-surface">
            Unit 1: Abjad Dasar BISINDO
          </h2>
          <p className="font-body text-body-md text-light-on-surface">
            Pelajari gestur huruf C, I, L, O, U, dan V dengan latihan visual & kamera realtime.
          </p>
        </div>

        <Link
          to="/guide"
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 rounded-md bg-light-surface text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
        >
          <BookOpen className="w-5 h-5" />
          <span>Panduan</span>
        </Link>
      </section>

      {/* Winding Vertical Learning Path — Unit 1 */}
      <section
        aria-label="Jalur belajar Unit 1"
        className="py-gutter-md flex flex-col items-center gap-gutter-xl relative"
      >
        {unit1Lessons.map((lesson, idx) =>
          renderLessonNode(lesson, idx, idx === unit1Lessons.length - 1)
        )}
      </section>

      {/* Unit 2 Banner & Playable Path (2 Tangan BISINDO: A, T, X) */}
      {unit2Lessons.length > 0 && (
        <>
          <section
            id="unit-2-section"
            aria-labelledby="unit-2-title"
            className="scroll-mt-6 p-gutter-lg rounded-xl bg-sky-brand border-2 border-sky-depth border-b-4 flex flex-wrap items-center justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface">
                Deteksi 2 Tangan · 3 Huruf Khas BISINDO
              </span>
              <h2 id="unit-2-title" className="font-headline text-headline-md text-light-on-surface">
                Unit 2: Huruf 2 Tangan Dasar
              </h2>
              <p className="font-body text-body-md text-light-on-surface">
                Peragakan huruf A, T, dan X menggunakan kedua tangan secara realtime di kamera.
              </p>
            </div>

            <Link
              to="/guide"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 rounded-md bg-light-surface text-light-on-surface border-2 border-sky-depth border-b-4 font-label text-label-lg transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
            >
              <BookOpen className="w-5 h-5" />
              <span>Panduan</span>
            </Link>
          </section>

          <section
            aria-label="Jalur belajar Unit 2"
            className="py-gutter-md flex flex-col items-center gap-gutter-xl relative"
          >
            {unit2Lessons.map((lesson, idx) =>
              renderLessonNode(lesson, idx, idx === unit2Lessons.length - 1)
            )}
          </section>
        </>
      )}

      {/* Unit 3 Banner & Playable Path (Kombinasi 1 & 2 Tangan: F, W, Y) */}
      {unit3Lessons.length > 0 && (
        <>
          <section
            id="unit-3-section"
            aria-labelledby="unit-3-title"
            className="scroll-mt-6 p-gutter-lg rounded-xl bg-amber-brand border-2 border-amber-depth border-b-4 flex flex-wrap items-center justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface">
                Kombinasi 1 & 2 Tangan · 3 Huruf Baru
              </span>
              <h2 id="unit-3-title" className="font-headline text-headline-md text-light-on-surface">
                Unit 3: Huruf F, W & Y
              </h2>
              <p className="font-body text-body-md text-light-on-surface">
                Kuasai huruf F (1 tangan) serta W dan Y (2 tangan) untuk memperkaya kosakata isyaratmu.
              </p>
            </div>

            <Link
              to="/guide"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 rounded-md bg-light-surface text-light-on-surface border-2 border-amber-depth border-b-4 font-label text-label-lg transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
            >
              <BookOpen className="w-5 h-5" />
              <span>Panduan</span>
            </Link>
          </section>

          <section
            aria-label="Jalur belajar Unit 3"
            className="py-gutter-md flex flex-col items-center gap-gutter-xl relative"
          >
            {unit3Lessons.map((lesson, idx) =>
              renderLessonNode(lesson, idx, idx === unit3Lessons.length - 1)
            )}
          </section>
        </>
      )}

      {/* Unit 4 Banner & Playable Path (E, D, P) */}
      {unit4Lessons.length > 0 && (
        <>
          <section
            id="unit-4-section"
            aria-labelledby="unit-4-title"
            className="scroll-mt-6 p-gutter-lg rounded-xl bg-sage-green border-2 border-emerald-depth border-b-4 flex flex-wrap items-center justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface">
                Kombinasi Lanjutan · 3 Huruf Baru
              </span>
              <h2 id="unit-4-title" className="font-headline text-headline-md text-light-on-surface">
                Unit 4: Huruf E, D & P
              </h2>
              <p className="font-body text-body-md text-light-on-surface">
                Peragakan huruf E (3 jari sejajar) serta D dan P (2 tangan) — total 15 huruf BISINDO aktif!
              </p>
            </div>

            <Link
              to="/guide"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 rounded-md bg-light-surface text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
            >
              <BookOpen className="w-5 h-5" />
              <span>Panduan</span>
            </Link>
          </section>

          <section
            aria-label="Jalur belajar Unit 4"
            className="py-gutter-md flex flex-col items-center gap-gutter-xl relative"
          >
            {unit4Lessons.map((lesson, idx) =>
              renderLessonNode(lesson, idx, idx === unit4Lessons.length - 1)
            )}
          </section>
        </>
      )}

      {/* Unit 5 Banner & Playable Path (H, M, N) */}
      {unit5Lessons.length > 0 && (
        <>
          <section
            id="unit-5-section"
            aria-labelledby="unit-5-title"
            className="scroll-mt-6 p-gutter-lg rounded-xl bg-sky-brand border-2 border-sky-depth border-b-4 flex flex-wrap items-center justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface">
                2 Tangan Lanjutan · 3 Huruf Baru
              </span>
              <h2 id="unit-5-title" className="font-headline text-headline-md text-light-on-surface">
                Unit 5: Huruf H, M & N
              </h2>
              <p className="font-body text-body-md text-light-on-surface">
                Kuasai huruf H, M, dan N untuk mulai mengeja sapaan seperti HALO, NAMA, dan HATI!
              </p>
            </div>

            <Link
              to="/guide"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 rounded-md bg-light-surface text-light-on-surface border-2 border-sky-depth border-b-4 font-label text-label-lg transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
            >
              <BookOpen className="w-5 h-5" />
              <span>Panduan</span>
            </Link>
          </section>

          <section
            aria-label="Jalur belajar Unit 5"
            className="py-gutter-md flex flex-col items-center gap-gutter-xl relative"
          >
            {unit5Lessons.map((lesson, idx) =>
              renderLessonNode(lesson, idx, idx === unit5Lessons.length - 1)
            )}
          </section>
        </>
      )}

      {/* Unit 6 Banner & Playable Path (B, G, K, Q, R, S) */}
      {unit6Lessons.length > 0 && (
        <>
          <section
            id="unit-6-section"
            aria-labelledby="unit-6-title"
            className="scroll-mt-6 p-gutter-lg rounded-xl bg-amber-brand border-2 border-amber-depth border-b-4 flex flex-wrap items-center justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface">
                1 & 2 Tangan Lengkap · 6 Huruf Baru
              </span>
              <h2 id="unit-6-title" className="font-headline text-headline-md text-light-on-surface">
                Unit 6: Huruf B, G, K, Q, R & S
              </h2>
              <p className="font-body text-body-md text-light-on-surface">
                Tuntaskan 6 huruf statis terakhir untuk membuka 24/26 alfabet BISINDO!
              </p>
            </div>

            <Link
              to="/guide"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 rounded-md bg-light-surface text-light-on-surface border-2 border-amber-depth border-b-4 font-label text-label-lg transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
            >
              <BookOpen className="w-5 h-5" />
              <span>Panduan</span>
            </Link>
          </section>

          <section
            aria-label="Jalur belajar Unit 6"
            className="py-gutter-md flex flex-col items-center gap-gutter-xl relative"
          >
            {unit6Lessons.map((lesson, idx) =>
              renderLessonNode(lesson, idx, idx === unit6Lessons.length - 1)
            )}
          </section>
        </>
      )}

      {/* Unit 7 Banner & Playable Path (Huruf Gerak Dinamis: J & Z) */}
      {unit7Lessons.length > 0 && (
        <>
          <section
            id="unit-7-section"
            aria-labelledby="unit-7-title"
            className="scroll-mt-6 p-gutter-lg rounded-xl bg-emerald-brand border-2 border-emerald-depth border-b-4 flex flex-wrap items-center justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface">
                Gerak Dinamis (Motion Tracking) · Final A–Z!
              </span>
              <h2 id="unit-7-title" className="font-headline text-headline-md text-light-on-surface">
                Unit 7: Huruf Gerak J & Z
              </h2>
              <p className="font-body text-body-md text-light-on-surface">
                Gambar ayunan kelingking J dan zig-zag telunjuk Z di udara untuk menuntaskan 26/26 alfabet BISINDO!
              </p>
            </div>

            <Link
              to="/guide"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 rounded-md bg-light-surface text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
            >
              <BookOpen className="w-5 h-5" />
              <span>Panduan</span>
            </Link>
          </section>

          <section
            aria-label="Jalur belajar Unit 7"
            className="py-gutter-md flex flex-col items-center gap-gutter-xl relative"
          >
            {unit7Lessons.map((lesson, idx) =>
              renderLessonNode(lesson, idx, idx === unit7Lessons.length - 1)
            )}
          </section>
        </>
      )}

      {/* Kurikulum A-Z Lengkap (26/26 Aktif!) */}
      <section
        id="roadmap-section"
        aria-label="Ringkasan kurikulum lengkap A sampai Z"
        className="scroll-mt-6 flex flex-col gap-gutter-md pt-gutter-sm"
      >
        <div className="p-gutter-md rounded-xl bg-sage-tint border-2 border-sage-green flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
            <span className="inline-flex items-center gap-1.5 font-label text-label-md text-sage-text">
              <Sparkles className="w-4 h-4 text-sage-text" />
              <span>Kurikulum A–Z BISINDO Lengkap (26/26 Aktif!)</span>
            </span>
            <span className="font-label text-xs text-sage-text bg-light-surface border border-sage-green px-2.5 py-1 rounded-full">
              {masteredLetterCount} / 26 huruf ({alphabetPercent}%)
            </span>
          </div>
          <div
            className="w-full h-2.5 rounded-full bg-light-surface overflow-hidden border border-sage-green/40"
            role="progressbar"
            aria-valuenow={masteredLetterCount}
            aria-valuemin={0}
            aria-valuemax={26}
            aria-label="Progres penguasaan abjad BISINDO"
          >
            <div
              className="h-full rounded-full bg-emerald-brand transition-all duration-300"
              style={{ width: `${Math.max(alphabetPercent, masteredLetterCount > 0 ? 6 : 0)}%` }}
            />
          </div>
          <p className="font-body text-xs text-sage-text/90">
            Seluruh 26 huruf BISINDO (Unit 1–7: 1 tangan, 2 tangan, & gerak dinamis J/Z) sudah aktif dan bisa langsung dilatih lewat kamera realtime!
          </p>
        </div>
      </section>
    </AppShell>
  );
};
