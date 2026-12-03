import { useAnniversairesDuJour } from '@/components/anniversaire/AnniversairesDuJour';
import { useEffect, useState } from 'react';
import { useRealtimeRefresh } from '@/hooks/useRealtimeRefresh';
import { groupColorProps } from '@/lib/studentGroups';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { CARTES_DU_BAREME, useCartesVisibles } from '@/hooks/useCartesVisibles';
import AppLayout from '@/components/layout/AppLayout';
import { Crown, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { ProchaineEtapeDialog } from '@/components/classement/ProchaineEtapeDialog';
import { toast } from 'sonner';

interface BaremeItem {
  id: string;
  module_key: string | null;
  module_label: string | null;
  points_per_validation: number | null;
  action_key: string;
  label: string;
  points: number;
  is_active?: boolean | null;
}

interface ClassementEntry {
  user_id: string;
  full_name: string | null;
  total: number;
}

interface GroupMemberEntry {
  user_id: string;
  full_name: string | null;
  total: number;
  group_id: string;
  group_name: string;
  group_color: string | null;
}

const getMedaille = (rank: number) => {
  if (rank === 1) return { bg: 'hsl(48 96% 89%)', border: 'hsl(38 92% 50%)', emoji: '🥇', textColor: 'hsl(26 90% 37%)' };
  if (rank === 2) return { bg: 'hsl(210 40% 96%)', border: 'hsl(215 16% 57%)', emoji: '🥈', textColor: 'hsl(215 25% 35%)' };
  if (rank === 3) return { bg: 'hsl(293 100% 98%)', border: 'hsl(270 70% 72%)', emoji: '🥉', textColor: 'hsl(273 72% 47%)' };
  return { bg: 'hsl(138 76% 97%)', border: 'hsl(142 69% 73%)', emoji: null, textColor: 'hsl(143 64% 24%)' };
};

function getDenseRanks<T extends { total: number }>(sortedArr: T[]): number[] {
  const ranks: number[] = [];
  let rank = 1;
  for (let i = 0; i < sortedArr.length; i++) {
    if (i > 0 && sortedArr[i].total < sortedArr[i - 1].total) rank++;
    ranks.push(rank);
  }
  return ranks;
}

const Classement = () => {
  const { user, isAdmin } = useAuth();
  const cartesVisibles = useCartesVisibles();
  // 🎉 Confettis à côté du prénom de qui a un an de plus aujourd'hui (2026-11-15) ; un élève ne le voit que pour lui (les autres noms sont cachés)
  const { data: annivJour = [] } = useAnniversairesDuJour();
  const annivIds = new Set(annivJour.map((a) => a.user_id));
  const [editBareme, setEditBareme] = useState(false);
  // 🔗 2026-11-26 (Nadia : liens entre cartes, L18) : l'élève touche SA ligne → sa prochaine étape ;
  // l'enseignante touche un élève → sa fiche (bouclier › Élèves)
  const navigate = useNavigate();
  const [etapesOuvertes, setEtapesOuvertes] = useState(false);
  const toucherLigne = (id: string) => {
    if (isAdmin) navigate(`/admin?section=students&eleve=${id}`);
    else if (id === user?.id) setEtapesOuvertes(true);
  };
  const ligneTouchable = (id: string) => isAdmin || id === user?.id;
  const propsLigne = (id: string, nom: string) => ligneTouchable(id) ? {
    role: 'button' as const, tabIndex: 0, onClick: () => toucherLigne(id),
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toucherLigne(id); } },
    'aria-label': isAdmin ? `Ouvrir la fiche de ${nom}` : 'Ta prochaine étape pour gagner des points',
  } : {};
  const [bareme, setBareme] = useState<BaremeItem[]>([]);
  const [classement, setClassement] = useState<ClassementEntry[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberEntry[]>([]);
  const [myGroupId, setMyGroupId] = useState<string | null>(null);
  // 👨‍👩‍👧 03/12 (Nadia) : un parent relié ET confirmé voit le prénom de SES enfants (rang + points), jamais celui des autres.
  // Les noms viennent UNIQUEMENT de la fonction serveur `parent_children` (liens `parent_links.confirme` du compte connecté) :
  // le nom d'un autre élève ne quitte jamais la base.
  const [mesEnfants, setMesEnfants] = useState<Map<string, string>>(new Map());
  const [vue, setVue] = useState<'global' | 'groupes'>('global');
  const [loading, setLoading] = useState(true);

  const chargerBareme = async () => {
    const { data } = await supabase.from('point_settings').select('*').order('action_key');
    setBareme((data as BaremeItem[]) || []);
  };

  const chargerClassement = async () => {
    setLoading(true);

    // 1. Points existants (élèves ayant au moins 1 point)
    const { data: rankingData } = await supabase
      .from('student_ranking')
      .select('user_id, total_points')
      .limit(500);
    const rankingMap = new Map<string, number>(
      (rankingData || []).map((r) => [r.user_id, r.total_points ?? 0])
    );

    // 👨‍👩‍👧 Enfants reliés et confirmés (rien pour l'enseignante, qui voit déjà tous les noms)
    let enfants = new Map<string, string>();
    if (!isAdmin && user?.id) {
      const { data: liens } = await supabase.rpc('parent_children');
      enfants = new Map((liens || []).filter((l) => l.child_id !== user.id).map((l) => [l.child_id, (l.full_name || '').trim() || 'Mon enfant']));
    }
    setMesEnfants(enfants);

    // 2. Source de vérité : TOUS les élèves approuvés
    let profilesList: { user_id: string; full_name: string | null }[] = [];
    if (isAdmin) {
      // Admin : exclure les comptes admin du classement
      const { data: adminRoles } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'admin');
      const adminIds = new Set<string>((adminRoles || []).map((r) => r.user_id));

      const { data } = await supabase
        .from('profiles')
        .select('user_id, full_name, hors_classement')
        .eq('is_approved', true)
        .limit(500);
      // 🧪 Comptes « hors classement » (ex. Test 3, support de Nadia sur Zoom) : jamais dans le classement
      profilesList = (data || []).filter(p => !adminIds.has(p.user_id) && !p.hors_classement);
    } else if (user?.id) {
      // Élève : uniquement son propre profil (privacy) + les user_ids du ranking (noms masqués)
      const { data } = await supabase
        .from('profiles')
        .select('user_id, full_name')
        .eq('user_id', user.id);
      profilesList = data || [];
      for (const r of (rankingData || [])) {
        if (!profilesList.find(p => p.user_id === r.user_id)) {
          profilesList.push({ user_id: r.user_id, full_name: enfants.get(r.user_id) ?? null });
        }
      }
      // Un enfant encore à 0 point (pas encore dans student_ranking) apparaît quand même, à 0
      for (const [id, nom] of enfants) {
        if (!profilesList.find(p => p.user_id === id)) profilesList.push({ user_id: id, full_name: nom });
      }
    }
    const nomVisible = (id: string, nom: string | null | undefined) =>
      isAdmin ? (nom || null) : id === user?.id ? (nom || null) : (enfants.get(id) ?? null);

    // 3. Construire le classement complet — 0 pts pour ceux absents de student_ranking
    const enrichis: ClassementEntry[] = profilesList
      .map(p => ({
        user_id: p.user_id,
        full_name: nomVisible(p.user_id, p.full_name),
        total: rankingMap.get(p.user_id) ?? 0,
      }))
      .sort((a, b) => b.total - a.total);

    setClassement(enrichis);

    // 4. Groupes
    const { data: groupes } = await supabase.from('student_groups').select('id, name, color').order('position', { ascending: true, nullsFirst: false }).order('name');
    const { data: membres } = await supabase.from('student_group_members').select('group_id, user_id');

    if (groupes && membres) {
      const myMembership = membres.find(m => m.user_id === user?.id);
      setMyGroupId(myMembership?.group_id || null);

      const memberEntries: GroupMemberEntry[] = [];
      for (const groupe of groupes) {
        const membreIds = membres.filter(m => m.group_id === groupe.id).map(m => m.user_id);
        for (const uid of membreIds) {
          const profile = profilesList.find(p => p.user_id === uid);
          memberEntries.push({
            user_id: uid,
            full_name: nomVisible(uid, profile?.full_name),
            total: rankingMap.get(uid) ?? 0,
            group_id: groupe.id,
            group_name: groupe.name,
            group_color: groupe.color,
          });
        }
      }
      setGroupMembers(memberEntries);
    }

    setLoading(false);
  };

  useEffect(() => {
    chargerBareme();
    chargerClassement();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel('rankings-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'student_ranking' }, () => {
        chargerClassement();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 🔄 En direct : barème modifié, groupes ou membres changés
  useRealtimeRefresh(['point_settings'], () => { void chargerBareme(); });
  useRealtimeRefresh(['student_groups', 'student_group_members'], () => { void chargerClassement(); });

  // ✏️ Titre d'une ligne du barème modifiable par l'enseignante (Nadia, 2026-11-17) ; vide = on garde l'ancien
  const updateBaremeTitre = async (id: string, titre: string) => {
    const t = titre.trim();
    const avant = bareme.find((b) => b.id === id)?.label;
    if (!t || t === avant) return;
    const { error } = await supabase.from('point_settings').update({ label: t }).eq('id', id);
    if (error) { toast.error('📡 Titre non enregistré : il faut Internet'); return; }
    toast.success('Titre enregistré ✅');
    chargerBareme();
  };

  const updateBaremePoints = async (id: string, newPoints: number) => {
    await supabase
      .from('point_settings')
      .update({ points: Math.max(0, newPoints), points_per_validation: Math.max(0, newPoints) })
      .eq('id', id);
    chargerBareme();
  };

  // 👨‍👩‍👧 Parent : il voit aussi le groupe de chacun de ses enfants (les autres élèves restent « Élève »)
  const groupesVisiblesEleve = [...new Set([
    ...(myGroupId ? [myGroupId] : []),
    ...groupMembers.filter(m => mesEnfants.has(m.user_id)).map(m => m.group_id),
  ])].map(gid => {
    const members = groupMembers.filter(m => m.group_id === gid).sort((a, b) => b.total - a.total);
    return { group_id: gid, group_name: members[0]?.group_name || '', group_color: members[0]?.group_color || null, members };
  }).filter(g => g.members.length > 0);
  // Rang de chaque enfant au classement général (même calcul que pour soi)
  const enfantsDansClassement = classement
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => mesEnfants.has(e.user_id));

  // For admin: all groups with their sorted members
  const groupIds = [...new Set(groupMembers.map(m => m.group_id))];
  const groupesAvecMembres = groupIds.map(gid => {
    const members = groupMembers.filter(m => m.group_id === gid).sort((a, b) => b.total - a.total);
    return {
      group_id: gid,
      group_name: members[0]?.group_name || '',
      group_color: members[0]?.group_color || null,
      members,
    };
  });

  // Barème affiché : l'élève ne voit que les lignes des cartes que le professeur lui a ouvertes (2026-11-04) ;
  // l'enseignante voit toutes les lignes actives
  const lignesBareme = bareme.filter(b => b.is_active !== false && (isAdmin || !cartesVisibles || !(CARTES_DU_BAREME[b.action_key]?.length) || CARTES_DU_BAREME[b.action_key].some(c => cartesVisibles.has(c))));

  const myGlobalIndex = classement.findIndex(e => e.user_id === user?.id);
  const globalRanks = getDenseRanks(classement);
  const myGlobalDenseRank = myGlobalIndex >= 0 ? globalRanks[myGlobalIndex] : -1;

  return (
    <AppLayout>
      <div className="px-4 py-6 pb-24 max-w-lg mx-auto space-y-5">
        {/* Header — 03/12 (Nadia) : posé sur une carte pour rester lisible sur tous les fonds (jour, nuit, saisons) */}
        <div className="text-center space-y-1 rounded-2xl bg-card border border-border px-4 py-3 shadow-sm">
          <div className="flex items-center justify-center gap-2">
            <Crown className="h-7 w-7 text-secondary" />
            <h1 className="text-2xl font-bold text-foreground">Classement</h1>
            <Crown className="h-7 w-7 text-secondary" />
          </div>
          <p className="text-sm text-muted-foreground">Qui sera au sommet cette semaine ?</p>
        </div>

        {/* Ma position (student global) */}
        {!isAdmin && myGlobalIndex >= 0 && (
          <div className="rounded-2xl p-4 text-center space-y-1"
            style={{ backgroundColor: 'hsl(48 96% 89%)', border: '2px solid hsl(38 92% 50%)' }}>
            <p className="text-2xl">⭐</p>
            <p className="font-bold text-foreground text-lg">
              {myGlobalDenseRank === 1 ? '1er' : `${myGlobalDenseRank}ème`} au classement général
            </p>
            <p className="text-sm text-muted-foreground">{classement[myGlobalIndex].total} points</p>
            {/* 🔗 2026-11-26 (L18) */}
            <button type="button" onClick={() => setEtapesOuvertes(true)}
              className="mt-1 rounded-full bg-amber-500 text-white px-4 py-1.5 text-sm font-extrabold active:scale-95 transition-transform">
              ⭐ Ma prochaine étape pour gagner des points
            </button>
          </div>
        )}
        {/* 👨‍👩‍👧 03/12 (Nadia) : parent relié — le rang et les points de SES enfants */}
        {!isAdmin && enfantsDansClassement.length > 0 && (
          <div className="rounded-2xl p-4 space-y-2 bg-card border-2"
            style={{ borderColor: 'hsl(199 89% 48%)' }}>
            <p className="font-bold text-foreground text-center">👨‍👩‍👧 Mes enfants</p>
            {enfantsDansClassement.map(({ e, i }) => {
              const rang = globalRanks[i];
              return (
                <div key={e.user_id} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2"
                  style={{ backgroundColor: 'hsl(199 95% 94%)' }}>
                  <span className="min-w-0 font-semibold text-sm [overflow-wrap:anywhere]" style={{ color: 'hsl(201 80% 24%)' }}>
                    {e.full_name}
                  </span>
                  <span className="shrink-0 text-sm font-bold text-right" style={{ color: 'hsl(201 80% 24%)' }}>
                    {rang === 1 ? '1er' : `${rang}ème`} · {e.total} pts
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {etapesOuvertes && user && <ProchaineEtapeDialog userId={user.id} onClose={() => setEtapesOuvertes(false)} />}

        {/* Toggle — Global visible pour tous (les noms sont anonymisés côté élève) */}
        <div className="flex gap-2 justify-center">
          <button
            onClick={() => setVue('global')}
            className="px-4 py-2 rounded-xl font-semibold text-sm transition-all"
            style={{
              backgroundColor: vue === 'global' ? 'hsl(var(--primary))' : 'hsl(var(--muted))',
              color: vue === 'global' ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))',
            }}>
            🌍 Global
          </button>
          <button
            onClick={() => setVue('groupes')}
            className="px-4 py-2 rounded-xl font-semibold text-sm transition-all"
            style={{
              backgroundColor: vue === 'groupes' ? 'hsl(var(--primary))' : 'hsl(var(--muted))',
              color: vue === 'groupes' ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))',
            }}>
            👨‍👩‍👧 Par groupes
          </button>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : vue === 'global' ? (
          /* CLASSEMENT GLOBAL — admin seulement */
          classement.length === 0 ? (
            <div className="text-center py-8 rounded-2xl bg-card border border-border">
              <p className="text-4xl mb-2">⭐</p>
              <p className="text-muted-foreground font-semibold">Aucun classement pour le moment</p>
              <p className="text-muted-foreground text-sm">Les points seront attribués à chaque validation !</p>
            </div>
          ) : (
            <div className="space-y-2">
              {classement.map((eleve, index) => {
                const rank = globalRanks[index];
                const m = getMedaille(rank);
                const isMe = eleve.user_id === user?.id;
                const estMonEnfant = !isAdmin && mesEnfants.has(eleve.user_id);
                return (
                  <div
                    key={eleve.user_id}
                    {...propsLigne(eleve.user_id, eleve.full_name || 'Élève')}
                    className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${ligneTouchable(eleve.user_id) ? 'cursor-pointer active:scale-[0.99]' : ''}`}
                    style={{
                      backgroundColor: m.bg,
                      borderColor: isMe ? 'hsl(38 92% 50%)' : estMonEnfant ? 'hsl(199 89% 48%)' : m.border,
                    }}>
                    <span className="text-xl w-8 text-center font-bold">
                      {m.emoji || `${rank}.`}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm [overflow-wrap:anywhere]" style={{ color: m.textColor }}>
                        {eleve.full_name || 'Élève'}
                        {(isAdmin || isMe) && annivIds.has(eleve.user_id) && <span aria-label=" (un an de plus aujourd'hui)"> 🎊</span>}
                        {isMe && <span className="ml-1 text-xs opacity-70">(Moi)</span>}
                        {estMonEnfant && <span className="ml-1 text-xs opacity-70">(mon enfant)</span>}
                      </p>
                    </div>
                    <span className="shrink-0 font-bold text-lg" style={{ color: m.textColor }}>
                      {eleve.total} pts
                    </span>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          /* CLASSEMENT PAR GROUPES */
          isAdmin ? (
            /* Admin : tous les groupes avec noms réels */
            groupesAvecMembres.length === 0 ? (
              <p className="text-center text-muted-foreground py-8 rounded-2xl bg-card border border-border">Aucun groupe créé</p>
            ) : (
              <div className="space-y-4">
                {groupesAvecMembres.map(groupe => (
                  <div key={groupe.group_id} className="rounded-2xl border border-border overflow-hidden">
                    <div className={`px-4 py-2 font-bold text-sm text-white ${groupe.group_color ? groupColorProps(groupe.group_color).className : 'bg-primary'}`}
                      style={groupe.group_color ? groupColorProps(groupe.group_color).style : undefined}>
                      👥 {groupe.group_name} — {groupe.members.length} membre{groupe.members.length > 1 ? 's' : ''}
                    </div>
                    <div className="divide-y divide-border">
                      {(() => { const groupRanks = getDenseRanks(groupe.members); return groupe.members.map((m, index) => {
                        const rank = groupRanks[index];
                        const med = getMedaille(rank);
                        return (
                          <div key={m.user_id} {...propsLigne(m.user_id, m.full_name || 'Élève')} className="flex items-center gap-3 px-4 py-2 cursor-pointer"
                            style={{ backgroundColor: med.bg }}>
                            <span className="text-lg w-6 text-center font-bold">
                              {med.emoji || `${rank}.`}
                            </span>
                            <span className="flex-1 text-sm font-medium" style={{ color: med.textColor }}>
                              {m.full_name || 'Élève'}
                            </span>
                            <span className="font-bold text-sm" style={{ color: med.textColor }}>
                              {m.total} pts
                            </span>
                          </div>
                        );
                      }); })()}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            /* Élève : seulement son groupe, anonymisé — parent : aussi le groupe de ses enfants (03/12) */
            groupesVisiblesEleve.length === 0 ? (
              myGroupId === null ? (
                <div className="text-center py-8 rounded-2xl bg-card border border-border">
                  <p className="text-4xl mb-2">👥</p>
                  <p className="text-muted-foreground font-semibold">Tu n'es pas encore dans un groupe</p>
                  <p className="text-muted-foreground text-sm">Demande à ton enseignant de t'assigner à un groupe.</p>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8 rounded-2xl bg-card border border-border">Aucun membre dans ton groupe</p>
              )
            ) : (
              <div className="space-y-4">
                {groupesVisiblesEleve.map(groupe => (
                  <div key={groupe.group_id} className="rounded-2xl border border-border overflow-hidden">
                    <div className={`px-4 py-2 font-bold text-sm text-white ${groupe.group_color ? groupColorProps(groupe.group_color).className : 'bg-primary'}`}
                      style={groupe.group_color ? groupColorProps(groupe.group_color).style : undefined}>
                      👥 {groupe.group_name} — {groupe.members.length} membre{groupe.members.length > 1 ? 's' : ''}
                    </div>
                    <div className="divide-y divide-border">
                      {(() => { const groupRanks = getDenseRanks(groupe.members); return groupe.members.map((membre, index) => {
                        const rank = groupRanks[index];
                        const med = getMedaille(rank);
                        const isMe = membre.user_id === user?.id;
                        const nomEnfant = mesEnfants.get(membre.user_id);
                        const couleur = isMe ? 'hsl(26 90% 37%)' : nomEnfant ? 'hsl(201 80% 24%)' : med.textColor;
                        return (
                          <div key={membre.user_id} {...propsLigne(membre.user_id, 'Moi')} className={`flex items-center gap-3 px-4 py-2 ${isMe ? 'cursor-pointer' : ''}`}
                            style={{ backgroundColor: isMe ? 'hsl(48 96% 89%)' : nomEnfant ? 'hsl(199 95% 94%)' : med.bg }}>
                            <span className="text-lg w-6 text-center font-bold">
                              {med.emoji || `${rank}.`}
                            </span>
                            <span className="flex-1 min-w-0 text-sm font-medium [overflow-wrap:anywhere]" style={{ color: couleur }}>
                              {isMe ? 'Moi' : nomEnfant ? <>{nomEnfant} <span className="text-xs opacity-70">(mon enfant)</span></> : 'Élève'}
                            </span>
                            <span className="shrink-0 font-bold text-sm" style={{ color: couleur }}>
                              {membre.total} pts
                            </span>
                          </div>
                        );
                      }); })()}
                    </div>
                  </div>
                ))}
              </div>
            )
          )
        )}

        {/* Barème footer */}
        {/* 03/12 (Nadia) : les lignes du barème sont DANS la carte blanche (avant : posées sur le fond d'écran, illisibles) */}
        <div className="border border-border rounded-2xl p-4 bg-card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-foreground">Barème des points :</p>
            {isAdmin && (
              <button
                onClick={() => setEditBareme(true)}
                className="shrink-0 flex items-center gap-2 text-muted-foreground font-semibold text-sm">
                ⚙️ Modifier
              </button>
            )}
          </div>
          {lignesBareme.length > 0 && (
            <ul className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-foreground">
              {lignesBareme.map(b => (
                <li key={b.id} className="min-w-0 [overflow-wrap:anywhere]">
                  {b.label} : <span className="font-bold text-amber-700 dark:text-amber-300">{b.points} pts</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Barème edit dialog (admin) */}
        {editBareme && (
          <div
            className="fixed inset-0 bg-black/50 z-[500] flex items-end justify-center"
            onClick={() => setEditBareme(false)}>
            <div
              className="bg-background rounded-t-3xl w-full max-w-lg p-5 pb-8 max-h-[80vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-lg text-foreground">⚙️ Barème des points</h3>
                  <p className="text-xs text-muted-foreground">Touche un titre pour le modifier (Entrée pour valider) ; − et + pour les points. Les points de tous les élèves se recalculent tout seuls.</p>
                </div>
                <button
                  onClick={() => setEditBareme(false)}
                  className="w-8 h-8 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center font-bold">
                  ✕
                </button>
              </div>
              {bareme.map(b => (
                <div key={b.id} className="flex items-center justify-between py-3 border-b border-border">
                  <input key={b.label} defaultValue={b.label} aria-label="Titre de la ligne du barème"
                    onBlur={(e) => void updateBaremeTitre(b.id, e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
                    className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-foreground [overflow-wrap:anywhere] hover:border-border focus:border-primary focus:bg-card focus:outline-none" />
                  <div className="flex items-center gap-2 ml-3">
                    <button
                      onClick={() => updateBaremePoints(b.id, b.points - 1)}
                      className="w-8 h-8 rounded-full bg-muted font-bold text-muted-foreground flex items-center justify-center text-lg">
                      −
                    </button>
                    <span className="w-10 text-center font-bold text-secondary text-lg">{b.points}</span>
                    <button
                      onClick={() => updateBaremePoints(b.id, b.points + 1)}
                      className="w-8 h-8 rounded-full font-bold text-white flex items-center justify-center text-lg"
                      style={{ backgroundColor: 'hsl(38 92% 50%)' }}>
                      +
                    </button>
                  </div>
                </div>
              ))}
              <button
                onClick={() => { setEditBareme(false); chargerClassement(); toast.success('Barème sauvegardé ✅'); }}
                className="w-full py-3 rounded-xl text-white font-bold mt-4"
                style={{ backgroundColor: 'hsl(142 71% 45%)' }}>
                ✅ Sauvegarder et fermer
              </button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default Classement;
