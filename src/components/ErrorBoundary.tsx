import React from 'react';
import { logCrash, logEcranMiseAJour } from '@/lib/crashLog';
import { estErreurMiseAJour, peutReparer, rechargerUneFois, reparerEtRecharger } from '@/lib/miseAJour';

interface Props {
  children: React.ReactNode;
  /** « page » : message compact sous l'en-tête (le menu reste utilisable) ; par défaut, plein écran */
  scope?: 'app' | 'page';
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
    if (estErreurMiseAJour(error)) {
      // 02/12 (audit TAZ) : on NOTE d'abord, PUIS on recharge / répare (avant : la réparation passait avant et rien
      // n'était noté). La note est gardée sur l'appareil tout de suite, donc le rechargement ne la perd pas ; elle part
      // au niveau « info » (ni pastille ni alarme « chat qui pleure »).
      void logEcranMiseAJour(error, peutReparer() ? 'nouvelle version (rechargement ou réparation)' : 'écran « Nouvelle version » montré');
      // Nouvelle version en ligne : on recharge sur la nouvelle version au lieu d'afficher le chat qui pleure
      if (rechargerUneFois()) return;
      // Le rechargement n'a pas suffi : la mémoire de l'appareil garde un morceau cassé → on la répare (une fois / 5 min)
      if (peutReparer()) { void reparerEtRecharger(); return; }
      // Ni rechargement ni réparation possibles : l'élève reste bloqué sur l'écran → alarme comme avant (inchangé)
    }
    void logCrash(error, errorInfo?.componentStack);
  }

  render() {
    if (this.state.hasError && estErreurMiseAJour(this.state.error)) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-6 text-center">
          <div className="space-y-3">
            <div className="text-5xl">✨</div>
            <p className="text-lg font-bold text-foreground">Nouvelle version de l'appli…</p>
            <p className="text-sm text-muted-foreground max-w-xs mx-auto">Si rien ne change, touche « Réparer » : l'appli remet sa mémoire à neuf (tes données ne sont pas touchées).</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => void reparerEtRecharger()} className="rounded-xl bg-primary text-primary-foreground px-4 py-2 font-bold">🔄 Réparer et recharger</button>
              <button type="button" onClick={() => { window.location.href = '/'; }} className="rounded-xl border border-primary text-primary px-4 py-2 font-bold">🏠 Accueil</button>
            </div>
          </div>
        </div>
      );
    }
    if (this.state.hasError && this.props.scope === 'page') {
      return (
        <div className="flex items-center justify-center p-6 text-center">
          <div className="space-y-3 max-w-md">
            <div className="text-5xl">😿</div>
            <p className="text-lg font-bold text-foreground">Cette page n'a pas pu s'afficher.</p>
            <p className="text-sm text-muted-foreground">Le reste de l'appli marche toujours : utilise le menu, ou réessaie.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => this.setState({ hasError: false, error: null })} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Réessayer</button>
              <button type="button" onClick={() => { window.location.href = '/'; }} className="rounded-xl border border-primary px-4 py-2 text-sm font-bold text-primary">Accueil</button>
            </div>
          </div>
        </div>
      );
    }
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-6">
          <div className="text-center space-y-4 max-w-md">
            <div className="text-6xl">😿</div>
            <h1 className="text-2xl font-bold text-foreground">Oups, quelque chose s'est mal passé !</h1>
            <p className="text-muted-foreground">
              Ne t'inquiète pas, ce n'est pas grave. Essaie de revenir à l'accueil.
            </p>
            {this.state.error && (
              <details className="text-left bg-muted rounded-lg p-3 text-xs text-muted-foreground">
                <summary className="cursor-pointer font-medium text-destructive">Détails de l'erreur (pour déboguer)</summary>
                <pre className="mt-2 whitespace-pre-wrap break-all">{this.state.error.toString()}</pre>
                {this.state.error.stack && (
                  <pre className="mt-1 whitespace-pre-wrap break-all text-[10px]">{this.state.error.stack}</pre>
                )}
              </details>
            )}
            <button
              onClick={() => { this.setState({ hasError: false, error: null }); window.location.href = '/'; }}
              className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Revenir à l'accueil
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
