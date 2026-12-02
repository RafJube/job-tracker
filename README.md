# Job Tracker

Une petite application web pour suivre vos candidatures et les tâches qui vont avec.
Chaque utilisateur crée un compte avec un e-mail et un mot de passe, et ne voit jamais que ses propres données.

Construite à partir du [starter officiel Next.js + Supabase](https://github.com/vercel/next.js/tree/canary/examples/with-supabase).

## Fonctionnalités

- **Comptes** : inscription, connexion, déconnexion et réinitialisation du mot de passe (e-mail + mot de passe, via Supabase Auth).
- **Candidatures** : créer, consulter, modifier et supprimer des candidatures, avec pour chacune l'entreprise,
  le poste, le statut (`applied`, `interviewing`, `offered`, `rejected`, `withdrawn`), la date de candidature et des notes.
- **Tableau de bord** : indicateurs clés (nombre de candidatures, en cours, taux de réponse, offres,
  tâches en retard ou à faire sous 7 jours), répartition par statut, candidatures par semaine sur 12 semaines
  et liste des tâches à surveiller. Les indicateurs se basent sur le statut **actuel** : l'historique des
  changements de statut n'est pas enregistré.
- **Tri** : trier la liste des candidatures par nom, par date de création ou par date de dernière modification.
  Un premier clic trie par ordre croissant, un second par ordre décroissant (flèche sur le tri actif).
  La page **Tâches** a le même système : par titre, par échéance, par date de création ou de modification
  (les tâches à faire restent toujours avant les tâches faites).
- **Suppression en masse** : cocher plusieurs candidatures (ou « Select all ») et les supprimer en une fois.
- **Tâches** : chaque candidature a ses propres tâches, avec un titre, une date d'échéance et un état fait / pas fait.
  On les ajoute, modifie, coche et supprime depuis la page de la candidature, ou on les retrouve toutes sur la page **Tasks**.
- **Import CSV** : un bouton « Importer un CSV » sur les pages Candidatures et Tâches. Le fichier est vérifié
  dans le navigateur et un aperçu des lignes valides s'affiche ; rien n'est enregistré avant la confirmation.
  Après l'import, un résumé indique combien de lignes ont été importées et combien ont été ignorées
  (invalides, doublons, tâches sans candidature correspondante).
- **Messages clairs** : chaque formulaire affiche un message quand l'enregistrement réussit ou échoue.
- **Plusieurs langues** : interface en français et en anglais, avec un sélecteur de langue dans la barre de
  navigation et sur les pages de connexion. Au premier passage, la langue du navigateur est utilisée.
- **Données par utilisateur** : la Row Level Security de Supabase garantit qu'un utilisateur ne peut lire et
  modifier que ses propres lignes.

## Stack technique

| Couche | Technologie |
| --- | --- |
| Framework | [Next.js](https://nextjs.org) 16 (App Router, Server Components, Server Actions) |
| Interface | React 19, [Tailwind CSS](https://tailwindcss.com) 3, composants [shadcn/ui](https://ui.shadcn.com) (Radix UI), icônes lucide-react |
| Backend | [Supabase](https://supabase.com) : base Postgres, Auth, Row Level Security |
| Client Supabase | `@supabase/ssr` + `@supabase/supabase-js` (sessions par cookies) |
| Traductions | [`next-intl`](https://next-intl.dev) (langue mémorisée dans un cookie, URL inchangées) |
| Import CSV | [`papaparse`](https://www.papaparse.com) |
| Langage | TypeScript |
| Tests | [Vitest](https://vitest.dev) (tests unitaires de `lib/`) |

## Structure du projet

```
app/
  (tracker)/                 Pages réservées aux utilisateurs connectés, avec la barre de navigation
    dashboard/               Tableau de bord : indicateurs et graphiques
    applications/            Liste (tri + suppression en masse) et formulaire d'ajout
    applications/[id]/       Une candidature : modification, suppression, gestion de ses tâches
    tasks/                   Toutes les tâches, toutes candidatures confondues
    actions.ts               Server Actions : création, modification, suppression, import CSV
  auth/                      Connexion, inscription, mot de passe oublié (issus du starter)
  protected/                 Page post-connexion du starter, redirige vers /dashboard
  page.tsx                   La page d'accueil redirige vers /dashboard
components/                  Formulaires, listes et composants shadcn/ui (components/ui)
lib/
  supabase/                  Clients Supabase pour le serveur, le navigateur et le proxy
  tracker.ts                 Types partagés, statuts, formatage des dates
  stats.ts                   Calcul des indicateurs du tableau de bord
  sort.ts                    Lecture du tri dans l'URL (pages Candidatures et Tâches)
  csv-import.ts              Import CSV : lecture du fichier, vérification des lignes, doublons
  *.test.ts                  Tests unitaires (Vitest)
  auth-errors.ts             Traduction des erreurs renvoyées par Supabase Auth
i18n/
  config.ts                  Langues disponibles, langue par défaut, nom du cookie
  request.ts                 Choix de la langue à chaque requête (cookie, puis navigateur)
  actions.ts                 Enregistre la langue choisie dans le sélecteur
messages/
  fr.json, en.json           Tous les textes de l'interface, un fichier par langue
proxy.ts                     Rafraîchit la session et renvoie les visiteurs non connectés vers /auth/login
supabase/
  migrations/                Scripts SQL de mise en place de la base (à exécuter dans l'ordre)
  seed/                      Fichiers CSV d'exemple à importer
```

## Installation (à partir d'un clone)

### 1. Prérequis

- [Node.js](https://nodejs.org) 20.9 ou plus récent (22 LTS recommandé) et npm
- Un compte [Supabase](https://supabase.com) (gratuit)

### 2. Installer les dépendances

```bash
git clone <url-de-votre-repo> job-tracker
cd job-tracker
npm install
```

### 3. Créer un projet Supabase

Dans le [dashboard Supabase](https://supabase.com/dashboard), créez un nouveau projet et attendez la fin de son initialisation.

### 4. Renseigner les variables d'environnement

Copiez le fichier d'exemple :

```bash
cp .env.example .env.local
```

Puis complétez `.env.local` :

| Variable | Où la trouver |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → Data API → **Project URL** (de la forme `https://<project-ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Project Settings → API Keys → **Publishable key** (commence par `sb_publishable_`). Une ancienne clé **anon** fonctionne aussi. |

```env
NEXT_PUBLIC_SUPABASE_URL=https://votre-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_votre-cle
```

> [!WARNING]
> Utilisez la clé **publishable**, jamais la clé **secrète** (`sb_secret_…`). Les variables qui commencent par
> `NEXT_PUBLIC_` sont envoyées au navigateur, et Supabase y refuse les clés secrètes
> (« Forbidden use of secret API key in browser »). La clé secrète contourne toutes les règles de sécurité.

`.env.local` est ignoré par git : ne le commitez jamais.

### 5. Exécuter les migrations SQL

Le schéma de la base se trouve dans `supabase/migrations/`. Exécutez **tous les fichiers, dans l'ordre**, dans le SQL Editor de Supabase :

| Fichier | Rôle |
| --- | --- |
| `001_initial_schema.sql` | Crée les tables `applications` et `tasks` et leurs règles de Row Level Security |
| `002_grant_table_access.sql` | Donne accès aux tables aux utilisateurs connectés (nécessaire sur les projets Supabase récents, sinon erreur « permission denied for table … ») |
| `003_update_statuses_and_date_column.sql` | Ajoute les statuts `offered` / `withdrawn` et renomme la colonne de date en `application_date` |
| `004_applications_updated_at.sql` | Ajoute `updated_at`, mise à jour automatiquement par un trigger (utilisée par le tri « dernière modification ») |
| `005_tasks_updated_at.sql` | Même chose pour les tâches (tri « Modification » de la page Tâches). À exécuter après `004` |

Pour chaque fichier :

1. Dans votre projet, ouvrez **SQL Editor** → **New query**.
2. Collez **tout** le contenu du fichier.
3. Cliquez sur **Run** et vérifiez que le message **Success** s'affiche.

Pour vérifier le résultat, ouvrez **Table Editor** : `applications` et `tasks` doivent apparaître dans le schéma `public`.

> [!NOTE]
> N'exécutez chaque fichier qu'une seule fois. Relancer `001` échoue avec « relation already exists » :
> cela veut simplement dire qu'il a déjà été appliqué.

### 6. Vérifier les réglages d'authentification

Supabase envoie un e-mail de confirmation à chaque inscription. Dans **Authentication → URL Configuration**,
vérifiez que la **Site URL** est `http://localhost:3000` en développement local, pour que le lien de cet e-mail
ramène vers votre application locale.

### 7. Lancer l'application

```bash
npm run dev
```

Ouvrez [http://localhost:3000/auth/sign-up](http://localhost:3000/auth/sign-up), créez un compte,
confirmez-le depuis l'e-mail reçu, puis connectez-vous. Vous arrivez sur le **tableau de bord**.

## Langues et traductions

L'interface est disponible en **français** (langue par défaut) et en **anglais**. La langue est choisie ainsi :

1. celle sélectionnée dans le sélecteur de langue (mémorisée un an dans le cookie `NEXT_LOCALE`) ;
2. sinon, la langue préférée du navigateur ;
3. sinon, le français.

Tous les textes se trouvent dans `messages/fr.json` et `messages/en.json`, regroupés par écran
(`applications`, `tasks`, `dashboard`, `auth`…). Les messages utilisent le format ICU, par exemple
`{count, plural, one {# candidature supprimée} other {# candidatures supprimées}}` pour les pluriels.

Ce qui n'est **pas** traduit, volontairement : les valeurs enregistrées en base (statuts `applied`, `offered`…)
et le contenu saisi par les utilisateurs.

### Ajouter une langue

1. Copiez `messages/en.json` vers `messages/<code>.json` (par exemple `messages/es.json`) et traduisez les valeurs,
   sans toucher aux clés ni aux variables entre accolades (`{count}`, `{company}`…).
2. Dans `i18n/config.ts`, ajoutez le code dans `locales` et son nom dans `localeNames` :
   ```ts
   export const locales = ["fr", "en", "es"] as const;
   export const localeNames = { fr: "Français", en: "English", es: "Español" };
   ```
3. Redémarrez `npm run dev`. La langue apparaît dans le sélecteur.

Les deux fichiers doivent avoir exactement les mêmes clés : une clé manquante s'affiche telle quelle
(par exemple `applications.title`) et une erreur apparaît dans la console.

## Importer des données

Sur la page **Candidatures** ou **Tâches**, cliquez sur **Importer un CSV** et choisissez un fichier `.csv`
(2 Mo et 500 lignes maximum, avec une ligne d'en-tête). Les noms de colonnes restent en anglais.

**Candidatures** — colonnes : `company`, `position`, `status` (obligatoires ; `status` parmi `applied`,
`interviewing`, `offered`, `rejected`, `withdrawn`), `application_date` (`AAAA-MM-JJ`, facultative), `notes`.

**Tâches** — colonnes : `company` et `position` (obligatoires, pour retrouver la candidature, qui doit déjà exister),
`title` (obligatoire), `due_date` (`AAAA-MM-JJ`, facultative), `done` (`true`/`false`, `yes`/`no` ou `1`/`0` ; vide = pas fait).

Déroulement :

1. Le fichier est lu et vérifié **dans le navigateur** : un aperçu montre les lignes valides, et les lignes rejetées
   sont listées avec leur numéro et la raison. Rien n'est encore enregistré.
2. Sur **Importer N lignes**, le serveur revérifie chaque ligne, ignore les doublons et, pour les tâches,
   celles dont la candidature est introuvable, puis enregistre le reste.
3. Un résumé indique le nombre de lignes importées et ignorées, avec le détail.

Doublons : une candidature avec la même entreprise, le même poste et la même date ; une tâche avec la même
candidature, le même titre et la même échéance (majuscules et espaces en trop ignorés). Réimporter le même
fichier n'ajoute donc rien.

Fichiers d'exemple : [`supabase/seed/applications_sample.csv`](supabase/seed/applications_sample.csv) et
[`supabase/seed/tasks_sample.csv`](supabase/seed/tasks_sample.csv). Importez d'abord les candidatures, puis les tâches.

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Lance le serveur de développement sur http://localhost:3000 |
| `npm run build` | Compile l'application pour la production |
| `npm start` | Lance la version compilée |
| `npm run lint` | Lance ESLint |
| `npm test` | Lance les tests unitaires (Vitest) une fois |
| `npm run test:watch` | Relance les tests à chaque modification |

## Tests

Les tests unitaires ([Vitest](https://vitest.dev)) couvrent la logique pure, sans navigateur ni base de données :

| Fichier | Ce qui est testé |
| --- | --- |
| `lib/stats.test.ts` | Indicateurs du tableau de bord : comptes par statut, taux de réponse, semaines, tâches en retard / à venir |
| `lib/sort.test.ts` | Lecture du tri dans l'URL et inversion du sens au second clic |
| `lib/csv-import.test.ts` | Import de candidatures : lecture d'une ligne, vérification (champs obligatoires, statut, date), doublons |
| `lib/csv-import-tasks.test.ts` | Import de tâches : lecture d'une ligne, vérification (champs, date, `done`), doublons |
| `lib/csv-import-file.test.ts` | Lecture du texte CSV (en-têtes, guillemets, lignes vides), colonnes manquantes, tri des lignes valides / rejetées |

Les tests sont à côté du code testé (`lib/<nom>.test.ts`).

## Dépannage

| Message | Cause et solution |
| --- | --- |
| `Could not find the table 'public.applications' in the schema cache` | Les migrations n'ont pas été exécutées, ou l'ont été dans un autre projet Supabase. Vérifiez l'identifiant du projet dans l'URL et exécutez-les dans ce projet. |
| `permission denied for table applications` | La migration `002_grant_table_access.sql` manque. Exécutez-la. |
| `column applications.updated_at does not exist` (lors du tri par modification) | Exécutez la migration `004_applications_updated_at.sql`. |
| `column tasks.updated_at does not exist` (tri « Modification » des tâches) | Exécutez la migration `005_tasks_updated_at.sql`. |
| `Forbidden use of secret API key in browser` | `.env.local` contient la clé secrète. Remplacez-la par la clé publishable et relancez `npm run dev`. |
| Un texte s'affiche sous la forme `section.cle` | La clé manque dans `messages/<langue>.json`. Ajoutez-la. |
| Les modifications de `.env.local` sont sans effet | Relancez `npm run dev` : les variables d'environnement ne sont lues qu'au démarrage. |
