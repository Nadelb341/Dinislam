import { useNavigate } from 'react-router';
import { useGroupesCahier, useTachesCahier, lignesAPreparer, lignesMemo } from '@/hooks/useCahierTaches';
import { asAttachments } from '@/lib/todoAttachments';
import type { AdminTask } from '@/lib/adminTasks';

/**
 * 📌 Post-it « Mémo » de l'accueil, enseignante seulement (Nadia, 11/12/2026) : juste sous le message de bienvenue, il reprend
 * ce qu'elle a mis dans « Mémo » de TOUS les groupes (nom du groupe d'abord, puis le contenu), et sous un titre
 * « Devoirs à préparer » ce qui est dans cet onglet. Il n'apparaît que s'il y a quelque chose. Toucher un groupe = son mémo.
 */
const GENERAL = { id: null as string | null, name: 'Général', color: 'bg-slate-400' };

function Ligne({ t }: { t: AdminTask }) {
  const pj = asAttachments(t.attachments);
  return (
    <li className="[overflow-wrap:anywhere]">
      <span>• {t.title}</span>
      {pj.length > 0 && (
        <span className="ms-1 text-[11px] text-amber-900/80">
          {pj.map((a) => `${a.type.startsWith('image/') ? '🖼️' : a.type.startsWith('video/') ? '🎬' : a.type.startsWith('audio/') ? '🎧' : '📎'} ${a.name}`).join(' · ')}
        </span>
      )}
    </li>
  );
}

export function PostItMemo() {
  const navigate = useNavigate();
  const { data: groupes = [] } = useGroupesCahier();
  const { data: taches = [] } = useTachesCahier();
  const ids = new Set(groupes.map((g) => g.id));
  const blocs = [...groupes, GENERAL].map((g) => {
    const siennes = taches.filter((t) => (g.id === null ? !t.group_id || !ids.has(t.group_id) : t.group_id === g.id));
    return { g, memo: lignesMemo(siennes), preparer: lignesAPreparer(siennes) };
  }).filter((b) => b.memo.length || b.preparer.length);
  if (!blocs.length) return null;

  return (
    <section aria-label="Post-it du mémo des groupes"
      className="rounded-md border border-amber-300/70 bg-[#fff7b0] px-3 pb-3 pt-2 text-[#3d3209] shadow-[0_6px_14px_rgba(120,90,0,.22)] dark:bg-[#5a4d12] dark:text-amber-50 dark:border-amber-700">
      <p className="text-center text-base font-extrabold">📌 Mémo des groupes</p>
      <div className="mt-1.5 space-y-2">
        {blocs.map(({ g, memo, preparer }) => (
          <button key={g.id ?? 'general'} type="button"
            onClick={() => navigate(`/?open=todo&groupe=${g.id ?? 'general'}&aller=memo`)}
            aria-label={`Ouvrir le mémo de ${g.name}`}
            className="block w-full rounded-lg border border-amber-400/40 bg-white/45 px-2.5 py-1.5 text-start text-sm transition active:scale-[0.99] dark:bg-black/15">
            <span className="flex items-center gap-1.5 font-extrabold [overflow-wrap:anywhere]">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${g.color}`} aria-hidden />{g.name}
            </span>
            {memo.length > 0 && <ul className="mt-0.5 space-y-0.5">{memo.map((t) => <Ligne key={t.id} t={t} />)}</ul>}
            {preparer.length > 0 && (
              <>
                <span className="mt-1 block text-xs font-extrabold uppercase tracking-wide text-emerald-800 dark:text-emerald-200">📚 Devoirs à préparer</span>
                <ul className="space-y-0.5">{preparer.map((t) => <Ligne key={t.id} t={t} />)}</ul>
              </>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
