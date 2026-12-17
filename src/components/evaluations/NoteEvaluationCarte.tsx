import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { untypedDb } from '@/lib/untypedDb';
import { useRealtimeRefresh } from '@/hooks/useRealtimeRefresh';
import { matiereOf } from '@/lib/devoirMatieres';
import AudioPlayer from '@/components/audio/AudioPlayer';
import {
  aideCritere, criteresNotes, dateLongue, estDepliee, formatNote, noteFinale, pluieEtoiles, titreEvaluation,
  type Evaluation, type NoteEleve,
} from '@/lib/evaluations';
import { cn } from '@/lib/utils';

/**
 * 🏅 « Résultat de ton évaluation » (Nadia, 16/12 puis 17/12) : une lettre du professeur.
 * Titre surligné rouge foncé + date en petit ; à gauche la matière puis la note seule en polaroid épinglé ;
 * environ 2 cm plus loin, le mot du professeur (« — Ton professeur ») et son message vocal s'il y en a un ;
 * en dessous, les critères notés, chacun avec « En savoir + » (explication pour les enfants).
 * Déjà ouverte ; reste dépliée pendant 3 connexions, puis se replie (on ne voit plus que le titre, un toucher la rouvre).
 * Seulement la DERNIÈRE évaluation publiée ; aucune note → carte cachée (sauf `vide`, Espace parents / fiche de l'élève).
 */
const ECRITURE = { fontFamily: "'Bradley Hand', 'Segoe Print', 'Comic Sans MS', cursive" };
const CLE_CONNEXIONS = 'dinislam_evaluation_connexions';
const CLE_ETOILES = 'dinislam_evaluation_etoiles';
const lireJson = <T,>(cle: string, defaut: T): T => { try { return JSON.parse(localStorage.getItem(cle) || '') as T; } catch { return defaut; } };
const ecrire = (cle: string, v: unknown) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* stockage indisponible */ } };

/** Compte les connexions (une par ouverture de l'appli) pendant lesquelles l'élève a vu ce résultat */
function compterConnexion(noteId: string): number {
  const compteurs = lireJson<Record<string, number>>(CLE_CONNEXIONS, {});
  let deja = false;
  try { deja = sessionStorage.getItem(`${CLE_CONNEXIONS}_${noteId}`) === '1'; sessionStorage.setItem(`${CLE_CONNEXIONS}_${noteId}`, '1'); } catch { deja = true; }
  if (!deja) {
    compteurs[noteId] = (compteurs[noteId] ?? 0) + 1;
    ecrire(CLE_CONNEXIONS, Object.fromEntries(Object.entries(compteurs).slice(-30)));
  }
  return compteurs[noteId] ?? 1;
}

function useDerniereEvaluation(qui: string | undefined) {
  const q = useQuery({
    queryKey: ['evaluation-derniere', qui],
    enabled: !!qui,
    queryFn: async () => {
      const { data: notes, error } = await untypedDb.from('evaluation_notes').select('*').eq('eleve_id', qui!);
      if (error) throw error;
      const ids = (notes || []).map((n) => n.evaluation_id);
      if (!ids.length) return null;
      const { data: evals, error: e2 } = await untypedDb.from('evaluations').select('*').in('id', ids).eq('publie', true)
        .order('date_eval', { ascending: false }).order('publie_le', { ascending: false }).limit(1);
      if (e2) throw e2;
      const ev = (evals?.[0] ?? null) as Evaluation | null;
      if (!ev) return null;
      return { ev, note: (notes as NoteEleve[]).find((n) => n.evaluation_id === ev.id)! };
    },
  });
  useRealtimeRefresh(['evaluations', 'evaluation_notes'], () => { void q.refetch(); }, !!qui);
  return q;
}

export default function NoteEvaluationCarte({ eleveId, vide }: { eleveId?: string; vide?: string } = {}) {
  const { user } = useAuth();
  const qui = eleveId ?? user?.id;
  const { data, isFetched } = useDerniereEvaluation(qui);
  if (!data) return vide && isFetched ? <p className="rounded-xl bg-muted p-3 text-sm">🏅 {vide}</p> : null;
  return <Lettre key={data.note.id} ev={data.ev} note={data.note} pourEleve={!eleveId} />;
}

