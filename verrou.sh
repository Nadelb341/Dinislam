#!/bin/bash
# 🔒 Le verrou du cliquet (règle de Nadia) : UNE commande lance TOUS les gardiens ; un seul échec = envoi refusé.
#   ./verrou.sh               → vérifie tout, puis envoie en ligne (git push) seulement si tout passe
#   ./verrou.sh --sans-envoi  → vérifie tout, sans envoyer (c'est ce que lance aussi chaque « git push », voir .git/hooks/pre-push)
# Un gardien ne se retire ni ne s'assouplit pour faire passer un envoi : seulement si Nadia change la règle.
cd "$(dirname "$0")" || exit 1
refus() { echo; echo "❌ ENVOI REFUSÉ : $1"; exit 1; }
echo "🔒 Verrou : 1/3 types (tsc)…";        npx tsc -b               || refus "erreur de types"
echo "🔒 Verrou : 2/3 relecture (eslint)…";  npx eslint src --quiet   || refus "erreur de relecture du code"
echo "🔒 Verrou : 3/3 tous les gardiens…";   npx vitest run           || refus "au moins un gardien échoue"
echo "✅ Tous les gardiens passent."
if [ "$1" != "--sans-envoi" ]; then VERROU_OK=1 git push origin main || exit 1; fi
