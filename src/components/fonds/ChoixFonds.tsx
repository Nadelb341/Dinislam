import { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { useQueryClient } from '@tanstack/react-query';
import { useReglage } from '@/hooks/usePetits';
import { FONDS, FONDS_SAISONS, fondDuJour, REGLAGE_FONDS_DEFAUT, svgFond, VOILE_DEFAUT, VOILE_MAX, voileFond, type FamilleFond, type ReglageFonds } from '@/lib/fondsEcran';
import { saisonDuJour } from '@/lib/saisons';
import { CalquesFond } from './FondEcran';
import { lancerEssaiFond, useEssaiFond } from '@/lib/essaiFond';

/**
 * 🖼️ Carte « Fond d'écran » de l'enseignante (Nadia, 22/11) : tout-petits (« 🧸 Gérer l'accueil des tout-petits », jour et nuit séparés) et grands
 * (bouclier › 🔧 Apparence appli). Toucher un fond = l'activer / le mettre de côté (pour changer de temps en temps) ;
 * les fonds actifs changent chaque jour. Aperçu jour / couchant / nuit / aube.
 */
export function ChoixFonds({ qui }: { qui: 'petits' | 'grands' }) {
  const { valeur: r, changer } = useReglage<ReglageFonds>('fonds_ecran', REGLAGE_FONDS_DEFAUT);
  const [apercu, setApercu] = useState<'jour' | 'couchant' | 'nuit' | 'aube'>('jour');
  const essai = useEssaiFond();
  const queryClient = useQueryClient();
  const voile = r.voile ?? VOILE_DEFAUT;
  // Pendant qu'on glisse : le vrai fond change tout de suite (sans enregistrer) ; enregistré quand on lâche
  const voirVoile = (v: number) => queryClient.setQueryData(['reglages-appli', 'fonds_ecran'], { ...r, voile: v });
  const garderVoile = (v: number) => void changer({ ...r, voile: v });
  const familles: FamilleFond[] = qui === 'petits' ? ['jp', 'np'] : ['jg', 'ng'];
  const basculer = (cle: string) => void changer({ ...r, actifs: r.actifs.includes(cle) ? r.actifs.filter((c) => c !== cle) : [...r.actifs, cle] });
  const jour = fondDuJour(familles[0], r.actifs);
  const nuit = fondDuJour(familles[1], r.actifs);
  const etat = { jour: [0, 0], couchant: [0, .6], nuit: [1, 0], aube: [.5, .5] }[apercu];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-border bg-card p-3">
        <label htmlFor={`fonds-actif-${qui}`} className="min-w-0 cursor-pointer">
          <span className="block font-bold">Fonds d'écran dans l'appli</span>
          <span className="block text-xs text-muted-foreground">Pour tout le monde (petits et grands). Chacun peut aussi le couper sur son appareil (Paramètres).</span>
        </label>
        <Switch id={`fonds-actif-${qui}`} checked={r.actif} onCheckedChange={(v) => void changer({ ...r, actif: v })} />
      </div>

      {/* 🌫️ Voile des fonds (Nadia, 01/12) : de opaque à très transparent, pour tout le monde */}
      <div className="space-y-2 rounded-2xl border-2 border-sky-300 bg-sky-50 dark:bg-sky-950/30 p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="font-bold">🌫️ Transparence du fond</span>
          <span className="text-sm font-extrabold tabular-nums">{voile === 0 ? 'Opaque' : `${voile} %`}</span>
        </div>
        <p className="text-xs text-muted-foreground">
          0 % = image opaque, avec toutes ses couleurs. Plus tu montes, plus l'image s'éclaircit (mêmes couleurs, juste plus douces ; la nuit garde un peu plus de bleu) (jusqu'à {VOILE_MAX} %).
          L'aperçu ci-dessous change tout de suite ; le réglage est le même pour tout le monde.
        </p>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold whitespace-nowrap">🎨 Opaque</span>
          <Slider aria-label="Transparence du fond" min={0} max={VOILE_MAX} step={5} value={[voile]}
            onValueChange={([v]) => voirVoile(v)} onValueCommit={([v]) => garderVoile(v)} className="flex-1" />
          <span className="text-xs font-bold whitespace-nowrap">🌫️ Transparent</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {([[0, '🎨 Opaque'], [40, '🙂 Léger'], [VOILE_DEFAUT, '🌫️ Doux'], [80, '☁️ Très doux']] as const).map(([v, nom]) => (
            <button key={v} type="button" onClick={() => garderVoile(v)} aria-pressed={voile === v}
              className={`rounded-xl border-2 px-2 py-1.5 text-xs font-bold ${voile === v ? 'border-sky-600 bg-sky-100 dark:bg-sky-900/50' : 'border-border bg-card'}`}>{nom}</button>
          ))}
        </div>
        {/* Petit aperçu : l'image de la saison, jour et nuit, avec ce voile */}
        <div className="grid grid-cols-2 gap-2 max-w-[220px]">
          {(['jour', 'nuit'] as const).map((m) => {
            const f = FONDS_SAISONS[saisonDuJour() as keyof typeof FONDS_SAISONS] ?? FONDS_SAISONS.hiver;
            return (
              <div key={m} className="relative aspect-[9/16] overflow-hidden rounded-lg border-2 border-border">
                <img src={m === 'nuit' ? f.nuit : f.jour} alt="" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0" style={{ backgroundImage: voileFond(voile, m === 'nuit') }} />
                <span className="absolute inset-x-0 bottom-1 mx-auto w-fit rounded-full bg-black/55 px-1.5 text-[10px] font-bold text-white">{m === 'nuit' ? '🌙 nuit' : '☀️ jour'}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 🍂 Bouton « Saison » (Nadia, 28/11) : les images des saisons, changées toutes seules à la date */}
      <div className="space-y-2 rounded-2xl border-2 border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={`fonds-saison-${qui}`} className="min-w-0 cursor-pointer">
            <span className="block font-bold">🍂 Saison</span>
            <span className="block text-xs text-muted-foreground">
              L'image de la saison se met toute seule : hiver le 1ᵉʳ décembre, printemps le 1ᵉʳ mars, été le 1ᵉʳ juin, automne le 1ᵉʳ septembre.
              Jour du Fajr au Maghrib, nuit du Maghrib au Fajr (heures de la ville de chacun). Allumé = les fonds dessinés plus bas ne s'affichent plus. 👀 Touche une image pour l'essayer sur ton appareil (15 min).
            </span>
          </label>
          <Switch id={`fonds-saison-${qui}`} checked={r.saison !== false} onCheckedChange={(v) => void changer({ ...r, saison: v })} />
        </div>
        <div className="grid grid-cols-4 gap-2">
          {(Object.keys(FONDS_SAISONS) as (keyof typeof FONDS_SAISONS)[]).map((k) => {
            const f = FONDS_SAISONS[k]; const maintenant = saisonDuJour() === k;
            return (
              <div key={k} className="space-y-1 min-w-0">
                <div className="grid grid-cols-2 gap-0.5">
                  {/* 👀 Toucher une image = l'essayer derrière l'appli (sur cet appareil, 15 min) */}
                  {(['jour', 'nuit'] as const).map((m) => {
                    const enEssai = essai?.saison === k && essai.moment === m;
                    return (
                      <button key={m} type="button" onClick={() => lancerEssaiFond(k, m)} aria-pressed={enEssai}
                        aria-label={`Essayer ${f.nom}, ${m === 'nuit' ? 'la nuit' : 'le jour'}`} className="relative block active:scale-95">
                        <img src={m === 'nuit' ? f.nuit : f.jour} alt="" className={`w-full aspect-[9/16] rounded-lg object-cover border-2 ${enEssai ? 'border-emerald-500 ring-2 ring-emerald-400' : maintenant ? 'border-amber-500' : 'border-border'}`} />
                        {enEssai && <span className="absolute inset-x-0 bottom-1 mx-auto w-fit rounded-full bg-emerald-600 px-1.5 text-[10px] font-extrabold text-white">👀 essai</span>}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] font-bold leading-tight text-center [overflow-wrap:anywhere]">{f.nom}{maintenant ? ' · maintenant' : ''}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <div className="relative w-32 shrink-0 aspect-[9/16] rounded-[20px] overflow-hidden border-4 border-slate-900 shadow-lg">
          <CalquesFond jour={jour} nuit={nuit} opNuit={jour ? etat[0] : 1} voile={etat[1]} aube={apercu === 'aube'} uid={`ap${qui}`} vendredi={false} />
          <div className="absolute inset-x-3 top-[40%] h-[16%] rounded-xl bg-white/75 dark:bg-slate-900/60 backdrop-blur-sm" />
        </div>
        <div className="space-y-1.5 min-w-0 flex-1">
          <p className="text-sm font-bold">👀 Aperçu du fond d'aujourd'hui</p>
          <div className="flex flex-wrap gap-1.5">
            {(['jour', 'couchant', 'nuit', 'aube'] as const).map((m) => (
              <button key={m} type="button" onClick={() => setApercu(m)} aria-pressed={apercu === m}
                className={`rounded-full border-2 px-3 py-1 text-xs font-bold ${apercu === m ? 'border-primary bg-primary/10' : 'border-border'}`}>
                {{ jour: '☀️ Jour', couchant: '🌇 Couchant', nuit: '🌙 Nuit', aube: '🌅 Aube' }[m]}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Le couchant commence 30 min avant le Maghrib de la ville de chacun ; la nuit arrive 20 min après. Le vendredi, une petite mosquée s'ajoute au fond du jour.</p>
        </div>
      </div>

      {familles.map((fam) => (
        <section key={fam} className="space-y-2">
          <h3 className="font-extrabold">{fam[0] === 'j' ? '☀️ Le jour' : '🌙 La nuit'}</h3>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {FONDS.filter((f) => f.famille === fam).map((f) => {
              const on = r.actifs.includes(f.cle);
              return (
                <button key={f.cle} type="button" onClick={() => basculer(f.cle)} aria-pressed={on} aria-label={`${f.nom} : ${on ? 'actif' : 'de côté'}`}
                  className="flex flex-col gap-1 text-start">
                  <span className={`relative block w-full aspect-[9/16] rounded-2xl overflow-hidden border-4 ${on ? 'border-emerald-500' : 'border-border opacity-45 grayscale'}`}>
                    <span className="absolute inset-0 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svgFond(f, `ch${f.cle}`) }} />
                    <span className={`absolute top-1 end-1 rounded-full px-1.5 text-[11px] font-extrabold ${on ? 'bg-emerald-500 text-white' : 'bg-slate-800/80 text-white'}`}>{on ? '✓' : 'de côté'}</span>
                  </span>
                  <span className="text-[11px] font-bold leading-tight [overflow-wrap:anywhere]">{f.nom}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <p className="text-xs text-muted-foreground">Vert = actif (un différent chaque jour). Gris = mis de côté, tu le remets quand tu veux.</p>
    </div>
  );
}