function Lettre({ ev, note, pourEleve }: { ev: Evaluation; note: NoteEleve; pourEleve: boolean }) {
  // L'élève : dépliée pendant 3 connexions, puis repliée. Parents et professeur : toujours dépliée.
  const [ouverte, setOuverte] = useState(() => !pourEleve || estDepliee(compterConnexion(note.id)));
  const [aide, setAide] = useState<string | null>(null);
  const valeur = noteFinale(ev.criteres, note.points || {}, note.note);
  // ✨ Pluie d'étoiles à 16 et plus : une seule fois, pour l'élève
  const [etoiles] = useState(() => {
    if (!pourEleve || note.absent || !pluieEtoiles(valeur)) return false;
    const vues = lireJson<string[]>(CLE_ETOILES, []);
    if (vues.includes(note.id)) return false;
    ecrire(CLE_ETOILES, [...vues, note.id].slice(-30));
    return true;
  });
  const m = matiereOf(ev.matiere);
  const criteres = criteresNotes(ev.criteres, note.points || {});
  const titre = pourEleve ? titreEvaluation() : 'Résultat de l’évaluation';

  return (
    <section aria-label={titre} data-note-evaluation data-depliee={ouverte ? 'oui' : 'non'}
      className="relative overflow-hidden rounded-2xl border-2 border-amber-300 bg-[#fffaf0] p-3 text-stone-900 shadow-sm dark:border-amber-700 dark:bg-[#2a2012] dark:text-amber-50">
      {etoiles && <PluieEtoiles />}
      <button type="button" onClick={() => setOuverte((o) => !o)} aria-expanded={ouverte} className="flex w-full items-start gap-2 text-left">
        <span className="min-w-0 flex-1">
          <mark data-titre-evaluation className="rounded-md bg-red-900 px-2 py-0.5 text-[15px] font-extrabold leading-snug text-white [box-decoration-break:clone]">✉️ {titre}</mark>
          {ouverte && <span className="mt-1 block text-xs text-stone-600 dark:text-amber-200/80">{dateLongue(ev.date_eval)}</span>}
        </span>
        <ChevronDown aria-hidden className={cn('mt-0.5 h-5 w-5 shrink-0 text-red-900 transition-transform dark:text-red-300', ouverte && 'rotate-180')} />
      </button>

      {ouverte && (
        <>
          <div className="mt-3 flex items-start gap-[2cm]">
            {/* À gauche : la matière, puis la note seule en polaroid épinglé */}
            <div className="w-24 shrink-0 text-center">
              <p data-matiere className="mb-3.5 text-sm font-extrabold">{m.emoji} {m.label}</p>
              <div data-polaroid className="relative w-24 -rotate-3 bg-white p-1.5 pb-3 shadow-md">
                <span aria-hidden className="absolute -top-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-red-600 shadow" />
                <div className="grid h-16 place-items-center bg-emerald-50 text-emerald-900" style={ECRITURE}>
                  {note.absent
                    ? <span className="text-base font-bold leading-tight">Absent(e)</span>
                    : <span className="text-2xl font-bold">{valeur === null ? '—' : `${formatNote(valeur)}/20`}</span>}
                </div>
              </div>
            </div>
            {/* 💌 Le mot du professeur, environ 2 cm plus loin */}
            <div data-mot-maitresse className="min-w-0 flex-1 space-y-2">
              <p className="whitespace-pre-line text-lg leading-snug [overflow-wrap:anywhere]" style={ECRITURE}>
                {note.absent ? 'Tu étais absent(e) le jour de l’évaluation.' : (note.commentaire?.trim() || 'Bravo pour ton travail !')}
              </p>
              <p className="text-right text-base" style={ECRITURE}>— Ton professeur</p>
            </div>
          </div>
          {note.audio_url && (
            <div data-vocal-professeur className="mt-3">
              <AudioPlayer audioUrl={note.audio_url} title="🎙️ Le message de ton professeur" compact />
            </div>
          )}
          {!note.absent && criteres.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-amber-300/70 pt-2 text-sm dark:border-amber-700/70">
              {criteres.map((c) => {
                const explication = aideCritere(c);
                return (
                  <li key={c.id}>
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{c.nom}</span>
                      {explication && (
                        <button type="button" onClick={() => setAide((a) => (a === c.id ? null : c.id))} aria-expanded={aide === c.id}
                          className="shrink-0 rounded-full border border-red-900/40 bg-white px-2 py-0.5 text-xs font-bold text-red-900 dark:border-red-300/70 dark:bg-red-950 dark:text-red-100">
                          En savoir +
                        </button>
                      )}
                      <b className="w-12 shrink-0 text-right">{formatNote(note.points[c.id] as number)} / {c.max}</b>
                    </div>
                    {aide === c.id && <p data-aide-critere className="mt-1 rounded-lg bg-amber-100 p-2 text-sm leading-snug dark:bg-amber-900/40">💡 {explication}</p>}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

/** ✨ Quelques étoiles qui tombent doucement (2,5 s), sans rien cacher : elles ne captent aucun toucher */
function PluieEtoiles() {
  return (
    <div aria-hidden data-pluie-etoiles className="pointer-events-none absolute inset-0 z-10 motion-reduce:hidden">
      <style>{'@keyframes dinislamEtoile{0%{transform:translateY(-30px) rotate(0);opacity:0}15%{opacity:1}100%{transform:translateY(260px) rotate(200deg);opacity:0}}'}</style>
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} className="absolute top-0 text-lg"
          style={{ left: `${(i * 37) % 100}%`, animation: `dinislamEtoile 2.6s ease-in ${(i % 7) * 0.18}s forwards`, opacity: 0 }}>⭐</span>
      ))}
    </div>
  );
}
