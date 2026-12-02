# CLAUDE.md — Consignes pour l'IA

Technique : Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
Base de données / Auth : Supabase (RLS obligatoire) • Hébergement : Vercel

Règles :
- D'abord un plan, puis une implémentation par petites modifications
- Écrire les tests avant les fonctionnalités quand c'est possible
- Ne pas modifier le schéma de la base ni les règles RLS sans accord
- Composants serveur par défaut pour les pages et la lecture des données (Supabase côté serveur,
  Server Actions pour les écritures) ; composants client (`"use client"`) seulement pour ce qui
  est interactif (formulaires, cases à cocher, sélecteurs, menus)
- Limiter les requêtes à l'utilisateur connecté
- Garder des composants petits ; responsive par défaut
- Répondre toujours en français par défaut.
- Ne divulguer aucune clé des fichiers .env*, ni aucun mot de passe.
