import { ChoixVille } from '@/components/ville/ChoixVille';
import type { VilleTrouvee } from '@/lib/ville';
import { useState, useEffect, useRef } from 'react';
import { authErrorFr } from '@/lib/rememberPassword';
import { Navigate } from 'react-router';
import { useAuth } from '@/contexts/AuthContext';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { PASSWORD_HINT, PASSWORD_MAX, passwordError as erreurMotDePasse } from '@/lib/passwordRules';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Loader2, Mail, Lock, User, Star, Moon, CalendarIcon, Eye, EyeOff, ChevronDown, X } from 'lucide-react';

const STORAGE_KEY = 'dinislam_saved_accounts';

/**
 * 🔒 03/12 (Nadia, audit) : la liste « Choisir un compte » ne garde PLUS de mot de passe sur l'appareil (avant : en clair,
 * lisible par quiconque prenait le téléphone). Seulement l'e-mail ; le mot de passe se retape (ou le gestionnaire de mots de
 * passe du téléphone le propose). Les anciens mots de passe déjà gardés sont effacés dès la 1ʳᵉ lecture.
 */
interface SavedAccount {
  email: string;
}

function getSavedAccounts(): SavedAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const liste = raw ? (JSON.parse(raw) as { email?: unknown; password?: unknown }[]) : [];
    const propres = (Array.isArray(liste) ? liste : []).filter((a) => typeof a?.email === 'string').map((a) => ({ email: a.email as string }));
    // Nettoyage : si un ancien mot de passe était gardé, on réécrit la liste sans lui
    if (Array.isArray(liste) && liste.some((a) => a && 'password' in a)) localStorage.setItem(STORAGE_KEY, JSON.stringify(propres));
    return propres;
  } catch {
    return [];
  }
}

function saveAccount(email: string) {
  try {
    const accounts = getSavedAccounts().filter(a => a.email !== email);
    accounts.unshift({ email });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
  } catch { /* stockage indisponible */ }
}

function removeAccount(email: string) {
  try {
    const accounts = getSavedAccounts().filter(a => a.email !== email);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
  } catch { /* stockage indisponible */ }
}

