import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router';
import { useRealtimeRefresh } from '@/hooks/useRealtimeRefresh';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { SilentBoundary } from '@/components/shared/SilentBoundary';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Bell, Moon, Clock, User, Send, Trash2, RotateCcw } from 'lucide-react';
import PushDiagnostic from '@/components/settings/PushDiagnostic';
import NotificationFamilies from '@/components/settings/NotificationFamilies';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from '@/lib/notifications';
import { useWebPush } from '@/hooks/useWebPush';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  TrashItem,
  fetchTrash,
  restoreTrashItem,
  permanentlyDeleteTrashItem,
  emptyTrash,
  STUDENT_TRASH_DAYS,
} from '@/lib/trash';
import { useParentLock } from '@/hooks/useParentLock';
import ParentGateDialog from '@/components/settings/ParentGateDialog';
import { errorMessage } from '@/lib/utils';
import { choisirSonFeu, jouerSonFeu, lireSonFeu, SONS_FEU, type ChoixSonFeu } from '@/lib/sonFeu';
import { blocageDisponible, choisirEcranTourne, ecranTourneActive } from '@/lib/ecranTourne';
import { choisirModeFond, lireModeFond, type ModeFond } from '@/lib/fondsEcran';
import { couperDecor, decorCoupe, saisonDuJour, useReglagesSaisons, NOM_SAISON, SAISONS_PRETES } from '@/lib/saisons';

function CarteDecorSaison() {
  const { data: r } = useReglagesSaisons();
  const [coupe, setCoupe] = useState(decorCoupe());
  const saison = r && !r.auto ? r.saisonChoisie : saisonDuJour();
  if (!r || r.neutre || !r.elevesPeuventCouper || !SAISONS_PRETES.includes(saison)) return null;
  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-3 p-4">
        <Label htmlFor="deco-saison" className="min-w-0 cursor-pointer">
          <span className="block font-bold">{NOM_SAISON[saison]} : décorations de saison</span>
          <span className="block text-xs text-muted-foreground">Arbre, feuilles qui tombent et cheminée de l'accueil</span>
        </Label>
        <Switch id="deco-saison" checked={!coupe} onCheckedChange={(v) => { couperDecor(!v); setCoupe(!v); }} />
      </CardContent>
    </Card>
  );
}

