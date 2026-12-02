import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { matiereOf } from '@/lib/devoirMatieres';
import { fondMatiere, matiereDe } from '@/lib/devoirFichiers';
import { cleCours, compteARebours, estFaitRange, jourCourt, type Rangement } from '@/lib/rotationDevoirs';
import { ordreLignesEleve } from '@/lib/devoirsLibres';

/** Un devoir déjà rangé par la rotation (voir src/lib/rotationDevoirs.ts) */
export interface DevoirRange {
  id: string;
  titre: string;
  type: string;
  date_limite?: string;
  statut_rendu: string | null;
  rendu: boolean;
  etapes: string[];
  etapesFaites: number[];
  rang: Rangement;
  /** Heure du cours où ce devoir est attendu */
  heureRendu: Date;
  retard: boolean;
  /** 2026-11-04 : ligne personnelle (emoji / nom), consigne audio et documents du professeur */
  matiere_label?: string | null;
  matiere_emoji?: string | null;
  consigne_audio_url?: string | null;
  pieces_jointes?: unknown[];
}

export type Onglet = 'semaine' | 'passee' | 'historique';

const jourLong = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

/** Pastille d'état d'un devoir */
function etat(d: DevoirRange, passe: boolean) {
  const fait = estFaitRange(d);
  if (d.statut_rendu === 'a_refaire') return { t: '🔄 à refaire', c: 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-200' };
  if (!fait) return passe ? { t: '✗ pas fait', c: 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-200' } : { t: 'à faire', c: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200' };
  const retard = d.retard ? ' · ⏰ en retard' : '';
  if (d.statut_rendu === 'corrige') return { t: `💎 validé${retard}`, c: 'bg-green-100 text-green-800 dark:bg-green-950/50 dark:text-green-200' };
  return { t: `🟠 envoyé${retard}`, c: 'bg-orange-100 text-orange-800 dark:bg-orange-950/50 dark:text-orange-200' };
}

/**
 * 📓 Cahier de texte en 3 onglets (proposition B, 2026-10-27) : « Cette semaine » (ouvert par défaut) · « Semaine passée » (grisé)
 * · « Historique » (bande de semaines à faire glisser, proposition C, + filtre par matière, idée 6).
 * Les devoirs sont écrits à la main (proposition D). 2026-11-19 (Nadia) : plus de « À rattraper » : un devoir pas fait reste
 * simplement à sa semaine (« Semaine passée », puis « Historique »), visible seulement par l'enseignante.
 * Le même composant sert au professeur (`renderLigne` / `entete` adaptés).
 */
export function CahierRotation({ devoirs, renderDetail, prochainCours, pageKey, coursHistorique, vide, simple = false }: {
  devoirs: DevoirRange[];
  /** 🧒 Élèves (demande de Nadia, 2026-11-05) : SEULEMENT « Cette semaine », sans onglets.
   *  Le passé reste pour l'enseignante (Récapitulatif › 📜 Historique, mode fantôme). */
  simple?: boolean;
  renderDetail: (d: DevoirRange) => React.ReactNode;
  /** Prochain cours (compte à rebours quand aucun devoir n'est encore donné) */
  prochainCours: Date | null;
  /** Clé localStorage de l'animation « page qui tourne » (idée 9) ; absente = pas d'animation */
  pageKey?: string;
  /** Cours passés à montrer dans la bande (même sans devoir), du plus ancien au plus récent */
  coursHistorique: Date[];
  vide?: string;
}) {
  const [onglet, setOnglet] = useState<Onglet>('semaine');
  const [ouvertId, setOuvertId] = useState<string | null>(null);
  // La page du devoir se ferme avec « Retour » ou la touche Échap ; la page de derrière ne défile pas pendant ce temps
  useEffect(() => {
    if (!ouvertId) return;
    const echap = (e: KeyboardEvent) => { if (e.key === 'Escape') setOuvertId(null); };
    window.addEventListener('keydown', echap);
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', echap); document.body.style.overflow = avant; };
  }, [ouvertId]);
  const [semaineChoisie, setSemaineChoisie] = useState<string | null>(null);
  const [matiere, setMatiere] = useState<string | null>(null);
  const [tourne, setTourne] = useState(false);
  const bande = useRef<HTMLDivElement>(null);
  const now = new Date();

  const semaine = devoirs.filter((d) => d.rang === 'semaine');
  const passee = devoirs.filter((d) => d.rang === 'passee');
  const historique = devoirs.filter((d) => d.rang === 'historique');
  const pasFaitsPassee = passee.filter((d) => !estFaitRange(d)).length;

  // 📅 Bande de semaines : tous les cours passés (même sans devoir) + ceux des devoirs rangés
  const semaines = useMemo(() => {
    const cles = new Map<string, Date>();
    coursHistorique.forEach((c) => cles.set(cleCours(c), c));
    historique.forEach((d) => cles.set(cleCours(d.heureRendu), d.heureRendu));
    return [...cles.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [coursHistorique, historique]);
  const semaineActive = semaineChoisie ?? semaines[semaines.length - 1]?.[0] ?? null;

  // L'historique s'ouvre sur la semaine la plus récente (au bout de la bande)
  useEffect(() => {
    if (onglet === 'historique' && bande.current) bande.current.scrollLeft = bande.current.scrollWidth;
  }, [onglet, semaines.length]);

  // 📖 Idée 9 : à l'heure du cours, la page se tourne une seule fois
  const pageActuelle = semaine[0] ? cleCours(semaine[0].heureRendu) : prochainCours ? cleCours(prochainCours) : '';
  useEffect(() => {
    if (!pageKey || !pageActuelle) return;
    try {
      const avant = localStorage.getItem(pageKey);
      if (avant && avant !== pageActuelle) setTourne(true);
      localStorage.setItem(pageKey, pageActuelle);
    } catch { /* stockage indisponible : pas d'animation */ }
  }, [pageKey, pageActuelle]);

  const ligne = (d: DevoirRange, passe: boolean) => {
    const m = matiereDe(d);
    const fait = estFaitRange(d);
    const chip = etat(d, passe);
    // 02/12 (Nadia) : le nom de la matière bien en évidence AU-DESSUS du devoir, surligné en rouge (il était discret dessous)
    const sous = d.etapes.length > 0 && !fait ? `💎 ${d.etapesFaites.length}/${d.etapes.length} étape${d.etapes.length > 1 ? 's' : ''}` : '';
    const ouvert = ouvertId === d.id;
    return (
      <div key={d.id} id={`devoir-${d.id}`} className="scroll-mt-24">
        <button type="button" onClick={() => setOuvertId(ouvert ? null : d.id)} aria-expanded={ouvert}
          className={cn('w-full flex items-center gap-2.5 rounded-xl border bg-card/95 px-3 py-2 text-left shadow-sm transition-colors',
            ouvert ? 'border-sky-400' : 'border-border hover:border-sky-300', passe && !ouvert && 'opacity-70')}>
          {/* 🎨 Idée 7 (2026-11-04) : pictogramme de couleur par matière, pour les enfants qui ne lisent pas encore */}
          <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl text-2xl', fondMatiere(d.type))}>{m.emoji}</span>
          <span className="flex-1 min-w-0">
            <span className="mb-0.5 inline-block rounded-md bg-red-100 px-1.5 py-0.5 text-xs font-black uppercase tracking-wide text-red-700 ring-1 ring-red-300 dark:bg-red-950/60 dark:text-red-200 dark:ring-red-800">{m.label}</span>
            <span className={cn('block cahier-main text-lg leading-6 [overflow-wrap:anywhere]', fait && passe && 'text-muted-foreground')}>{d.titre}</span>
            {(sous || d.consigne_audio_url || d.pieces_jointes?.length) ? (
              <span className="block text-[11px] text-muted-foreground">{[sous, d.consigne_audio_url ? '🎧 consigne à écouter' : '', d.pieces_jointes?.length ? `📎 ${d.pieces_jointes.length}` : ''].filter(Boolean).join(' · ')}</span>
            ) : null}
          </span>
          <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold', chip.c)}>{chip.t}</span>
        </button>
        {/* 📄 27/11 (Nadia : « le fait de déplier, ça perturbe ») : le devoir s'ouvre dans SA page, plein écran, avec « Retour » */}
        {ouvert && createPortal(
          <div role="dialog" aria-modal="true" aria-label={d.titre}
            className="fixed inset-0 z-[75] flex flex-col bg-background">
            <div className="flex items-center gap-2 border-b bg-card px-3 py-2 shadow-sm" style={{ paddingTop: 'max(8px, env(safe-area-inset-top, 0px))' }}>
              <button type="button" onClick={() => setOuvertId(null)}
                className="flex items-center gap-1.5 rounded-full border-2 border-border bg-background px-3 py-1.5 text-sm font-bold">
                <ArrowLeft className="h-4 w-4" /> Retour
              </button>
              <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xl', fondMatiere(d.type))}>{m.emoji}</span>
              <span className="min-w-0 flex-1 cahier-main text-lg leading-6 [overflow-wrap:anywhere]">{d.titre}</span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom, 0px))' }}>
              <div className="mx-auto max-w-2xl">{renderDetail(d)}</div>
            </div>
          </div>, document.body)}
      </div>
    );
  };

  const parCours = (liste: DevoirRange[], titre: (c: Date) => string, passe: boolean) => {
    const groupes = new Map<string, DevoirRange[]>();
    liste.forEach((d) => { const k = cleCours(d.heureRendu); groupes.set(k, [...(groupes.get(k) || []), d]); });
    return [...groupes.entries()].sort(([a], [b]) => (passe ? b.localeCompare(a) : a.localeCompare(b))).map(([k, l]) => {
      const c = l[0].heureRendu;
      const reste = !passe ? compteARebours(c, now) : null;
      return (
        <div key={k} className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className={cn('cahier-main text-lg leading-8 flex-1 min-w-[10rem]', passe && 'text-muted-foreground')}>{titre(c)}</p>
            {reste && (
              <span className={cn('shrink-0 rounded-full px-4 py-1.5 text-[22px] leading-7 font-extrabold',
                reste.veille ? 'bg-orange-100 text-orange-800 dark:bg-orange-950/50 dark:text-orange-200' : 'bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200')}>{reste.texte}</span>
            )}
          </div>
          {/* 📝 Les devoirs libres en premier, au-dessus des sourates (Nadia, 2026-11-26) */}
          {ordreLignesEleve(l).map((d) => ligne(d, passe))}
        </div>
      );
    });
  };

  const onglets: { k: Onglet; t: string; n?: number }[] = [
    { k: 'semaine', t: 'Cette semaine' },
    { k: 'passee', t: 'Semaine passée', n: pasFaitsPassee },
    { k: 'historique', t: 'Historique' },
  ];

  // Historique : la semaine choisie, ou toutes les semaines d'une matière (idée 6)
  const matieresHisto = [...new Set(historique.map((d) => d.type))];
  const histoVu = matiere ? historique.filter((d) => d.type === matiere) : historique.filter((d) => cleCours(d.heureRendu) === semaineActive);

  return (
    <div className="space-y-3">
      {/* Les 3 onglets (proposition B) */}
      {!simple && <div role="tablist" className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {onglets.map((o) => (
          <button key={o.k} type="button" role="tab" aria-selected={onglet === o.k} onClick={() => { setOnglet(o.k); setOuvertId(null); }}
            className={cn('relative rounded-lg px-1.5 py-2 text-[13px] sm:text-sm font-extrabold leading-tight transition-colors',
              onglet === o.k ? 'bg-card shadow-sm text-sky-700 dark:text-sky-300' : 'text-muted-foreground')}>
            {o.t}
            {!!o.n && <span className="ml-1 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground align-middle">{o.n}</span>}
          </button>
        ))}
      </div>}

      <div key={onglet} className={cn('cahier-papier rounded-r-2xl px-3 pt-2 pb-3 space-y-2', tourne && onglet === 'semaine' && 'page-tourne')}
        onAnimationEnd={() => setTourne(false)}>
        {/* 📢 2026-11-11 (Nadia) : un titre pour annoncer les devoirs de la semaine */}
        {simple && onglet === 'semaine' && (
          <p className="mx-auto w-fit rounded-full border-2 border-rose-300 dark:border-rose-800 bg-gradient-to-r from-amber-50 to-rose-100 dark:from-amber-950/40 dark:to-rose-950/40 px-5 py-1.5 text-center text-lg sm:text-xl font-extrabold tracking-wide text-rose-700 dark:text-rose-200 shadow-sm">📌 Devoirs à faire</p>
        )}
        {onglet === 'semaine' && (
          semaine.length ? parCours(semaine, (c) => `Pour ${jourLong(c)} :`, false) : (
            <div className="space-y-1 py-1">
              <p className="cahier-main text-lg leading-8 text-muted-foreground">{vide ?? 'Ton professeur va bientôt donner les devoirs de la semaine 📚'}</p>
              {prochainCours && <p className="text-[11px] font-semibold text-muted-foreground">Prochain cours : {jourLong(prochainCours)}</p>}
            </div>
          )
        )}

        {onglet === 'passee' && (
          <>
            {passee.length ? parCours(passee, (c) => `Cours du ${jourLong(c)}`, true)
              : <p className="cahier-main text-lg leading-8 text-muted-foreground">Rien pour la semaine passée</p>}
          </>
        )}

        {onglet === 'historique' && (
          <>
            {/* 📅 Bande de semaines (proposition C) : on glisse vers la gauche pour remonter le temps */}
            {semaines.length > 0 ? (
              <div ref={bande} className="flex gap-1.5 overflow-x-auto pb-1 snap-x [scrollbar-width:thin]">
                {semaines.map(([k, c]) => {
                  const ds = historique.filter((d) => cleCours(d.heureRendu) === k);
                  const pasFait = ds.some((d) => !estFaitRange(d));
                  const actif = !matiere && k === semaineActive;
                  return (
                    <button key={k} type="button" onClick={() => { setMatiere(null); setSemaineChoisie(k); setOuvertId(null); }} aria-pressed={actif}
                      className={cn('snap-end shrink-0 rounded-xl border-2 px-2.5 py-1.5 text-center leading-tight',
                        actif ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40' : 'border-border bg-card', !ds.length && 'opacity-50')}>
                      <span className="block text-[11px] font-extrabold">{c.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
                      <span className="block text-[10px]">{!ds.length ? '—' : pasFait ? '✗' : '✓'}</span>
                    </button>
                  );
                })}
              </div>
            ) : <p className="cahier-main text-lg leading-8 text-muted-foreground">Pas encore d'historique</p>}

            {/* Idée 6 : par matière, sur toutes les semaines */}
            {matieresHisto.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setMatiere(null)} aria-pressed={!matiere}
                  className={cn('rounded-full border px-2.5 py-1 text-[11px] font-bold', !matiere ? 'bg-sky-600 text-white border-sky-600' : 'bg-card')}>📅 Par semaine</button>
                {matieresHisto.map((t) => (
                  <button key={t} type="button" onClick={() => { setMatiere(t); setOuvertId(null); }} aria-pressed={matiere === t}
                    className={cn('rounded-full border px-2.5 py-1 text-[11px] font-bold', matiere === t ? 'bg-sky-600 text-white border-sky-600' : 'bg-card')}>
                    {matiereOf(t).emoji} {matiereOf(t).label}
                  </button>
                ))}
              </div>
            )}

            {histoVu.length ? parCours(histoVu, (c) => `Cours du ${jourLong(c)}`, true)
              : semaines.length > 0 && <p className="cahier-main text-lg leading-8 text-muted-foreground">Pas de devoir cette semaine-là</p>}
          </>
        )}
      </div>
    </div>
  );
}
