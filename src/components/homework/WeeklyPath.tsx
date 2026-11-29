import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useConfetti } from '@/hooks/useConfetti';
import { bonusEarned, itemFill, treasureFor, type ProgramItem, type WeeklyProgram } from '@/lib/weeklyProgram';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { dureeMessage } from '@/lib/dureeMessage';
import { TreasureChest } from './TreasureChest';
import { matiereOf } from '@/lib/devoirMatieres';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { PastilleSource } from '@/components/shared/DegreAuthenticite';

/**
 * 💎 « Mon chemin de la semaine » (choix « 2 » de Nadia, 2026-10-08), en haut du Cahier de texte de l'élève.
 * Depuis le 2026-10-26 : un diamant par devoir donné à l'élève (+ celui des 99 noms) ; un devoir en étapes
 * remplit son diamant petit à petit ; 🌟 diamant bonus si tout est fait avant le cours ; 🔥 série de semaines ;
 * 🎁 le trésor s'ouvre avec une animation et un hadith en récompense.
 */
/** ❓ Le bonus expliqué aux enfants : court et clair (Nadia, 24/11) */
const AIDE_BONUS = '🌟 Fais tous tes devoirs avant la date. Quand ton prof les valide, tu gagnes le bonus : +5 points !';

const GEM: Record<string, [string, string]> = {
  nourania: ['#fb923c', '#ea580c'], sourates: ['#4ade80', '#15803d'], allah_names: ['#fde047', '#ca8a04'],
  alphabet: ['#60a5fa', '#1d4ed8'], invocations: ['#2dd4bf', '#0f766e'], priere: ['#c084fc', '#7e22ce'],
  devoir: ['#fde047', '#ca8a04'], bonus: ['#fef08a', '#f59e0b'],
};

function Diamond({ item, fill, pending = false }: { item: Pick<ProgramItem, 'module' | 'item_id' | 'emoji'>; fill: number; pending?: boolean }) {
  // Orange = envoyé, en attente de la validation du professeur (2026-10-26) ; doré qui brille = validé
  const [light, dark] = pending ? ['#fdba74', '#ea580c'] : (GEM[item.module] ?? ['#a5b4fc', '#4338ca']);
  const lit = fill >= 1;
  const id = `gem-${item.module}-${item.item_id}`;
  // Remplissage par le bas : la partie colorée monte à chaque étape cochée
  const stop = `${Math.round(fill * 100)}%`;
  return (
    <span className={`relative inline-block ${lit && !pending ? 'gem-shine' : ''}`}>
      <svg viewBox="0 0 48 44" className="h-9 w-9 sm:h-11 sm:w-11" aria-hidden="true"
        style={lit ? { filter: `drop-shadow(0 0 8px ${light})` } : undefined}>
        <defs>
          <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={fill > 0 ? dark : '#2b3142'} />
            <stop offset={stop} stopColor={fill > 0 ? light : '#2b3142'} />
            <stop offset={stop} stopColor="#5b6478" />
            <stop offset="1" stopColor="#3b4252" />
          </linearGradient>
        </defs>
        <polygon points="12,2 36,2 46,15 24,42 2,15" fill={`url(#${id})`} stroke={lit ? '#fff' : '#1f2433'} strokeWidth="1.5" />
        <polyline points="2,15 46,15" fill="none" stroke={lit ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.12)'} strokeWidth="1.2" />
        <polyline points="12,2 17,15 24,42 31,15 36,2" fill="none" stroke={lit ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.1)'} strokeWidth="1.2" />
        <polygon points="17,15 24,2 31,15" fill={lit ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.04)'} />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-xs sm:text-sm pb-1.5" style={{ opacity: lit ? 1 : 0.6 }}>{item.emoji}</span>
      {lit && !pending && <span className="gem-sparkle absolute -top-1 -right-1 text-sm" aria-hidden="true">✨</span>}
    </span>
  );
}

