import { useState, useEffect } from 'react';
import { Plus, Trash2, Loader2, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PasswordInput } from '@/components/ui/password-input';
import { useParentLock } from '@/hooks/useParentLock';
import { BoutonEntete } from '@/components/layout/IconeEntete';
import ParentGateDialog from '@/components/settings/ParentGateDialog';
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
import { supabase } from '@/integrations/supabase/client';
import { moveToTrash } from '@/lib/trash';
import { type CompteEnregistre, lireComptesEnregistres, ecrireComptesEnregistres } from '@/lib/comptesEnregistres';

// 03/12 (Nadia) : la liste des comptes vit dans src/lib/comptesEnregistres.ts (aussi lue par la corbeille)
type SavedAccount = CompteEnregistre;
const getSavedAccounts = lireComptesEnregistres;
const setSavedAccounts = ecrireComptesEnregistres;

const AccountSwitcher = () => {
  const { user, signIn, signOut } = useAuth();
  // Moins de 12 ans : changer de compte (= se déconnecter) demande le mot de passe parent
  const { locked, unlock, unlockWithCode } = useParentLock();
  const [gateOpen, setGateOpen] = useState(false);
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [accounts, setAccounts] = useState<SavedAccount[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [switchEmail, setSwitchEmail] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  // 🗑️ 03/12 (Nadia) : retirer un compte de la liste demande TOUJOURS une confirmation, puis il va dans la corbeille
  const [aRetirer, setARetirer] = useState<SavedAccount | null>(null);
  const [retraitEnCours, setRetraitEnCours] = useState(false);
  // 👤 03/12 (Nadia) : nom de l'élève (prénom + nom du profil) affiché au-dessus de l'e-mail.
  // On ne peut lire que SON propre profil : le nom de chaque compte est retenu sur l'appareil quand il est connecté.
  const [monNom, setMonNom] = useState<string | null>(null);
  const userId = user?.id;
  const nomMeta = typeof user?.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : null;
  useEffect(() => {
    if (!userId) { setMonNom(null); return; }
    let annule = false;
    setMonNom(nomMeta);
    supabase.from('profiles').select('full_name').eq('user_id', userId).maybeSingle()
      .then(({ data }) => { if (!annule && data?.full_name?.trim()) setMonNom(data.full_name.trim()); }, () => {});
    return () => { annule = true; };
  }, [userId, nomMeta]);

  // 👤 03/12 (Nadia : « tu ne peux pas le mettre directement ? ») : les noms qui manquent sont demandés à la base quand la
  // fenêtre s'ouvre ; les règles d'accès ne renvoient que ce que ce compte a le droit de voir (l'enseignante : tous ses élèves)
  // → le nom s'affiche tout de suite, puis il est retenu sur l'appareil.
  useEffect(() => {
    if (!open || !userId) return;
    const manquants = getSavedAccounts().filter((a) => !a.nom).map((a) => a.email.toLowerCase());
    if (!manquants.length) return;
    let annule = false;
    supabase.from('profiles').select('email, full_name').in('email', manquants)
      .then(({ data }) => {
        if (annule || !data?.length) return;
        const noms = new Map(data.filter((d) => d.email && d.full_name?.trim()).map((d) => [d.email!.toLowerCase(), d.full_name!.trim()]));
        if (!noms.size) return;
        const maj = getSavedAccounts().map((a) => (!a.nom && noms.has(a.email.toLowerCase()) ? { ...a, nom: noms.get(a.email.toLowerCase())! } : a));
        ecrireComptesEnregistres(maj);
        setAccounts(maj);
      }, () => {});
    return () => { annule = true; };
  }, [open, userId]);

  useEffect(() => {
    // Le compte connecté est toujours dans la liste, avec son nom à jour (même si la fenêtre est fermée)
    if (!user?.email) { if (open) setAccounts(getSavedAccounts()); return; }
    const email = user.email.toLowerCase();
    const saved = getSavedAccounts();
    const present = saved.find((a) => a.email.toLowerCase() === email);
    let updated = saved;
    if (!present) updated = [...saved, { email: user.email, ...(monNom ? { nom: monNom } : {}) }];
    else if (monNom && present.nom !== monNom) updated = saved.map((a) => (a === present ? { ...a, nom: monNom } : a));
    if (updated !== saved) setSavedAccounts(updated);
    if (open) setAccounts(updated);
  }, [open, user?.email, monNom]);

  const handleAddAccount = () => {
    const email = newEmail.trim().toLowerCase();
    if (!email || accounts.find((a) => a.email === email)) {
      toast({ title: 'Ce compte existe déjà dans la liste', variant: 'destructive' });
      return;
    }
    const updated = [...accounts, { email }];
    setSavedAccounts(updated);
    setAccounts(updated);
    setNewEmail('');
    setShowAdd(false);
    toast({ title: 'Compte ajouté à la liste' });
  };

  const handleRemoveAccount = async (compte: SavedAccount) => {
    if (!user?.id) return;
    setRetraitEnCours(true);
    // Rien ne disparaît sans passer par la corbeille de Paramètres : copie d'abord, retrait ensuite
    const ok = await moveToTrash(user.id, 'compte_enregistre', compte.email, compte.nom ? `${compte.nom} (${compte.email})` : compte.email, compte);
    setRetraitEnCours(false);
    setARetirer(null);
    if (!ok) {
      toast({ title: '📡 Nécessite Internet', description: 'Le compte n\'a pas été retiré de la liste. Réessaie quand Internet revient.', variant: 'destructive' });
      return;
    }
    const updated = getSavedAccounts().filter((a) => a.email !== compte.email);
    setSavedAccounts(updated);
    setAccounts(updated);
    setSwitchEmail(null);
    toast({ title: 'Compte retiré de la liste', description: 'Tu peux le remettre depuis la corbeille de Paramètres.' });
  };

  const handleSwitch = async () => {
    if (!switchEmail || !password) return;
    setLoading(true);
    try {
      await signOut();
      const { error } = await signIn(switchEmail, password);
      if (error) {
        toast({
          title: 'Erreur de connexion',
          description: 'Email ou mot de passe incorrect',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }
      toast({ title: `Connecté en tant que ${switchEmail}` });
      setOpen(false);
      setSwitchEmail(null);
      setPassword('');
    } catch {
      toast({ title: 'Erreur lors du changement de compte', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const currentEmail = user?.email;

  return (
    <>
    <ParentGateDialog open={gateOpen} onOpenChange={setGateOpen} onUnlock={unlock} onUnlockCode={unlockWithCode} onSuccess={() => setOpen(true)} />
    <Dialog open={open} onOpenChange={(v) => { if (v && locked) { setGateOpen(true); return; } setOpen(v); if (!v) { setSwitchEmail(null); setPassword(''); setShowAdd(false); } }}>
      <DialogTrigger asChild>
        <BoutonEntete
          nom="comptes"
          className={locked ? 'opacity-60' : ''}
          aria-label={locked ? 'Changer de compte (réservé aux parents)' : 'Changer de compte'}
          title="Comptes"
        >
          {locked && <Lock className="absolute bottom-0.5 right-0.5 z-[2] h-3 w-3 text-white drop-shadow" />}
        </BoutonEntete>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-center">Changer de compte</DialogTitle>
        </DialogHeader>

        <div className="space-y-2 mt-2">
          {accounts.map((account) => (
            <div
              key={account.email}
              className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                account.email === currentEmail
                  ? 'bg-primary/10 border-primary'
                  : switchEmail === account.email
                  ? 'bg-accent border-accent'
                  : 'hover:bg-muted'
              }`}
              onClick={() => {
                if (account.email !== currentEmail) {
                  setSwitchEmail(account.email);
                  setPassword('');
                }
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                  {(account.nom || account.email).charAt(0).toUpperCase()}
                </div>
                {/* 👤 03/12 (Nadia) : le nom de l'élève, et juste en dessous son adresse e-mail */}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                    {account.nom || <span className="font-normal italic text-muted-foreground">nom affiché dès qu'il se connecte ici</span>}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{account.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {account.email === currentEmail && (
                  <Badge variant="secondary" className="text-xs">Actif</Badge>
                )}
                {account.email !== currentEmail && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    aria-label={`Retirer ${account.nom || account.email} de la liste`}
                    onClick={(e) => { e.stopPropagation(); setARetirer(account); }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Password input for selected account */}
        {switchEmail && (
          <div className="space-y-3 mt-3 p-3 rounded-lg bg-muted/50">
            <p className="text-sm text-muted-foreground">
              Mot de passe pour <strong>{switchEmail}</strong>
            </p>
            <PasswordInput
              placeholder="Mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSwitch()}
              autoFocus
            />
            <Button onClick={handleSwitch} disabled={loading || !password} className="w-full">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Se connecter
            </Button>
          </div>
        )}

        {/* Add new account */}
        {!switchEmail && (
          <>
            {showAdd ? (
              <div className="space-y-2 mt-3">
                <Input
                  type="email"
                  placeholder="Adresse e-mail"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddAccount()}
                  autoFocus
                />
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setShowAdd(false)} className="flex-1">
                    Annuler
                  </Button>
                  <Button onClick={handleAddAccount} disabled={!newEmail.trim()} className="flex-1">
                    Ajouter
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="outline" onClick={() => setShowAdd(true)} className="w-full mt-2">
                <Plus className="h-4 w-4 mr-2" /> Ajouter un compte
              </Button>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
    <AlertDialog open={!!aRetirer} onOpenChange={(v) => { if (!v && !retraitEnCours) setARetirer(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Retirer ce compte de la liste ?</AlertDialogTitle>
          <AlertDialogDescription className="[overflow-wrap:anywhere]">
            {aRetirer?.nom ? `${aRetirer.nom} (${aRetirer.email})` : aRetirer?.email} ne sera plus proposé sur cet appareil.
            Le compte lui-même n'est pas supprimé. Tu pourras le remettre depuis la corbeille de Paramètres.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={retraitEnCours}>Annuler</AlertDialogCancel>
          <AlertDialogAction
            disabled={retraitEnCours}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={(e) => { e.preventDefault(); if (aRetirer) void handleRemoveAccount(aRetirer); }}
          >
            {retraitEnCours ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Retirer'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
};

export default AccountSwitcher;
