import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

/**
 * 📋 Présence en classe (Nadia, 2026-11-19) : copie compacte de la ligne de l'élève de « Vue de la classe » (page Présence),
 * toujours affichée sur l'accueil, juste au-dessus des cartes Prière / Hadith. Seulement les dates et les ronds :
 * pas de colonne « Élève » ni de prénom (c'est son propre compte). Jamais de défilement : on garde les séances les plus
 * récentes qui tiennent dans la largeur. Toucher la carte ouvre la page Présence.
 * Même cache que la page Présence (['my-attendance', id]) → déjà vu = lisible sans réseau, et mis à jour en direct.
 */
const COULEUR: Record<string, { c: string; l: string }> = {
  present: { c: 'bg-green-500', l: 'Présent' },
  absent: { c: 'bg-red-500', l: 'Absent' },
  late: { c: 'bg-yellow-400', l: 'En retard' },
  justified: { c: 'bg-blue-500', l: 'Absence justifiée' },
};
const COLONNE = 44; // largeur d'une date (px)
const COLONNE_REPLIABLE = 36; // accueil : ronds un peu plus petits (11/12)

const jjmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/**
 * 🔗 2026-11-26 (Nadia : liens entre cartes, L11/L20) : `eleveId` = la présence d'un AUTRE élève (son enfant dans
 * l'Espace parents, ou un élève dans sa fiche côté enseignante) ; `onOuvrir` remplace l'ouverture de la page Présence.
 */
export default function PresenceEnClasse({ eleveId, onOuvrir, vide, repliable }: { eleveId?: string; onOuvrir?: () => void; vide?: string; repliable?: boolean } = {}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const boite = useRef<HTMLDivElement>(null);
  const [largeur, setLargeur] = useState(0);
  // 🗜️ 11/12 (Nadia) : sur l'accueil, carte PLIÉE au départ (titre + « en savoir + » + une ligne de ronds) ; toucher la carte la déplie
  const [ouvert, setOuvert] = useState(!repliable);
  const qui = eleveId ?? user?.id;

  const { data: lignes = [], isFetched } = useQuery({
    queryKey: ['my-attendance', qui],
    enabled: !!qui,
    queryFn: async () => {
      const { data, error } = await supabase.from('attendance_records').select('*').eq('user_id', qui!).order('date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  useEffect(() => {
    const el = boite.current;
    if (!el) return;
    const ro = new ResizeObserver((e) => setLargeur(Math.floor(e[0].contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [lignes.length]);

  if (!lignes.length) return vide && isFetched ? <p className="rounded-xl bg-muted p-3 text-sm">📋 {vide}</p> : null;
  // Une seule note par date (la plus récente si doublon), de la plus ancienne à la plus récente
  const parDate = new Map<string, string>();
  for (const r of lignes) if (!parDate.has(r.date)) parDate.set(r.date, r.status);
  const toutes = [...parDate.entries()].sort(([a], [b]) => a.localeCompare(b));
  const colonne = repliable ? COLONNE_REPLIABLE : COLONNE;
  const place = largeur ? Math.max(1, Math.floor(largeur / colonne)) : toutes.length;
  const visibles = toutes.slice(-place);
  const rond = repliable ? 'h-5 w-5' : 'h-6 w-6';

  const lignesRonds = (
    <div ref={boite} className="mt-1 overflow-hidden">
      <div className="flex">
        {visibles.map(([d, s]) => (
          <div key={d} className="flex shrink-0 flex-col items-center gap-1 border-l border-border first:border-l-0" style={{ width: colonne }}>
            {ouvert && <span className="text-[11px] tabular-nums text-muted-foreground">{jjmm(d)}</span>}
            <span title={COULEUR[s]?.l ?? s} aria-label={`${jjmm(d)} : ${COULEUR[s]?.l ?? s}`}
              className={`${rond} rounded-full ${COULEUR[s]?.c ?? 'bg-muted'}`} />
          </div>
        ))}
      </div>
    </div>
  );
  const legende = (
    /* 🎨 Légende des couleurs (Nadia, 2026-11-26) : discrète mais lisible par les élèves */
    <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 border-t border-border/60 pt-1 text-[10px] leading-tight text-muted-foreground">
      <span className="font-bold">Légende :</span>
      {Object.values(COULEUR).map((c) => (
        <span key={c.l} className="inline-flex items-center gap-1"><span className={`h-2.5 w-2.5 shrink-0 rounded-full ${c.c}`} aria-hidden />{c.l}</span>
      ))}
    </div>
  );
  const fond = 'fond-progres w-full rounded-2xl border border-amber-100 bg-gradient-to-r from-amber-50/80 via-sky-50/80 to-violet-50/80 px-3 py-2 text-left shadow-sm transition dark:border-border dark:from-amber-950/20 dark:via-sky-950/20 dark:to-violet-950/20';

  if (repliable) {
    // Carte de l'accueil : toucher n'importe où = plier / déplier ; la page Présence reste à un lien (fonction validée gardée)
    return (
      <div role="button" tabIndex={0} aria-expanded={ouvert} aria-label={ouvert ? 'Présence en classe : réduire' : 'Présence en classe : en savoir plus'}
        onClick={() => setOuvert((o) => !o)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOuvert((o) => !o); } }}
        className={`${fond} cursor-pointer select-none py-1.5 active:scale-[0.99]`}>
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 text-sm font-extrabold text-foreground">📋 Présence en classe</p>
          <span className="shrink-0 rounded-full border border-sky-200 bg-white/80 px-2.5 py-0.5 text-xs font-bold text-sky-800 dark:bg-background dark:text-sky-200">
            {ouvert ? '▲ Réduire' : 'En savoir +'}
          </span>
        </div>
        {lignesRonds}
        {ouvert && (
          <>
            {legende}
            <div className="mt-1 flex justify-end">
              <button type="button" onClick={(e) => { e.stopPropagation(); if (onOuvrir) onOuvrir(); else navigate('/attendance'); }}
                className="text-xs font-bold text-sky-800 underline underline-offset-2 dark:text-sky-200">Ouvrir la page Présence ›</button>
            </div>
          </>
        )}
      </div>
    );
  }

  // Présence d'un autre élève sans action : simple affichage (la page Présence montre celle du compte connecté)
  const simple = !!eleveId && !onOuvrir;
  const Boite = simple ? 'div' : 'button';
  return (
    <Boite {...(simple ? {} : { type: 'button' as const, onClick: () => (onOuvrir ? onOuvrir() : navigate('/attendance')),
      'aria-label': onOuvrir ? 'Présence en classe : ouvrir' : 'Présence en classe : ouvrir la page Présence' })}
      className={`${fond} active:scale-[0.99]`}>
      {/* 04/12 (Nadia) : le fond de l'ancienne carte « Progrès » (retirée), avec ses couleurs de saison (classe fond-progres) */}
      <p className="text-sm font-extrabold text-foreground">📋 Présence en classe</p>
      {lignesRonds}
      {legende}
    </Boite>
  );
}
