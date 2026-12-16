import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { untypedDb } from '@/lib/untypedDb';
import { useRealtimeRefresh } from '@/hooks/useRealtimeRefresh';
import { matiereOf } from '@/lib/devoirMatieres';
import { criteresNotes, formatNote, noteFinale, titreEvaluation, type Evaluation, type NoteEleve } from '@/lib/evaluations';

/**
 * 🏅 « Résultat de l'évaluation du … » (Nadia, 16/12) : proposition 4 « le mot de la maîtresse » (une lettre),
 * avec la note À GAUCHE en polaroid épinglé (style de la proposition 7, la note seule), le mot à droite,
 * puis les critères notés (un critère sans note ne s'affiche pas). Seulement la DERNIÈRE évaluation publiée ;
 * aucune note → carte cachée (sauf `vide`, pour l'Espace parents et la fiche de l'élève).
 * La 1ʳᵉ fois, l'élève ouvre l'enveloppe en la touchant. Lecture : l'élève, ses parents, l'enseignante (règles RLS).
 * Même cache React Query que le reste → déjà vu = lisible sans réseau.
 */
const ECRITURE = { fontFamily: "'Bradley Hand', 'Segoe Print', 'Comic Sans MS', cursive" };
const CLE_OUVERTES = 'dinislam_evaluations_ouvertes';
const lireOuvertes = (): string[] => { try { return JSON.parse(localStorage.getItem(CLE_OUVERTES) || '[]'); } catch { return []; } };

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
  const [ouvertes, setOuvertes] = useState<string[]>(lireOuvertes);
  if (!data) return vide && isFetched ? <p className="rounded-xl bg-muted p-3 text-sm">🏅 {vide}</p> : null;
  const { ev, note } = data;
  const m = matiereOf(ev.matiere);
  const valeur = noteFinale(ev.criteres, note.points || {}, note.note);
  const criteres = criteresNotes(ev.criteres, note.points || {});
  const titre = `${titreEvaluation(ev.date_eval)} · ${m.emoji} ${m.label}`;

  // ✉️ L'enveloppe : seulement pour l'élève lui-même, la 1ʳᵉ fois
  if (!eleveId && !ouvertes.includes(note.id)) {
    const ouvrir = () => {
      const l = [...ouvertes, note.id];
      setOuvertes(l);
      try { localStorage.setItem(CLE_OUVERTES, JSON.stringify(l.slice(-50))); } catch { /* stockage indisponible */ }
    };
    return (
      <button type="button" onClick={ouvrir} data-enveloppe
        className="w-full rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-center shadow-sm transition active:scale-[0.99] dark:border-amber-700 dark:bg-amber-950/40">
        <span className="block text-4xl" aria-hidden>✉️</span>
        <span className="block font-extrabold text-amber-950 dark:text-amber-100">{titre}</span>
        <span className="block text-sm text-amber-900/80 dark:text-amber-200/80">Ton résultat est arrivé ! Touche pour ouvrir la lettre</span>
      </button>
    );
  }

  return (
    <section aria-label={titre} data-note-evaluation
      className="rounded-2xl border-2 border-amber-300 bg-[#fffaf0] p-3 text-stone-900 shadow-sm dark:border-amber-700 dark:bg-[#2a2012] dark:text-amber-50">
      <h3 className="text-[15px] font-extrabold leading-snug">✉️ {titre}</h3>
      <div className="mt-3 flex items-start gap-3">
        {/* 📌 Polaroid épinglé : la note seule */}
        <div data-polaroid className="relative mt-1 w-24 shrink-0 -rotate-3 bg-white p-1.5 pb-3 shadow-md">
          <span aria-hidden className="absolute -top-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-red-600 shadow" />
          <div className="grid h-16 place-items-center bg-emerald-50 text-emerald-900" style={ECRITURE}>
            {note.absent
              ? <span className="text-base font-bold leading-tight text-center">Absent(e)</span>
              : <span className="text-2xl font-bold">{valeur === null ? '—' : `${formatNote(valeur)}/20`}</span>}
          </div>
        </div>
        {/* 💌 Le mot de la maîtresse */}
        <div data-mot-maitresse className="min-w-0 flex-1">
          <p className="whitespace-pre-line text-lg leading-snug" style={ECRITURE}>
            {note.absent ? 'Tu étais absent(e) le jour de l’évaluation.' : (note.commentaire?.trim() || 'Bravo pour ton travail !')}
          </p>
          <p className="mt-1 text-right text-base" style={ECRITURE}>— Ta maîtresse</p>
        </div>
      </div>
      {!note.absent && criteres.length > 0 && (
        <ul className="mt-2 grid gap-0.5 border-t border-amber-300/70 pt-2 text-sm dark:border-amber-700/70">
          {criteres.map((c) => (
            <li key={c.id} className="flex justify-between gap-2"><span>{c.nom}</span><b>{formatNote(note.points[c.id] as number)} / {c.max}</b></li>
          ))}
        </ul>
      )}
    </section>
  );
}