const Auth = () => {
  const { user, loading: authLoading, signIn, signUp, signOut, resetPassword } = useAuth();
  const { isOnline } = useOnlineStatus();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(() => new URLSearchParams(window.location.search).get('forgot') === '1');
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);
  const signedOutRef = useRef(false);

  const emailConfirmedParam = new URLSearchParams(window.location.search).get('email_confirmed') === '1';

  // Si l'utilisateur arrive depuis le lien de confirmation email, on le déconnecte
  // pour qu'il se connecte manuellement avec email + mot de passe
  useEffect(() => {
    if (emailConfirmedParam && user && !signedOutRef.current) {
      signedOutRef.current = true;
      signOut();
    }
  }, [emailConfirmedParam, user, signOut]);

  // Remember me
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);
  const [rememberMe, setRememberMe] = useState(false);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  // 🗑️ 03/12 (Nadia) : « Oublier ce compte » (✕) demande une confirmation avant de retirer le compte de la liste
  const [compteAOublier, setCompteAOublier] = useState<string | null>(null);

  // Form states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupGender, setSignupGender] = useState('');
  const [signupDob, setSignupDob] = useState(''); // JJ/MM/AAAA
  // 📍 Ville obligatoire (Nadia, 2026-11-15) : les horaires de prière seront ceux de sa ville
  const [signupVille, setSignupVille] = useState<VilleTrouvee | null>(null);
  const [signupPasswordConfirm, setSignupPasswordConfirm] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupPasswordConfirm, setShowSignupPasswordConfirm] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  // Charger les comptes mémorisés au démarrage
  useEffect(() => {
    const accounts = getSavedAccounts();
    setSavedAccounts(accounts);
    if (accounts.length > 0) {
      setLoginEmail(accounts[0].email);
      setLoginPassword('');
      setRememberMe(true);
    }
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-primary to-royal-dark">
        <Loader2 className="h-12 w-12 animate-spin text-gold" />
      </div>
    );
  }

  if (user && !emailConfirmedParam) {
    return <Navigate to="/" replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await signIn(loginEmail, loginPassword);

    if (error) {
      toast({
        title: "Erreur de connexion",
        description: authErrorFr(error.message),
        variant: "destructive",
      });
    } else {
      if (rememberMe) {
        saveAccount(loginEmail);
        setSavedAccounts(getSavedAccounts());
      } else {
        removeAccount(loginEmail);
        setSavedAccounts(getSavedAccounts());
      }
      toast({
        title: "Bienvenue !",
        description: "Connexion réussie. Bismillah !",
      });
    }

    setLoading(false);
  };

  // Parse JJ/MM/AAAA to YYYY-MM-DD
  const parseDobToISO = (dob: string): string | null => {
    const match = dob.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) return null;
    const [, day, month, year] = match;
    const d = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    if (isNaN(d.getTime())) return null;
    if (d.getDate() !== parseInt(day) || d.getMonth() !== parseInt(month) - 1) return null;
    return `${year}-${month}-${day}`;
  };

  // Calculate age from DOB string (JJ/MM/AAAA)
  const calculateAge = (dob: string): number | null => {
    const iso = parseDobToISO(dob);
    if (!iso) return null;
    const birth = new Date(iso);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  // Auto-format DOB input
  const handleDobChange = (value: string) => {
    // Remove non-digits
    const digits = value.replace(/\D/g, '');
    let formatted = '';
    if (digits.length <= 2) formatted = digits;
    else if (digits.length <= 4) formatted = digits.slice(0, 2) + '/' + digits.slice(2);
    else formatted = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4, 8);
    setSignupDob(formatted);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // 📝 Tous les champs sont obligatoires (Nadia, 2026-11-15)
    const manque = [!signupName.trim() && 'ton nom complet', !signupGender && 'garçon ou fille', !signupDob && 'ta date de naissance', !signupVille && 'ta ville (touche-la dans la liste)'].filter(Boolean);
    if (manque.length) {
      toast({ title: 'Il manque des informations', description: `Remplis : ${manque.join(', ')}.`, variant: 'destructive' });
      setLoading(false);
      return;
    }

    if (signupPassword !== signupPasswordConfirm) {
      setPasswordError('Les mots de passe ne correspondent pas');
      setLoading(false);
      return;
    }

    const erreurMdp = erreurMotDePasse(signupPassword);
    if (erreurMdp) {
      setPasswordError(erreurMdp);
      setLoading(false);
      return;
    }

    let dobISO: string | undefined;
    if (signupDob) {
      const parsed = parseDobToISO(signupDob);
      if (!parsed) {
        toast({
          title: "Date invalide",
          description: "Veuillez entrer une date au format JJ/MM/AAAA",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }
      dobISO = parsed;
    }

    const { error } = await signUp(signupEmail, signupPassword, signupName, signupGender, dobISO, signupVille);

    if (error) {
      toast({
        title: "Erreur d'inscription",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "📧 Inscription envoyée !",
        description: "Ouvrez l'e-mail que nous venons d'envoyer et touchez le lien : vous entrerez directement dans l'appli, sans avoir à vous reconnecter.",
      });
    }

    setLoading(false);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const email = resetEmail.trim().toLowerCase();
    const { error } = await resetPassword(email);

    if (error) {
      toast({
        title: "Erreur",
        description: authErrorFr(error.message),
        variant: "destructive",
      });
    } else {
      setResetSentTo(email);
    }

    setLoading(false);
  };

  const handleSelectSavedAccount = (account: SavedAccount) => {
    setLoginEmail(account.email);
    setLoginPassword('');
    setRememberMe(true);
    setShowAccountDropdown(false);
  };

  const handleRemoveSavedAccount = (email: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCompteAOublier(email);
  };

  const oublierCompte = (email: string) => {
    removeAccount(email);
    const updated = getSavedAccounts();
    setSavedAccounts(updated);
    if (loginEmail === email) {
      if (updated.length > 0) {
        setLoginEmail(updated[0].email);
        setLoginPassword('');
      } else {
        setLoginEmail('');
        setLoginPassword('');
        setRememberMe(false);
      }
    }
    setShowAccountDropdown(false);
  };

  const computedAge = signupDob ? calculateAge(signupDob) : null;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-primary via-royal-dark to-primary pattern-islamic relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-10 left-10 text-gold/20">
        <Star className="h-16 w-16 animate-float" />
      </div>
      <div className="absolute bottom-20 right-10 text-gold/20">
        <Moon className="h-20 w-20 animate-float" style={{ animationDelay: '1s' }} />
      </div>
      <div className="absolute top-1/4 right-1/4 text-gold/10">
        <Star className="h-8 w-8" />
      </div>

      {/* 📡 Hors connexion (2026-11-02) */}
      {!isOnline && (
        <div className="relative z-10 mb-3 w-full max-w-md rounded-xl border-2 border-amber-400 bg-amber-100 px-3 py-2 text-sm text-amber-900">
          📡 <b>Hors connexion.</b> Pour te connecter la première fois sur cet appareil, il faut Internet.
          Une fois connecté(e), l'appli s'ouvrira ensuite toujours, même sans réseau.
        </div>
      )}

      {/* Bannière confirmation email */}
      {emailConfirmedParam && (
        <div className="w-full max-w-md mb-4 rounded-xl bg-green-500/90 text-white px-5 py-4 text-center shadow-lg animate-fade-in">
          <p className="font-bold text-lg">✅ Email confirmé !</p>
          <p className="text-sm mt-1 text-white/90">Connectez-vous maintenant avec votre email et mot de passe.</p>
        </div>
      )}

      {/* Logo and Title */}
      <div className="text-center mb-8 animate-fade-in">
        <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-br from-gold to-gold-dark flex items-center justify-center shadow-gold">
          <span className="font-arabic text-4xl text-primary-foreground">﷽</span>
        </div>
        <h1 className="text-4xl font-bold text-primary-foreground mb-2">
          <span className="text-gradient-gold">Din</span>islam
        </h1>
        <p className="text-primary-foreground/70 text-lg">
          Votre compagnon d'apprentissage de l'arabe
        </p>
      </div>

      {showForgotPassword ? (
        <Card className="w-full max-w-md shadow-elevated animate-scale-in border-gold/20">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl text-primary">Mot de passe oublié</CardTitle>
            <CardDescription>
              {resetSentTo ? 'E-mail envoyé ✉️' : 'Tape ton adresse e-mail : tu vas recevoir un e-mail pour choisir un nouveau mot de passe'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {resetSentTo ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-sky-50 dark:bg-sky-950/30 p-4 space-y-2 text-sm">
                  <p>Un e-mail a été envoyé à <b className="[overflow-wrap:anywhere]">{resetSentTo}</b> (s'il correspond à un compte Dinislam).</p>
                  <p>1️⃣ Ouvre l'e-mail « Dinislam : Réinitialisation du mot de passe ».</p>
                  <p>2️⃣ Touche le bouton : une page s'ouvre pour taper ton nouveau mot de passe deux fois.</p>
                  <p>🔢 Le bouton ne marche pas ? Tape le code à 6 chiffres de l'e-mail avec le bouton ci-dessous.</p>
                  <p className="text-muted-foreground">Rien reçu après 5 minutes ? Regarde dans les courriers indésirables (expéditeur : appdinislam@gmail.com), vérifie l'adresse tapée, ou demande à ton enseignante.</p>
                </div>
                <Button type="button" className="w-full" onClick={() => { window.location.href = `/reset-password?mode=code&email=${encodeURIComponent(resetSentTo)}`; }}>
                  🔢 J'ai reçu un code
                </Button>
                <Button type="button" variant="outline" className="w-full" onClick={() => setResetSentTo(null)}>
                  Renvoyer / changer d'adresse
                </Button>
                <Button type="button" variant="ghost" className="w-full" onClick={() => { setResetSentTo(null); setShowForgotPassword(false); }}>
                  Retour à la connexion
                </Button>
              </div>
            ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reset-email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="reset-email"
                    type="email"
                    placeholder="votre@email.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full bg-primary hover:bg-royal-dark" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Envoyer l'e-mail
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => setShowForgotPassword(false)}
              >
                Retour à la connexion
              </Button>
            </form>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="w-full max-w-md shadow-elevated animate-scale-in border-gold/20">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-2xl text-primary">Accéder à l'application</CardTitle>
            <CardDescription>
              Connectez-vous ou créez un compte pour commencer
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  Connexion
                </TabsTrigger>
                <TabsTrigger value="signup" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  Inscription
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">

                  {/* Menu déroulant comptes mémorisés */}
                  {savedAccounts.length > 1 && (
                    <div className="space-y-2">
                      <Label>Choisir un compte</Label>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowAccountDropdown(!showAccountDropdown)}
                          className="w-full flex items-center justify-between px-3 py-2 border rounded-md bg-background text-sm hover:bg-accent transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <span className="truncate">{loginEmail || 'Sélectionner un compte'}</span>
                          </span>
                          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                        </button>
                        {showAccountDropdown && (
                          <div className="absolute z-50 w-full mt-1 bg-background border rounded-md shadow-lg overflow-hidden">
                            {savedAccounts.map((account) => (
                              <div
                                key={account.email}
                                className="flex items-center justify-between px-3 py-2 hover:bg-accent cursor-pointer text-sm"
                                onClick={() => handleSelectSavedAccount(account)}
                              >
                                <span className="truncate">{account.email}</span>
                                <button
                                  type="button"
                                  onClick={(e) => handleRemoveSavedAccount(account.email, e)}
                                  className="ml-2 text-muted-foreground hover:text-destructive shrink-0"
                                  title="Oublier ce compte"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="login-email"
                        autoComplete="username"
                        type="email"
                        placeholder="votre@email.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Mot de passe</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="login-password"
                        autoComplete="current-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="pl-10 pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      >
                        {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Case à cocher Se souvenir de moi */}
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="remember-me"
                      checked={rememberMe}
                      onCheckedChange={(checked) => setRememberMe(checked === true)}
                    />
                    <Label htmlFor="remember-me" className="text-sm font-normal cursor-pointer">
                      Se souvenir de moi
                    </Label>
                  </div>

                  <Button
                    type="button"
                    variant="link"
                    className="px-0 text-sm text-gold hover:text-gold-dark"
                    onClick={() => setShowForgotPassword(true)}
                  >
                    Mot de passe oublié ?
                  </Button>
                  <Button type="submit" className="w-full bg-primary hover:bg-royal-dark" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Se connecter
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Nom complet *</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-name"
                        type="text"
                        placeholder="Votre nom"
                        value={signupName}
                        onChange={(e) => setSignupName(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-ville">Ta ville *</Label>
                    <ChoixVille id="signup-ville" choisie={signupVille} onChoix={setSignupVille} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-gender">Genre *</Label>
                    <div className="flex gap-3">
                      <Button
                        type="button"
                        variant={signupGender === 'garcon' ? 'default' : 'outline'}
                        className={`flex-1 ${signupGender === 'garcon' ? 'bg-primary' : ''}`}
                        onClick={() => setSignupGender('garcon')}
                      >
                        👦 Garçon
                      </Button>
                      <Button
                        type="button"
                        variant={signupGender === 'fille' ? 'default' : 'outline'}
                        className={`flex-1 ${signupGender === 'fille' ? 'bg-primary' : ''}`}
                        onClick={() => setSignupGender('fille')}
                      >
                        👧 Fille
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-dob">Date de naissance *</Label>
                    <div className="relative">
                      <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-dob"
                        type="text"
                        inputMode="numeric"
                        placeholder="JJ/MM/AAAA"
                        value={signupDob}
                        onChange={(e) => handleDobChange(e.target.value)}
                        className="pl-10"
                        maxLength={10}
                      />
                    </div>
                    {computedAge !== null && computedAge >= 0 && (
                      <p className="text-xs text-muted-foreground">
                        Âge : <span className="font-semibold">{computedAge} ans</span>
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="votre@email.com"
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>
                    <div className="space-y-2">
                    <Label htmlFor="signup-password">Mot de passe</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-password"
                        type={showSignupPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={signupPassword}
                        onChange={(e) => { setSignupPassword(e.target.value); setPasswordError(''); }}
                        className="pl-10 pr-10"
                        required
                        minLength={6}
                        maxLength={PASSWORD_MAX}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword(!showSignupPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      >
                        {showSignupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">{PASSWORD_HINT}</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password-confirm">Confirmer le mot de passe</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-password-confirm"
                        type={showSignupPasswordConfirm ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={signupPasswordConfirm}
                        onChange={(e) => { setSignupPasswordConfirm(e.target.value); setPasswordError(''); }}
                        className={`pl-10 pr-10 ${passwordError ? 'border-destructive' : ''}`}
                        required
                        minLength={6}
                        maxLength={PASSWORD_MAX}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPasswordConfirm(!showSignupPasswordConfirm)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      >
                        {showSignupPasswordConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {passwordError && <p className="text-xs text-destructive">{passwordError}</p>}
                  </div>
                  <Button type="submit" className="w-full bg-primary hover:bg-royal-dark" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Créer un compte
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      <AlertDialog open={!!compteAOublier} onOpenChange={(o) => { if (!o) setCompteAOublier(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Oublier ce compte sur cet appareil ?</AlertDialogTitle>
            <AlertDialogDescription className="[overflow-wrap:anywhere]">
              {compteAOublier} ne sera plus proposé ici. Le compte lui-même n'est pas supprimé : on pourra toujours s'y connecter avec son e-mail et son mot de passe.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { const email = compteAOublier; setCompteAOublier(null); if (email) oublierCompte(email); }}
            >
              Oublier
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Footer decoration */}
      <p className="mt-8 text-primary-foreground/50 text-sm font-arabic text-xl">
        بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
      </p>
    </div>
  );
};

export default Auth;
