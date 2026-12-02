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
- **Import CSV ou Excel** : importer un fichier `.csv` ou `.xlsx` de candidatures ou de tâches depuis la page **Import**.
  Chaque ligne est vérifiée d'abord : si une seule ligne est invalide, rien n'est importé et les erreurs sont listées
  avec leur numéro de ligne.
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
| Import de fichiers | [`papaparse`](https://www.papaparse.com) (CSV) et [`read-excel-file`](https://www.npmjs.com/package/read-excel-file) (`.xlsx`) |
| Langage | TypeScript |

## Structure du projet

```
app/
  (tracker)/                 Pages réservées aux utilisateurs connectés, avec la barre de navigation
    dashboard/               Tableau de bord : indicateurs et graphiques
    applications/            Liste (tri + suppression en masse) et formulaire d'ajout
    applications/[id]/       Une candidature : modification, suppression, gestion de ses tâches
    tasks/                   Toutes les tâches, toutes candidatures confondues
    import/                  Import CSV / Excel
    actions.ts               Server Actions : création, modification, suppression, import
  auth/                      Connexion, inscription, mot de passe oublié (issus du starter)
  protected/                 Page post-connexion du starter, redirige vers /dashboard
  page.tsx                   La page d'accueil redirige vers /dashboard
components/                  Formulaires, listes et composants shadcn/ui (components/ui)
lib/
  supabase/                  Clients Supabase pour le serveur, le navigateur et le proxy
  tracker.ts                 Types partagés, statuts, formatage des dates
  import.ts                  Lecture et vérification des fichiers CSV / Excel
  stats.ts                   Calcul des indicateurs du tableau de bord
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
(`applications`, `tasks`, `import`, `auth`…). Les messages utilisent le format ICU, par exemple
`{count, plural, one {# tâche importée} other {# tâches importées}}` pour les pluriels.

Ce qui n'est **pas** traduit, volontairement : les valeurs enregistrées en base (statuts `applied`, `offered`…),
les noms de colonnes des fichiers d'import, et le contenu saisi par les utilisateurs.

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

Sur la page **Import**, importez un fichier `.csv` ou `.xlsx` (première feuille uniquement, 2 Mo et 500 lignes maximum) avec une ligne d'en-tête.

**Candidatures** — colonnes : `company` (obligatoire), `position` (obligatoire), `status` (vide = `applied`),
`application_date` (`AAAA-MM-JJ`), `notes`.

**Tâches** — colonnes : `company` et `position` (obligatoires, utilisées ensemble pour retrouver la candidature
correspondante, qui doit déjà exister), `title` (obligatoire), `due_date` (`AAAA-MM-JJ`), `done` (`true`/`false`,
`yes`/`no` ou `1`/`0` ; vide = pas fait).

Fichiers d'exemple : [`supabase/seed/applications_sample.csv`](supabase/seed/applications_sample.csv) et
[`supabase/seed/tasks_sample.csv`](supabase/seed/tasks_sample.csv). Importez d'abord les candidatures, puis les tâches.

L'import ne détecte pas les doublons : importer deux fois le même fichier crée les lignes deux fois.

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Lance le serveur de développement sur http://localhost:3000 |
| `npm run build` | Compile l'application pour la production |
| `npm start` | Lance la version compilée |
| `npm run lint` | Lance ESLint |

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