/** ⭐ La grande étoile des tout-petits (Nadia, 22/11) : grise à faire, orange en attente, dorée et brillante quand c'est validé */
export function GrandeEtoile({ fill, pending = false, emoji, uid }: { fill: number; pending?: boolean; emoji?: string; uid: string }) {
  const lit = fill >= 1;
  const [light, dark] = pending ? ['#fdba74', '#ea580c'] : ['#fde047', '#f59e0b'];
  const stop = `${Math.round(fill * 100)}%`;
  return (
    <span className={`relative inline-block ${lit && !pending ? 'gem-shine' : ''}`}>
      <svg viewBox="0 0 50 48" className="h-16 w-16" aria-hidden="true" style={lit ? { filter: `drop-shadow(0 0 10px ${light})` } : undefined}>
        <defs>
          <linearGradient id={`et-${uid}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={fill > 0 ? dark : '#94a3b8'} />
            <stop offset={stop} stopColor={fill > 0 ? light : '#94a3b8'} />
            <stop offset={stop} stopColor="#cbd5e1" />
            <stop offset="1" stopColor="#e2e8f0" />
          </linearGradient>
        </defs>
        <path d="M25 2 L31.5 17 L47.5 18.2 L35.2 28.6 L39 44.5 L25 36 L11 44.5 L14.8 28.6 L2.5 18.2 L18.5 17 Z" fill={`url(#et-${uid})`} stroke={lit ? '#fff' : '#94a3b8'} strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
      {emoji && <span className="absolute inset-0 grid place-items-center text-base pt-1" style={{ opacity: lit ? 1 : 0.55 }}>{emoji}</span>}
      {lit && !pending && <span className="gem-sparkle absolute -top-1 -right-1 text-sm" aria-hidden="true">✨</span>}
    </span>
  );
}

/** Nom de la carte sous le diamant : la matière du devoir (ou le nom personnel donné par l'enseignante) */
function nomCarte(item: ProgramItem): string {
  if (item.module !== 'devoir') return item.label;
  if (item.matiere_label) return item.matiere_label;
  if (item.type) return matiereOf(item.type).label;
  return item.detail.split(' · ')[0] || 'Devoir';
}

export function WeeklyPath({ program, etoiles = false }: { program: WeeklyProgram;
  /** Tout-petits : de grandes étoiles à la place des diamants (Nadia, 22/11) */ etoiles?: boolean }) {
  const navigate = useNavigate();
  const { fireConfetti } = useConfetti();
  const [chestOpen, setChestOpen] = useState(false);
  const total = program.items.length;
  const done = program.items.filter((i) => i.done).length;
  const allDone = total > 0 && done === total;
  const bonus = bonusEarned(program);
  const pct = total ? (program.items.reduce((s, i) => s + itemFill(i), 0) / total) * 100 : 0;
  const queryClient = useQueryClient();
  const reward = treasureFor(program.program_id);

  // 🎁 Récompenses déjà obtenues cette semaine (trésor ouvert : +10 points ; bonus : +5 points)
  const rewardsKey = ['weekly-program', program.student_id, 'rewards', program.program_id];
  const { data: rewards = [] } = useQuery({
    queryKey: rewardsKey,
    queryFn: async () => {
      const { data, error } = await supabase.from('program_rewards').select('kind').eq('program_id', program.program_id);
      if (error) throw error;
      return (data || []).map((r) => r.kind);
    },
  });
  const chestOpened = rewards.includes('tresor');
  const claim = async (kind: 'tresor' | 'bonus') => {
    const { data, error } = await supabase.rpc('claim_program_reward', { p_kind: kind });
    if (error || !data) return false;
    queryClient.invalidateQueries({ queryKey: rewardsKey });
    return true;
  };
  // 🌟 Bonus gagné : les 5 points sont donnés tout seuls (la base vérifie)
  useEffect(() => {
    if (!bonus || rewards.includes('bonus')) return;
    void claim('bonus').then((ok) => { if (ok) toast.success('🌟 Diamant bonus : +5 points au classement !'); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bonus, rewards.join(',')]);

  // Confettis une seule fois, quand tous les diamants brillent
  useEffect(() => {
    if (!allDone) return;
    const key = `dinislam_program_confetti_${program.program_id}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
    } catch { /* appareil sans stockage : confettis quand même */ }
    window.setTimeout(fireConfetti, 300);
  }, [allDone, program.program_id, fireConfetti]);

  const openChest = async () => {
    if (!allDone) return;
    if (!chestOpened) {
      const ok = await claim('tresor');
      if (ok) toast.success('🎁 Trésor ouvert : +10 points au classement !');
    }
    setChestOpen(true);
    window.setTimeout(fireConfetti, 250);
  };

  return (
    <div className="rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 p-2 space-y-2 mb-3">
      {/* ✂️ 2026-11-05, demande de Nadia : la carte réduite aux diamants + bonus + trésor (titre, série 🔥 et phrases retirés) */}
      {/* 💎 2026-11-29 (Nadia) : diamants beaucoup plus petits, TOUS sur une seule ligne (colonnes qui se partagent la largeur) */}
      <div className="grid grid-flow-col auto-cols-fr items-start gap-x-1 sm:gap-x-2 max-w-3xl mx-auto">
        {program.items.map((item) => {
          const fill = item.pending && !item.done ? 1 : itemFill(item);
          return (
            <button key={`${item.module}-${item.item_id}`} type="button"
              onClick={() => {
                // Diamant d'un devoir : on descend jusqu'au devoir dans le cahier de texte (même page)
                const el = item.module === 'devoir' ? document.getElementById(`devoir-${item.item_id}`) : null;
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); else navigate(item.path);
              }}
              aria-label={`${nomCarte(item)} : ${item.label}, ${item.done ? 'validé' : 'à faire'}`}
              className="min-w-0 flex flex-col items-center gap-0 rounded-xl p-0.5 transition-transform active:scale-95 hover:bg-white/60 dark:hover:bg-white/5">
              {etoiles ? <GrandeEtoile fill={fill} pending={!!item.pending && !item.done} emoji={item.emoji} uid={`${item.module}-${item.item_id}`} />
                : <Diamond item={item} fill={fill} pending={!!item.pending && !item.done} />}
              {/* ✂️ 2026-11-11, demande de Nadia : juste le nom de la carte, puis ⏳ tant que ce n'est pas fait */}
              <span className="text-[9px] sm:text-[11px] font-extrabold leading-tight text-center">{nomCarte(item)}</span>
              <span className="text-xs leading-none mt-0.5">
                {item.done ? '✅' : item.pending ? <span className="text-[9px] font-extrabold text-orange-600 dark:text-orange-400">🟠</span> : '⏳'}
              </span>
            </button>
          );
        })}

        {/* 🌟 Diamant bonus : tout fait avant le jour du cours */}
        {total > 0 && (
          <div className="min-w-0 flex flex-col items-center gap-0 p-0.5" aria-label={bonus ? 'Diamant bonus gagné' : 'Diamant bonus à gagner'}>
            {etoiles ? <GrandeEtoile fill={bonus ? 1 : 0} emoji="🌟" uid={`bonus-${program.program_id}`} />
              : <Diamond item={{ module: 'bonus', item_id: program.program_id, emoji: '🌟' }} fill={bonus ? 1 : 0} />}
            <span className="flex items-center gap-1">
              <span className="text-[9px] sm:text-[11px] font-extrabold">Bonus</span>
              {/* ❓ À quoi sert le bonus : message court pour les enfants (Nadia, 24/11) */}
              <button type="button" aria-label="À quoi sert le bonus ?"
                onClick={() => toast(AIDE_BONUS, { id: 'aide-bonus', duration: dureeMessage(AIDE_BONUS) })}
                className="grid place-items-center h-4 w-4 rounded-full bg-amber-400 text-white text-[9px] font-black shadow active:scale-90">?</button>
            </span>
            <span className="text-xs leading-none mt-0.5">{bonus ? '✅' : '⏳'}</span>
          </div>
        )}

        {/* 🎁 Le trésor : son rond se remplit à chaque diamant ; il s'ouvre quand tout brille */}
        <button type="button" onClick={() => void openChest()} disabled={!allDone} aria-label={chestOpened ? 'Trésor ouvert, revoir la récompense' : allDone ? 'Ouvrir le trésor' : 'Trésor fermé'}
          className="min-w-0 flex flex-col items-center gap-0 p-0.5 rounded-xl disabled:cursor-default enabled:hover:bg-white/60 dark:enabled:hover:bg-white/5">
          <span className={`relative grid place-items-center h-9 w-10 sm:h-11 sm:w-12 ${allDone && !chestOpened ? 'animate-bounce' : ''}`}>
            <TreasureChest open={chestOpened} locked={!allDone} className="h-9 w-10 sm:h-11 sm:w-12" />
          </span>
          {/* La jauge se remplit à chaque diamant */}
          <span className="h-1 w-9 sm:w-12 rounded-full bg-slate-300/60 dark:bg-slate-700 overflow-hidden">
            <span className="block h-full bg-emerald-500 transition-all duration-500" style={{ width: `${pct}%` }} />
          </span>
          <span className="text-[9px] sm:text-[11px] font-extrabold">Trésor</span>
          <span className="text-[9px] sm:text-[10px] text-muted-foreground text-center leading-tight">{chestOpened ? 'ouvert · +10 pts ✨' : allDone ? 'touche-moi !' : `${done}/${total} ${etoiles ? '⭐' : '💎'}`}</span>
        </button>
      </div>

      {program.teacher_note && (
        <p className="rounded-xl bg-card border-s-4 border-amber-400 px-3 py-2 text-sm [overflow-wrap:anywhere]">💬 <b>Mot de ton prof :</b> {program.teacher_note}</p>
      )}
      {/* 🎁 Le trésor ouvert : un hadith en récompense, le même toute la semaine */}
      <Dialog open={chestOpen} onOpenChange={setChestOpen}>
        <DialogContent className="max-w-sm text-center" level="nested">
          <DialogTitle className="sr-only">Le trésor de la semaine</DialogTitle>
          <div className="treasure-pop space-y-3 py-2">
            <div className="mx-auto w-fit"><TreasureChest open locked={false} className="h-28 w-32" /></div>
            <p className="text-lg font-extrabold">Trésor ouvert, machaAllah !</p>
            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">🏆 +10 points au classement</p>
            {bonus && <p className="text-sm font-bold text-amber-600 dark:text-amber-400">🌟 Et tu as gagné le diamant bonus !</p>}
            <div className="rounded-2xl bg-gradient-to-br from-amber-100 to-yellow-50 dark:from-amber-950/50 dark:to-yellow-950/30 border border-amber-300 dark:border-amber-800 px-4 py-3">
              <p className="text-2xl mb-1">{reward.emoji}</p>
              <p className="text-sm font-semibold leading-relaxed">« {reward.text} »</p>
              <p className="text-[11px] text-muted-foreground mt-1">{reward.source} <PastilleSource source={reward.source} compact /></p>
            </div>
            <p className="text-xs text-muted-foreground">Ton trésor de la semaine prochaine t'attend {etoiles ? '⭐' : '💎'}</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