/** 🖼️ Fond d'écran (Nadia, 2026-11-22) : chacun choisit sur son appareil (animé, fixe ou sans fond, pour la batterie) */
function CarteFondEcran() {
  const [mode, setMode] = useState<ModeFond>(lireModeFond());
  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <p className="font-bold">🖼️ Fond d'écran</p>
        <p className="text-xs text-muted-foreground">Le jour, un fond clair ; au Maghrib, il passe doucement à la nuit. « Fixe » ou « Sans fond » économisent la batterie.</p>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Fond d'écran">
          {([['anime', '✨ Animé'], ['fixe', '🖼️ Fixe'], ['aucun', '⬜ Sans fond']] as const).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={mode === v} onClick={() => { choisirModeFond(v); setMode(v); }}
              className={`rounded-xl border-2 px-2 py-2 text-xs font-bold ${mode === v ? 'border-primary bg-primary/10' : 'border-border bg-card'}`}>{l}</button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/** 📱↔️ Téléphone tourné (Nadia, 2026-11-21, toutes les applis) : chacun choisit sur son appareil */
function CarteEcranTourne() {
  const [actif, setActif] = useState(ecranTourneActive());
  return (
    <Card>
      <CardContent className="p-4 space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="ecran-tourne" className="min-w-0 cursor-pointer">
            <span className="block font-bold">📱↔️ Téléphone tourné (en largeur)</span>
            <span className="block text-xs text-muted-foreground">L'appli suit le téléphone ou la tablette quand on le tourne. Coupé : elle reste en hauteur.</span>
          </Label>
          <Switch id="ecran-tourne" checked={actif} onCheckedChange={(v) => { choisirEcranTourne(v); setActif(v); }} />
        </div>
        {!actif && !blocageDisponible() && (
          <p className="text-[11px] text-muted-foreground">Sur iPhone et iPad, pour rester en hauteur, active aussi le cadenas de rotation 🔒 dans le Centre de contrôle (Apple ne laisse pas l'appli le faire).</p>
        )}
      </CardContent>
    </Card>
  );
}

/** 🔥 Son du feu de la cheminée (Nadia, 2026-11-12 ; un seul son depuis le 2026-11-17) : avec ou sans son. Choix gardé sur cet appareil. */
function CarteSonFeu() {
  const { data: r } = useReglagesSaisons();
  const [choix, setChoix] = useState<ChoixSonFeu>(lireSonFeu());
  const saison = r && !r.auto ? r.saisonChoisie : saisonDuJour();
  const cheminee = !!r && ((saison === 'automne' && r.automne.cheminee) || (saison === 'hiver' && r.hiver.cheminee));
  if (!r || r.neutre || !cheminee || !SAISONS_PRETES.includes(saison) || (r.elevesPeuventCouper && decorCoupe())) return null;
  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <p className="font-bold">🔥 Son du feu de la cheminée</p>
        <p className="text-xs text-muted-foreground">Touche le feu, en bas à droite de l'accueil, pour l'écouter ; touche-le encore pour l'arrêter. Marche aussi sans Internet.</p>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Son du feu">
          {SONS_FEU.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={choix === s.id}
              onClick={() => { choisirSonFeu(s.id); setChoix(s.id); void jouerSonFeu(s.id); }}
              className={`rounded-xl border-2 px-2 py-2 text-xs font-bold leading-tight ${choix === s.id ? 'border-orange-400 bg-orange-50 dark:bg-orange-950/30' : 'border-border bg-card'}`}>
              {s.label}{s.detail && <span className="block font-normal text-[11px] text-muted-foreground">{s.detail}</span>}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

const TRASH_TYPE_LABELS: Record<string, string> = {
  learning_module: 'Module',
  module_content: 'Contenu de module',
  prayer_card_content: 'Contenu prière',
  sourate_content: 'Contenu sourate',
  memo_perso: 'Mémo perso',
  alphabet_content: 'Contenu alphabet',
  hadith_du_jour: 'Hadith du jour',
  besoin_allah: 'Besoin d\'Allah (émotion)',
  besoin_allah_nom: 'Besoin d\'Allah (nom)',
  allah_name_partie: 'Partie d\'une fiche des 99 noms',
  alphabet_particularite: 'Particularité (Alphabet)',
  alphabet_particularite_bloc: 'Contenu d\'une particularité',
  alphabet_petits_video: 'Vidéo des tout-petits',
  carte_image: 'Image d\'une carte',
  zone_contenu: 'Zone de contenu (texte, image, vidéo…)',
  prayer_card: 'Carte de la Prière',
  coran_vocabulaire: 'Vocabulaire du Coran',
  coran_vocabulaire_pdf: 'PDF du Vocabulaire du Coran',
  alphabet_mot: 'Mot exemple (Alphabet)',
  alphabet_quiz_question: 'Question d\'évaluation (Alphabet)',
  alphabet_commentaire: 'Commentaire / question (Alphabet)',
  petits_fiche: 'Fiche des tout-petits',
  petits_quiz: 'Question du quiz d\'une histoire',
  histoire_video: 'Vidéo d\'une histoire',
  quiz_video: 'Quiz d\'une vidéo',
  dhikr_item: 'Dhikr (bibliothèque)',
  invocation_onglet: 'Onglet des invocations',
  dhikr_geste: 'Geste d\'une série de dhikr',
  dhikr_question: 'Question du quiz du dhikr',
  allah_name: 'Nom d\'Allah',
  allah_name_media: 'Média (Noms d\'Allah)',
  invocation: 'Invocation',
  invocation_content: 'Contenu invocation',
  devoir: 'Devoir',
  nourania_lesson_content: 'Contenu leçon Nourania',
  ramadan_day_video: 'Vidéo Ramadan',
  ramadan_quiz: 'Quiz Ramadan',
  ramadan_day_activity: 'Activité Ramadan',
  module_card: 'Carte de module',
  flashcard: 'Flashcard',
  admin_conversation: 'Conversation assistant',
  student_group: 'Groupe d\'élèves',
  scheduled_notification: 'Notification programmée',
  sourate_verset_audio: 'Audio de verset',
  attendance_day: 'Séance de présence',
  registration: 'Inscription refusée',
  draft: 'Brouillon',
  sourate_recitation: 'Récitation',
  alphabet_letter_audio: 'Audio d\'une lettre',
  admin_task: 'Ligne du Cahier de texte',
  admin_task_template: 'Modèle de ligne (Cahier de texte)',
  alphabet_line_model: 'Modèle audio (Alphabet)',
  school_holiday: 'Vacances scolaires',
  sourate_admin_unlock: 'Sourate débloquée à la main',
  coran_progress: 'Programme de lecture du Coran',
  admin_task_attachment: 'Fichier d\'une ligne du Cahier de texte',
  devoir_piece_jointe: 'Fichier ou consigne audio d\'un nouveau devoir',
  devoir_libre_piece: 'Fichier ou consigne audio d\'un devoir libre',
  devoir_ligne: 'Ligne de devoir d\'un groupe',
  cahier_carte: 'Carte d\'un groupe du Cahier de texte',
  nourania_lignes: 'Réglage des numéros de lignes d\'une leçon Nourania',
  invocation_texte: 'Texte d\'une invocation',
  devoir_modele: 'Modèle de devoir',
  allah_name_progress: 'Progression des 99 Noms d\'un élève',
  coran_note: 'Note d\'un marque-page du Coran',
  convocation_modele: 'Modèle de convocation',
  convocation_programmation: 'Convocation programmée',
  carnet_message: 'Message du carnet de liaison',
  carnet_modele: 'Modèle du carnet de liaison',
  fiche_attente: 'Fiche en attente d\'inscription',
  parent_code: 'Code parents',
  parent_link: 'Lien parent ↔ enfant',
  absence_justification: 'Absence justifiée',
  app_logs: 'Journaux techniques (Monitoring)',
  connexion_logs: 'Historique des connexions (plus de 13 mois)',
  notification_history: 'Historique des notifications (plus de 13 mois)',
  sourate_story: "Fiche d'histoire d'une sourate",
  compte_enregistre: 'Compte de « Changer de compte » (cet appareil)',
  sourate_audio_complet: 'Audio complet d\'une sourate',
};

const Settings = () => {
  const { user, isAdmin } = useAuth();
  // 🎯 Ouvert depuis un bouton de la fenêtre ⚙️ (« Rappels de prière », « Notifications », « Corbeille ») :
  // on ne montre QUE cette carte (demande de Nadia, 2026-11-09 : « je dois voir uniquement ça et rien d'autre »)
  const { hash } = useLocation();
  const seule = hash === '#notifications' || hash === '#corbeille' ? hash.slice(1) : null;
  const titrePage = seule === 'corbeille' ? 'Corbeille' : seule === 'notifications' ? (isAdmin ? 'Rappels de prière' : 'Notifications') : 'Paramètres';
  const { locked: parentLocked, unlock: unlockParent, unlockWithCode } = useParentLock();
  const [gateOpen, setGateOpen] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();
  // 👨‍👩‍👧 Anciens liens « Nouveau bilan » (/settings?espace=parents) : l'Espace parents est maintenant dans la fenêtre ⚙️
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('espace') === 'parents') navigate('/?espace=parents', { replace: true });
  }, [navigate]);
  
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [prayerReminders, setPrayerReminders] = useState(true);
  const [ramadanActivities, setRamadanActivities] = useState(true);
  const [fajrReminder, setFajrReminder] = useState(true);
  const [dhuhrReminder, setDhuhrReminder] = useState(true);
  const [asrReminder, setAsrReminder] = useState(true);
  const [maghribReminder, setMaghribReminder] = useState(true);
  const [ishaReminder, setIshaReminder] = useState(true);
  const [loading, setLoading] = useState(true);
  const [testingSend, setTestingSend] = useState(false);
  const { isSubscribed, isSupported, isLoading: pushLoading, error: pushError, subscribe: pushSubscribe, unsubscribe: pushUnsubscribe } = useWebPush();

  const [trashItems, setTrashItems] = useState<TrashItem[]>([]);
  const [restoreTargetId, setRestoreTargetId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [emptyTrashConfirm, setEmptyTrashConfirm] = useState(false);

  const loadTrash = useCallback(async () => {
    if (!user) return;
    try {
      setTrashItems(await fetchTrash(user.id));
    } catch {
      // ⚠️ 2026-11-07 : on garde ce qui était affiché (jamais une fausse corbeille vide)
      toast({ title: '📡 Corbeille illisible pour l\'instant', description: 'Vérifie ta connexion, puis rouvre la corbeille.', variant: 'destructive' });
    }
  }, [user, toast]);

  // 🔄 En direct : corbeille mise à jour depuis un autre appareil
  useRealtimeRefresh(['trash_items'], () => { void loadTrash(); }, !!user);

  const handleRestore = async (item: TrashItem) => {
    const ok = await restoreTrashItem(item);
    if (ok) {
      toast({ title: '✅ Élément restauré' });
      loadTrash();
    } else {
      toast({ title: '❌ Erreur lors de la restauration', variant: 'destructive' });
    }
    setRestoreTargetId(null);
  };

  const handlePermanentDelete = async (id: string) => {
    if (await permanentlyDeleteTrashItem(id)) toast({ title: '🗑️ Élément supprimé définitivement' });
    else toast({ title: '❌ Suppression impossible pour l\'instant (réseau ?)', variant: 'destructive' });
    loadTrash();
    setDeleteTargetId(null);
  };

  const handleEmptyTrash = async () => {
    if (!user) return;
    const ok = await emptyTrash(user.id).catch(() => false);
    if (ok) toast({ title: '🗑️ Corbeille vidée' });
    else toast({ title: '❌ Corbeille non vidée (réseau ?)', variant: 'destructive' });
    loadTrash();
    setEmptyTrashConfirm(false);
  };

  const handleTestPush = async () => {
    setTestingSend(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-push-notification', {
        body: {
          title: '🧪 Test notification',
          body: 'Si tu vois ceci, les notifications push fonctionnent !',
          type: 'admin',
        },
      });
      if (error) throw error;
      if (data?.sent > 0) {
        toast({ title: `✅ Notification envoyée ! (${data.sent}/${data.total})` });
      } else {
        toast({ title: '⚠️ Aucun abonnement trouvé', description: `Total: ${data?.total || 0}, Expirés: ${data?.expired || 0}`, variant: 'destructive' });
      }
    } catch (err) {
      toast({ title: '❌ Erreur', description: errorMessage(err) || String(err), variant: 'destructive' });
    } finally {
      setTestingSend(false);
    }
  };


  // Ouverture depuis la fenêtre du profil : aller directement à la section demandée
  useEffect(() => {
    const target = window.location.hash.replace('#', '');
    if (!target) return;
    const t = setTimeout(() => document.getElementById(`section-${target}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    return () => clearTimeout(t);
  }, []);

  const loadPreferences = useCallback(async () => {
    if (!user) return;

    try {
      // Sync notification state with actual push subscription
      if ('Notification' in window) {
        setNotificationsEnabled(Notification.permission === 'granted' && isSubscribed);
      }

      // Load preferences from database
      const prefs = await getNotificationPreferences(user.id);
      if (prefs) {
        setPrayerReminders(prefs.prayer_reminders);
        setRamadanActivities(prefs.ramadan_activities);
        setFajrReminder(prefs.fajr_reminder);
        setDhuhrReminder(prefs.dhuhr_reminder);
        setAsrReminder(prefs.asr_reminder);
        setMaghribReminder(prefs.maghrib_reminder);
        setIshaReminder(prefs.isha_reminder);
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    } finally {
      setLoading(false);
    }
  }, [user, isSubscribed]);

  useEffect(() => {
    loadPreferences();
    loadTrash();
  }, [loadPreferences, loadTrash]);


  const handleEnableNotifications = async () => {
    if (!user) return;
    try {
      const success = await pushSubscribe();
      if (success) {
        setNotificationsEnabled(true);
        toast({ title: '✅ Notifications activées !' });
      } else {
        toast({
          title: 'Échec activation',
          description: pushError || 'Vérifiez les permissions du navigateur',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error enabling notifications:', error);
      toast({
        title: 'Erreur',
        description: errorMessage(error) || 'Impossible d\'activer les notifications',
        variant: 'destructive',
      });
    }
  };

  const handleDisableNotifications = async () => {
    if (!user) return;
    try {
      await pushUnsubscribe();
      setNotificationsEnabled(false);
      toast({ title: 'Notifications désactivées' });
    } catch (error) {
      console.error('Error disabling notifications:', error);
    }
  };

  const handleSavePreferences = async () => {
    if (!user) return;

    try {
      await updateNotificationPreferences(user.id, {
        prayer_reminders: prayerReminders,
        ramadan_activities: ramadanActivities,
        fajr_reminder: fajrReminder,
        dhuhr_reminder: dhuhrReminder,
        asr_reminder: asrReminder,
        maghrib_reminder: maghribReminder,
        isha_reminder: ishaReminder,
      });
      toast({ title: 'Préférences enregistrées' });
    } catch (error) {
      console.error('Error saving preferences:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible d\'enregistrer les préférences',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <AppLayout title="Paramètres">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin h-8 w-8 border-2 border-gold border-t-transparent rounded-full" />
        </div>
      </AppLayout>
    );
  }

  if (parentLocked) {
    return (
      <AppLayout title="Paramètres">
        <div className="max-w-sm mx-auto py-10 text-center space-y-4">
          <p className="text-muted-foreground">🔒 Les paramètres sont réservés aux parents.</p>
          <Button onClick={() => setGateOpen(true)}>Ouvrir l'Espace parents</Button>
        </div>
        <ParentGateDialog open={gateOpen} onOpenChange={setGateOpen} onUnlock={unlockParent} onUnlockCode={unlockWithCode} onSuccess={() => {}} />
      </AppLayout>
    );
  }

  return (
    <AppLayout title={titrePage}>
      <div className="p-4 space-y-4">
        {!seule && (<>
        {/* User Info */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-bold">{user?.user_metadata?.full_name || 'Utilisateur'}</p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 👨‍👩‍👧 Espace parents : déplacé dans la fenêtre ⚙️, sous « Changer le mot de passe » (demande de Nadia, 2026-11-02) */}

        {/* « Panneau d'administration » retiré le 2026-10-27 : le Tableau de bord n'existe plus (menu ⋮ de chaque case du menu du bas, depuis le 03/12) */}

        {/* 🍂 Décorations de saison : l'élève peut les couper pour lui (si l'enseignante l'autorise), 2026-11-03 */}
        <SilentBoundary name="Téléphone tourné"><CarteEcranTourne /></SilentBoundary>
        <SilentBoundary name="Fond d'écran"><CarteFondEcran /></SilentBoundary>
        <SilentBoundary name="Décorations de saison"><CarteDecorSaison /></SilentBoundary>
        </>)}

        {/* 🔥 Son du feu : pour tout le monde, l'enseignante aussi (2026-11-15) */}
        <SilentBoundary name="Son du feu"><CarteSonFeu /></SilentBoundary>

        {/* 🕌 Rappels de prière de l'enseignante (2026-11-09) : ses autres alertes restent dans le bouclier › Notifs */}
        {isAdmin && seule !== 'corbeille' && (
          <Card id="section-notifications" className="scroll-mt-24">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">🕌 Mes rappels de prière</CardTitle>
            </CardHeader>
            <CardContent>
              <NotificationFamilies variant="priere" />
            </CardContent>
          </Card>
        )}

        {/* Notifications Section — élèves seulement : l'enseignante a tout dans le bouclier › Notifs (demande de Nadia 2026-09-30) */}
        {!isAdmin && seule !== 'corbeille' && (
        <Card id="section-notifications" className="scroll-mt-24">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              🔔 Notifications Push
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Status */}
            <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
              <span className="text-lg">{notificationsEnabled ? '✅' : '❌'}</span>
              <span className="font-medium text-foreground">
                {notificationsEnabled ? 'Notifications activées' : 'Notifications désactivées'}
              </span>
            </div>

            {/* Toggle */}
            <div className="flex items-center justify-between">
              <Label htmlFor="notifications">Activer les notifications push</Label>
              <Switch
                id="notifications"
                checked={notificationsEnabled}
                onCheckedChange={(checked) => {
                  if (checked) {
                    handleEnableNotifications();
                  } else {
                    handleDisableNotifications();
                  }
                }}
              />
            </div>

            {/* Interrupteurs par famille + mode calme (piste B, 2026-09-30) */}
            <div className="border-t pt-4">
              <NotificationFamilies />
            </div>
          </CardContent>
        </Card>
        )}

        {/* Corbeille */}
        {seule !== 'notifications' && (
        <Card id="section-corbeille" className="scroll-mt-24">
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Trash2 className="h-5 w-5" />
                🗑️ Corbeille
              </span>
              {trashItems.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive"
                  onClick={() => setEmptyTrashConfirm(true)}
                >
                  Vider ({trashItems.length})
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* 04/12 (Nadia) : petit texte qui explique COMMENT et QUAND la corbeille se vide (même règle que trash-maintenance) */}
            <p className="mb-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs sm:text-sm text-amber-900 [overflow-wrap:anywhere]">
              {isAdmin
                ? 'ℹ️ Ta corbeille ne se vide jamais toute seule. Les corbeilles des élèves se vident toutes seules : chaque élément y reste 2 mois (61 jours).'
                : `ℹ️ Ce que tu supprimes reste ici ${STUDENT_TRASH_DAYS} jours (2 mois) : tu peux le remettre en place avec ↺. Ensuite, il est effacé pour toujours, tout seul, chaque élément à sa date (écrite en orange). 3 jours avant, un message prévient les élèves de plus de 12 ans.`}
            </p>
            {trashItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">La corbeille est vide.</p>
            ) : (
              <div className="space-y-2">
                {trashItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 overflow-hidden"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground [overflow-wrap:anywhere]">{item.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {TRASH_TYPE_LABELS[item.item_type] || item.item_type} · supprimé le{' '}
                        {new Date(item.deleted_at).toLocaleDateString('fr-FR')}
                      </p>
                      {!isAdmin && (
                        <p className="text-xs text-amber-700">
                          Vidée automatiquement le {new Date(new Date(item.deleted_at).getTime() + STUDENT_TRASH_DAYS * 86400000).toLocaleDateString('fr-FR')}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setRestoreTargetId(item.id)}
                      title="Restaurer"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      onClick={() => setDeleteTargetId(item.id)}
                      title="Supprimer définitivement"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        )}
      </div>

      {/* Confirmation restauration */}
      <AlertDialog open={!!restoreTargetId} onOpenChange={(open) => !open && setRestoreTargetId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurer cet élément ?</AlertDialogTitle>
            <AlertDialogDescription>
              Il retrouvera sa place d'origine dans l'application.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const item = trashItems.find((i) => i.id === restoreTargetId);
                if (item) handleRestore(item);
              }}
            >
              Restaurer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmation suppression définitive individuelle */}
      <AlertDialog open={!!deleteTargetId} onOpenChange={(open) => !open && setDeleteTargetId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer définitivement cet élément ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible, l'élément ne pourra plus être restauré.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteTargetId && handlePermanentDelete(deleteTargetId)}
            >
              Supprimer définitivement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmation vider la corbeille */}
      <AlertDialog open={emptyTrashConfirm} onOpenChange={setEmptyTrashConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Vider toute la corbeille ?</AlertDialogTitle>
            <AlertDialogDescription>
              {trashItems.length} élément{trashItems.length > 1 ? 's' : ''} seront supprimés définitivement et ne
              pourront plus être restaurés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleEmptyTrash}
            >
              Vider la corbeille
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
};

export default Settings;
