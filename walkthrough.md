# 🛠️ Walkthrough — Burning Heart

> Journal des étapes d'implémentation, lot par lot (cf. [`plan.md`](plan.md)).

---

## LOT 0 — Bugs critiques & dette technique

### 0.1 Permissions & navigation ✅

**Objectif** : unifier le contrôle d'accès admin par rôle et corriger les incohérences/bugs de navigation.

**Modifications**

1. **Renommage `middleware.ts` → `proxy.ts`** (Frontend)
   - Convention Next.js 16 : le fichier `middleware.ts` devient `proxy.ts`, la fonction `middleware()` devient `proxy()` et l'export `config` devient `proxyConfig`.
   - `Frontend/middleware.ts` supprimé ; `Frontend/proxy.ts` créé.
   - Aucune autre référence à `middleware` dans le code (vérifié).

2. **Source unique de permissions** (`Frontend/lib/permissions.ts`)
   - La matrice `ADMIN_PAGE_PERMISSIONS` y est désormais l'unique source de vérité.
   - `proxy.ts` importe `hasAccessToPage` + `UserRole` depuis `@/lib/permissions` (plus de duplication de matrice côté middleware).
   - `hasAccessToPage` : le rôle `admin` a un accès total (court-circuit `return true`).
   - Matrice appliquée :
     - `admin` → tout l'espace admin.
     - `editeur` → `/admin`, `/admin/blog`, `/admin/categories`, `/admin/events`, `/admin/files`, `/admin/contact`, `/admin/team`, `/admin/pointage`, `/admin/profile`.
     - `membre` → `/admin`, `/admin/team`, `/admin/profile`.
   - Corrige les bugs : `membre` n'a plus plus de droits qu'`editeur` ; `/admin/files`, `/admin/abonnes`, `/admin/identities` ne redirigent plus pour l'admin.

3. **Correction de lien cassé** `/admin/profil` → `/admin/profile`
   - `Frontend/components/header.tsx`
   - `Frontend/components/admin/header.tsx`

**Vérification**
- `npx tsc --noEmit` : aucune erreur sur les fichiers modifiés (`proxy.ts`, `lib/permissions.ts`, les deux headers).
- 5 erreurs TS préexistantes restantes (pages `blog`/`events`) — hors périmètre, traitées au goal 0.2.
- `eslint` non installé côté Frontend (absent des `devDependencies`) — à ajouter (suivi en 0.2 / Lot 4).

### 0.2 Configuration build ✅ (partiel)

**Objectif** : durcir la config build et préparer le SEO.

**Modifications**

1. **Correction des 5 erreurs TS préexistantes** (pour pouvoir retirer `ignoreBuildErrors`) :
   - `app/blog/page.tsx` : suppression de l'interface locale `BlogPost`, usage du type partagé `Blog` ; garde optionnelle sur `post.extrait` dans le filtre de recherche.
   - `app/events/[slug]/page.tsx` : suppression de l'interface locale `EventDetails`, usage du type partagé `Evenement` (corrige l'incompatibilité `statut` et `slug`).
   - `app/events/page.tsx` : `totalPages` calculé (`Math.ceil(total / pageSize)`), car absent de `GetAllEventsResponse`.

2. **`next.config.mjs`** : retrait de `typescript.ignoreBuildErrors: true`.

3. **`app/layout.tsx`** : ajout de `metadataBase` (`NEXT_PUBLIC_SITE_URL` avec fallback `https://burningheartihs.org`).

**Différé**
- Réactivation de l'optimisation d'images (`images.unoptimized` → `remotePatterns`) : repoussée au **Lot 2.4** (nombreux `next/image` distants → risque runtime ; nécessite host/port de dev + test visuel). Un commentaire `NOTE (Lot 2.4)` est laissé dans `next.config.mjs`.

**Vérification**
- `npx tsc --noEmit` : **0 erreur**.
- `npm run build` : **succès** (route table complète ; `ƒ Proxy (Middleware)` confirme la prise en compte de `proxy.ts` par Next.js 16).

### 0.3 Auth httpOnly + notifications ✅

**Objectif** : sécuriser l'authentification (token hors du JS) et retirer les placeholders.

**Diagnostic initial**
- `cookie-parser` était installé mais **non monté** dans `app.js` → `req.cookies` indéfini ; l'auth reposait en réalité uniquement sur le header `Authorization: Bearer` (token du `localStorage`).
- Le front écrasait le cookie httpOnly du backend par un cookie JS (`js-cookie`) — faille XSS.
- `secure: true` en dur sur les cookies → cookie rejeté en dev (http).

**Backend**
- `app.js` : montage de `cookie-parser` (`app.use(cookieParser())`).
- `config/env.js` : export de `COOKIE_DOMAIN`.
- `utils/user.utils.js` : helper `getAuthCookieOptions()` (httpOnly, `secure` en prod uniquement, `sameSite=lax`, `path=/`, `domain` si `COOKIE_DOMAIN`, `maxAge` 7 j optionnel).
- `controllers/auth.controller.js` :
  - `login` : pose le cookie via le helper ; ne renvoie plus le token dans le corps JSON.
  - `register` : **suppression du `res.cookie`** (endpoint admin → ne doit pas écraser la session de l'admin appelant) ; ne renvoie plus le token.
  - `logout` : `clearCookie` avec les mêmes options.

**Frontend**
- `lib/axios.ts` : suppression de l'intercepteur qui injectait le Bearer depuis `localStorage` (cookie + `withCredentials` suffisent).
- `actions/auth.ts` : `login` ne stocke plus que le profil (`user`) ; `logout` nettoie `user` ; `getProfile` sans header manuel ; retrait de `js-cookie` et `getAuthHeaders`.
- `lib/auth.ts` : suppression de `getAuthHeaders`.
- `hooks/useAuth.ts` : validation de session via `/api/auth/profile` (cookie), persistance du profil, nettoyage si échec.
- `types/user.ts` : `AuthResponse.data.token` rendu optionnel.
- `proxy.ts` : inchangé — lit le cookie côté serveur et relaie le Bearer à `/api/auth/profile`.

**Notifications**
- `components/admin/header.tsx` : badge factice « 3 » → `0` + état vide « Aucune notification ».

**⚠️ À faire avant prod / à tester**
- Tester le flux réel : connexion, accès `/admin`, refresh, déconnexion.
- En **production**, définir `COOKIE_DOMAIN=.burningheartihs.org` (cookie partagé entre `burningheartihs.org` et `api.burningheartihs.org`, lisible par `proxy.ts`). En dev, laisser vide (host-only `localhost`).
- `js-cookie` / `@types/js-cookie` désormais inutilisés (nettoyage possible au Lot 4).

**Vérification**
- Front : `npx tsc --noEmit` → 0 erreur ; `npm run build` → succès.
- Back : `node --check` OK sur `app.js`, `config/env.js`, `utils/user.utils.js`, `controllers/auth.controller.js`.

### 0.4 Qualité backend ✅ (partiel)

**Modifications**
- `app.js` : montage de **Helmet** avec une config adaptée à l'API :
  - `contentSecurityPolicy: false` (évite de casser l'UI Swagger `/api-docs`).
  - `crossOriginResourcePolicy: { policy: "cross-origin" }` (autorise le front, autre sous-domaine, à charger les fichiers de `/uploads`).
  - `crossOriginEmbedderPolicy: false`.

**Constats / vérifications**
- `syncModels()` : `db.sync({ alter: false })` → **non destructif** (OK).
- `upload.middleware.js` : Multer **sans limite de taille ni filtre de type** ; `bodyParser` à 1024 Mo → **décision requise** sur les tailles/types max (traité avec le module Fichiers / Lot 4).
- Audit fin de la gestion d'erreurs des contrôleurs : reporté (non bloquant ; `errorMiddleware` global + `try/catch` déjà en place).

**Vérification** : `node --check app.js` → OK.

---

## LOT 0 — Bilan

Lot 0 traité (0.1 → 0.4). Restes connus, non bloquants : optimisation d'images (→ Lot 2.4), témoignages statiques (→ Lot 3.2), limites d'upload (décision), audit fin des contrôleurs. Prochaine étape : **Lot 1 — Responsivité**.

---

## LOT 1 — Responsivité

### 1.1 Admin — sidebar drawer + layout ✅

**Objectif** : rendre l'espace admin réellement responsive (la sidebar restait visible et rognait l'écran sur mobile).

**Modifications**
- `components/admin/sidebar.tsx` : réécriture en **drawer piloté CSS** (SSR-safe, sans hook de breakpoint).
  - Props `collapsed` / `onToggleCollapse` (desktop) et `mobileOpen` / `onMobileClose` (mobile).
  - `<lg` : `position: fixed`, `w-64`, masqué via `-translate-x-full`, ouvert via `translate-x-0` + **backdrop** `lg:hidden` + bouton **X**.
  - `≥lg` : `lg:static`, largeur `lg:w-64` ↔ `lg:w-16` (collapse via chevron) ; libellés masqués en mode réduit (`lg:hidden`), icônes `shrink-0`, `title` au survol.
  - Fermeture du drawer au clic sur un lien (`onMobileClose`).
- `app/admin/layout.tsx` : deux états distincts (`collapsed`, `mobileOpen`), `overflow-hidden` sur le conteneur, `main` en `overflow-y-auto p-4 md:p-6`.
- `components/admin/header.tsx` : prop `onOpenSidebar` ; bouton menu `lg:hidden` (au lieu de `md:hidden`) avec `aria-label`.

**Vérification** : `tsc --noEmit` → 0 erreur ; `npm run build` → succès.

### 1.1 Admin — tableaux & dashboard ✅ (structurel)

- **Tableaux** : le primitif `components/ui/table.tsx` enveloppe déjà dans `overflow-x-auto` ; les 8 pages liste utilisent ce composant → défilement horizontal mobile déjà assuré. (Variante « cartes » mobile = enhancement optionnel.)
- **Dashboard** (`app/admin/page.tsx`) : grille stats déjà adaptive ; en-tête d'actions rendu responsive (`flex-col` empilé sur mobile → `sm:flex-row`, titre `text-2xl sm:text-3xl`, boutons `flex-wrap`).
- **En-têtes de pages** : motif responsive (`flex-col` empilé sur mobile → `sm:flex-row sm:items-center sm:justify-between`, titre `text-2xl sm:text-3xl`) appliqué aux 7 pages admin avec boutons d'action : blog, events, newsletter, team, users, identities, contact.

**Vérification** : `tsc --noEmit` → 0 erreur ; `npm run build` → succès.

### 1.1 Admin — formulaires & modales ✅

- **Grilles de formulaires** : audit des pages new/edit → déjà majoritairement responsives (`grid-cols-1 lg:grid-cols-3`, `md:grid-cols-2`). Corrigé les 2 grilles `grid-cols-2` fixes (champs Heure début/fin) dans `events/new` et `events/edit` → `grid-cols-1 sm:grid-cols-2`.
- **Modales utilisateur** (`add-user-modal`, `edit-user-modal`) : le layout label-gauche `grid-cols-4` s'empile désormais sur mobile (`grid-cols-1 sm:grid-cols-4`, labels `sm:text-right`).
- **Reste (optionnel)** : variantes « cartes » de tableaux sur très petit écran (non bloquant, tables déjà scrollables).

**Vérification** : `tsc --noEmit` → 0 erreur ; `npm run build` → succès.

**Bilan 1.1** : responsivité de l'espace admin traitée (sidebar drawer, layout, tables, dashboard, en-têtes, formulaires, modales). Prochaine étape : **Lot 1.2 — Public**.

### 1.1 Admin — correctifs après tests mobile ✅

Suite aux retours (captures) de test sur téléphone :
- **« Utilisateurs récents » / « Articles récents »** (`components/admin/recent-users.tsx`, `recent-posts.tsx`) : débordement corrigé — bloc gauche `min-w-0 flex-1` + `truncate` (nom/email/titre), bloc droit `shrink-0 flex-col items-end`, date au format court `toLocaleDateString("fr-FR")`.
- **Recherche fiches d'identité** : la rangée de filtres utilisait `items-end` (largeur réduite sur mobile) → `flex-col gap-4 md:flex-row md:items-end` + champ `w-full md:flex-1`.
- **Filtres de statut** (newsletter, événements) : `SelectTrigger` passait `w-[150px]` fixe → `w-full sm:w-[180px]` (pleine largeur sur mobile ; conteneur events `w-full sm:w-auto`).
- **Débordement création newsletter** : groupe de boutons `flex gap-2` (avec `min-w-[200px]`) → `flex-col gap-2 sm:flex-row`, boutons `w-full sm:w-auto` (supprime le scroll horizontal de page).
- **Débordement création/édition événement** : en-tête `flex items-center justify-between` non responsive → `flex-col gap-4 sm:flex-row…`, boutons d'action empilés `w-full sm:w-auto`, titre `text-2xl sm:text-3xl`.
- **Visualisation d'article** (`/admin/blog/view/[id]`) : en-tête (titre + badge + Modifier/Supprimer) rendu responsive (`flex-col sm:flex-row`, titre `truncate min-w-0`, boutons `flex-wrap`) ; contenu HTML protégé contre le débordement (`break-words`, images `max-w-full`, `pre`/`table` scrollables).

**Vérification** : `tsc --noEmit` → 0 erreur ; `npm run build` → succès.

### 3.6 Boîte d'envoi admin (Contact) ✅

Décision : **boîte d'envoi admin** avec **envoi réel** (Nodemailer).

**Backend**
- `models/messageEnvoye.model.js` : `MessageEnvoye` (destinataireEmail, destinataireNom, sujet, message, statut `envoye`/`echec`, erreur, envoyePar, timestamps ; table `messagesEnvoyes`).
- `models/index.model.js` : import + association `belongsTo Utilisateur (as expediteur)` + export.
- `utils/email.template.js` : nouveau `messageAdminTemplate(nom, sujet, message)` (branding existant).
- `controllers/messageEnvoye.controller.js` : `envoyerMessage` (valide, envoie via transporter, enregistre `envoye` ; en cas d'échec enregistre `echec` + erreur et renvoie 502), `getMessagesEnvoyes`, `getMessageEnvoyeById`, `deleteMessageEnvoye`.
- `routes/messageEnvoye.route.js` + montage `app.use("/api/messages", …)` ; accès `admin`+`editeur` (DELETE `admin`) ; Swagger inline (scanné via `./routes/*.js`).

**Frontend**
- `types/user.ts` : `MessageEnvoye`, `GetMessagesEnvoyesResponse`, `EnvoyerMessagePayload`.
- `actions/message.ts` : `envoyerMessage`, `getMessagesEnvoyes`, `getMessageEnvoye`, `deleteMessageEnvoye`.
- `app/admin/contact/new/page.tsx` : formulaire de composition (destinataire, sujet, message) + envoi + états chargement/erreur/succès → redirige vers `/sent`.
- `app/admin/contact/sent/page.tsx` : liste (table scrollable), badge statut, dialog de lecture, suppression (réutilise `DeleteConfirmationModal`).
- `app/admin/contact/page.tsx` : boutons « Messages envoyés » (`/sent`) et « Écrire un nouveau message » (`/new`) ajoutés à l'en-tête (groupe responsive).
- Accès : `/admin/contact/*` couvert par la matrice (`admin`, `editeur`).

**Vérification** : Front `tsc` → 0 erreur, `build` → succès ; Back `node --check` OK sur tous les fichiers.
**À tester en runtime** : envoi réel d'un email + apparition dans « Messages envoyés ».

### 1.1 Admin — pages de visualisation/détail ✅

Passe groupée (même motif d'en-tête débordant que `blog/view`) :
- **En-têtes rendus responsive** (`flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`, groupe gauche `min-w-0`, titre `truncate text-2xl sm:text-3xl`, bouton d'action `w-full sm:w-auto`, back `shrink-0`) : `identities/view/[id]`, `team/[id]/view`, `users/[id]`, `newsletter/view/[id]`, `contact/view/[id]`, `files/view/[id]`.
- Déjà responsives (non touchées) : `events/view/[id]`, `abonnes/view/[id]`.
- **Contenu HTML protégé** du débordement (`break-words`, `[&_img]:max-w-full`, `pre`/`table` scrollables) : `blog/view`, `events/view`, `newsletter/view`.

**Vérification** : `tsc --noEmit` → 0 erreur ; `npm run build` → succès.

**Bilan 1.1** : responsivité de l'admin complète (navigation, layout, tableaux, dashboard, en-têtes liste, formulaires, modales, pages détail). Prochaine étape : **Lot 1.2 — Public**.

### 1.2 Public — audit & correctifs structurels ✅ (partiel)

**Audit** des motifs à risque (grilles fixes sans préfixe responsive, flex non-wrap, hauteurs/largeurs figées) sur les pages publiques → site déjà majoritairement mobile-first ; peu d'écarts.

**Corrigé**
- **Home** (`app/page.tsx`) : hero `h-[100vh]` → `min-h-[100svh]` (évite le saut de barre d'URL mobile et le clipping du contenu).
- **Connexion** (`/connexion`, `/connexion/reset`, `/connexion/reset-request`) : wrapper `flex h-screen …` → `min-h-[100svh]` (la carte n'est plus coupée si elle dépasse la hauteur de l'écran).

**Sans risque (laissé tel quel)** : `min-w-[200px]`/`min-w-[220px]` des boutons « Charger plus » (< 360 px) ; `grid-cols-2` de métadonnées `text-xs` sur `/files` (libellés courts).

**Reste (passe visuelle)** : vérification fine au navigateur (360→1440) — carte Google Maps, grille contact, carrousel témoignages, a11y tactile.

**Vérification** : `tsc --noEmit` → 0 erreur ; `npm run build` → succès.

---

## LOT 3 — Nouvelles fonctionnalités

### 3.1 Pointage — Backend ✅

**Modèles**
- `models/profilPointage.model.js` : `ProfilPointage` (nomComplet, fonction, `source` systeme/manuel, idUtilisateur FK nullable, actif). Table `profilsPointage`.
- `models/pointage.model.js` : `Pointage` (idProfil FK, date, heureDebut, heureFin nullable, `dureeMinutes` calculée par hook `beforeSave` — uniquement si début+fin et fin>début, sinon pointage simple, note, createdBy). Table `pointages`.
- `models/index.model.js` : associations (`profil`/`pointages` CASCADE, `utilisateur`, `createur`) + exports.

**Helpers & PDF**
- `utils/pointage.utils.js` : `getPeriodeRange(periode, anchor)` (hebdo ISO lun–dim / mensuel / annuel, fuseau **UTC+2**), `formatDuree`, `formatPeriodeLabel`.
- `utils/pointage-pdf.js` : `generatePointagePdf(stream, data)` (pdfkit, branding crimson, résumé + table avec en-tête/zébrage + pagination).

**Contrôleur** `controllers/pointage.controller.js`
- Profils : `getProfils`, `createProfil` (manuel ou depuis utilisateur système, anti-doublon), `updateProfil`, `deleteProfil`.
- Sessions : `getPointages` (filtres profil/période/dates), `createPointage`, `updatePointage` (**clôture a posteriori**), `deletePointage`.
- Stats : `getStats` (profils actifs, présences, temps cumulé, graphique top 10, récap) — agrégation JS.
- Export : `exportPdf` (scope `global`/`individuel`, stream PDF en réponse).

**Route & montage**
- `routes/pointage.route.js` : garde `authenticationJWT` + `authorizeRoles("admin","editeur")` ; routes spécifiques (`/profils`, `/stats`, `/export`) avant `/:id` ; Swagger inline.
- `app.js` : `app.use("/api/pointages", pointageRouter)`.

**Vérification** : `node --check` OK sur tous les fichiers. Table créée par `syncModels` au démarrage.

### 3.1 Pointage — Frontend ✅

- `types/user.ts` : `ProfilPointage`, `Pointage`, `PointageStatsResponse`, payloads, `PointagePeriode`.
- `actions/pointage.ts` : profils (get/create/delete), pointages (get/create/update/delete), `getPointageStats`, `getPointageExportUrl` (ouverture nouvel onglet, cookie httpOnly envoyé automatiquement).
- `app/admin/pointage/page.tsx` :
  - En-tête responsive + **filtre période** (hebdo/mensuel/annuel) + **export global** (PDF).
  - Cartes stats (profils actifs, présences, temps cumulé).
  - **Graphique `Bar`** (chart.js, profils les plus actifs en heures) + **tableau récapitulatif** (export PDF **individuel** par ligne).
  - **Saisie d'une présence** : sélecteur de profil + dialog d'ajout de profil (manuel ou depuis un utilisateur système, persistant), date, heure début, heure fin optionnelle (sinon « pointage simple »), note.
  - **Liste des présences** de la période : édition (clôture a posteriori via dialog) + suppression (`DeleteConfirmationModal`).
- `components/admin/sidebar.tsx` : entrée « Pointage » (icône `Timer`), visible pour `admin`/`editeur` via la matrice.

**Vérification** : `tsc --noEmit` → 0 erreur ; `npm run build` → succès.
**À tester en runtime** : créer un profil (manuel + système), saisir des présences (avec/sans heure de fin), vérifier stats + graphique + récap par période, clôture a posteriori, exports PDF global et individuel.

---

## LOT 2 — SEO

### 2.1 Fondations techniques ✅

- `app/sitemap.ts` : sitemap **dynamique** — pages statiques publiques + blogs publiés + événements publiés + fichiers publics (fetch API server-side, `revalidate: 3600`, échec → liste vide non bloquante). Basé sur `NEXT_PUBLIC_SITE_URL` (fallback `https://burningheartihs.org`).
- `app/robots.ts` : `allow /`, **`disallow /admin` et `/connexion`**, référence du `sitemap.xml`.
- `app/manifest.ts` : PWA légère (nom, description, `start_url`, `display standalone`, `theme_color #8B1538`, icônes `logon.png`).

**Vérification** : `npm run build` génère `sitemap.xml`, `robots.txt`, `manifest.webmanifest` ; `tsc` → 0 erreur.

### 2.2 Métadonnées par page (1/2) ✅

- **Pages serveur** `a-propos`, `services`, `don` : métadonnées enrichies (`title`, `description`, `alternates.canonical`, `openGraph`) typées `Metadata`.
- **Home** : convertie en wrapper **Server Component** (`app/page.tsx`) + contenu client déplacé dans `app/home-client.tsx`. Le wrapper expose `metadata` (title/description/canonical/OG) **et** un **JSON-LD `NGO`/Organization** (nom, logo, adresse Bukavu, contacts, réseaux sociaux).

**Vérification** : `tsc` → 0 erreur ; `npm run build` → home en statique avec métadonnées.
### 2.2 / 2.3 — Pages détail & JSON-LD ✅

- **`events/[slug]`** : converti en wrapper serveur (`page.tsx` + `event-detail-client.tsx` recevant `slug` en prop) avec `generateMetadata` (title/description/canonical/OG/Twitter) **et JSON-LD `Event`** (dates, lieu, organisateur, image).
- **`files/[slug]`** : wrapper serveur (`page.tsx` + `file-detail-client.tsx`) avec `generateMetadata`.
- **`blog/[slug]`** : ajout du **JSON-LD `Article`** (headline, image, dates, auteur, publisher) au wrapper serveur existant.
- **Organization/`NGO`** : déjà sur la home (2.2).

**Vérification** : `tsc` → 0 erreur ; `npm run build` → succès.
### 2.2 — Pages liste en wrappers serveur ✅

Les pages publiques restées `"use client"` sont passées en wrappers serveur (contenu déplacé dans `*-client.tsx`, `page.tsx` serveur exposant `metadata`) :
- `/blog` → `blog-list-client.tsx` · `/events` → `events-list-client.tsx` · `/files` → `files-list-client.tsx` · `/contact` → `contact-client.tsx` · `/identity` → `identity-client.tsx`.
- Chaque wrapper : `title`, `description`, `alternates.canonical`, `openGraph`.

**Vérification** : `tsc` → 0 erreur ; `npm run build` → succès (pages en statique avec métadonnées).

### 2.3 — Image OpenGraph par défaut ✅

- `app/opengraph-image.tsx` : image **générée** via `next/og` (`ImageResponse`, 1200×630, dégradé crimson + « Burning Heart / Pèlerins avec le Christ »). Légère (générée, pas de gros JPG) et héritée par toutes les pages.
- Les pages détail blog/événement conservent leur propre image OG (via `generateMetadata`).

**Vérification** : `npm run build` génère la route `/opengraph-image` (statique) ; `tsc` → 0 erreur.

### 2.4 — Optimisation des images ✅

- `next.config.mjs` : retrait de `images.unoptimized`, ajout des `remotePatterns` :
  - prod : `https://api.burningheartihs.org`, `https://burningheartihs.org`
  - dev : `http://localhost:5500`, `http://127.0.0.1:5500` (valeur de `NEXT_PUBLIC_API_URL`)
- Les `next/image` distants (blog, événements) sont désormais optimisés ; le hero garde `priority`.
- Polices `next/font` : `display: swap` par défaut → OK.

**Vérification** : `npm run build` → succès.
**À tester en runtime** : affichage des images distantes (blog/événements) en dev **et** prod ; Lighthouse ≥ 90 sur le site lancé.
**Reste (optionnel)** : `BreadcrumbList` JSON-LD ; passe a11y (alt systématiques, hiérarchie h1).

---

## LOT 3.2 — Témoignages dynamiques

### Backend ✅

- `models/temoignage.model.js` : `Temoignage` (auteur, fonction, contenu, photo, `statut` brouillon/publié, `ordre`, createdBy). Table `temoignages`.
- `models/index.model.js` : association `belongsTo Utilisateur (as createur)` + export.
- `controllers/temoignage.controller.js` : `getTemoignagesPublic` (publiés, triés par `ordre`), `getTemoignages` (admin), `getTemoignageById`, `createTemoignage`, `updateTemoignage`, `deleteTemoignage` (upload photo via champ `image`).
- `routes/temoignage.route.js` : `GET /public` (public) ; `GET /`, `POST /`, `GET/PUT/DELETE /:id` (admin+editeur, upload `image` + `normalizeUploadPaths`) ; Swagger inline ; montage `app.use("/api/temoignages", …)`.

**Vérification** : `node --check` OK sur tous les fichiers. Table créée par `syncModels`.

### Frontend — Admin ✅

- `types/user.ts` : `Temoignage`, `GetTemoignagesResponse`, `TemoignageStatut`.
- `actions/temoignage.ts` : `getTemoignagesPublic`, `getTemoignages`, `createTemoignage`/`updateTemoignage` (FormData + photo), `deleteTemoignage`.
- `app/admin/temoignages/page.tsx` : liste (avatar, extrait, badge statut, ordre) + dialog création/édition (auteur, fonction, contenu, statut, ordre, photo) + suppression (`DeleteConfirmationModal`).
- `lib/permissions.ts` : `/admin/temoignages` ajouté pour `editeur` (admin via wildcard).
- `components/admin/sidebar.tsx` : entrée « Témoignages » (icône `Quote`).

**Vérification** : `tsc` → 0 erreur ; `npm run build` → succès.

### Frontend — Carrousel home ✅

- `components/sections/testimonials.tsx` : section « Témoignages » dynamique — fetch `getTemoignagesPublic`, **carrousel** shadcn (`Carousel`/embla, `loop` si > 1), carte crimson (photo/initiales, citation, auteur, fonction), flèches centrées. **Masquée** s'il n'y a aucun témoignage publié ; skeleton au chargement.
- `app/home-client.tsx` : remplacement de la section statique (Samuel Diambu codé en dur + flèches inertes) par `<TestimonialsSection />` ; nettoyage des imports `ChevronLeft/Right` devenus inutiles.

**Vérification** : `tsc` → 0 erreur ; `npm run build` → succès.
**Bilan 3.2** : témoignages dynamiques complets (backend CRUD + admin + carrousel public). **À tester en runtime** : créer un témoignage publié → vérifier l'apparition dans le carrousel de la home.

---

## LOT 3.3 — Don (manuel + formulaire d'intention)

### Backend ✅

- `models/don.model.js` : `Don` (nom, email, montant `DECIMAL`, devise, `moyen` carte/virement/mobile, message, `statut` annonce/confirme). Table `dons`.
- `utils/email.template.js` : `donThankYouTemplate` (remerciement donateur) + `donIntentionAdminTemplate` (notification admin), via un wrapper de carte commun.
- `controllers/don.controller.js` : `createDon` (public, valide, crée l'intention, **envoie 2 emails** non bloquants : admin + donateur), `getDons`, `getDonById`, `updateDonStatut` (annonce/confirme), `deleteDon`.
- `routes/don.route.js` : `POST /` public ; `GET /`, `GET/PATCH /:id` (admin+editeur) ; `DELETE /:id` (admin) ; Swagger inline ; montage `app.use("/api/dons", …)`.

**Vérification** : `node --check` OK sur tous les fichiers. Table créée par `syncModels`.

### Frontend — Page publique `/don` ✅

- `types/user.ts` : `Don`, `GetDonsResponse`, `CreateDonPayload`, `DonMoyen`, `DonStatut`.
- `actions/don.ts` : `createDon` (public), `getDons`, `updateDonStatut`, `deleteDon`.
- `app/don/donation-client.tsx` (client) : cartes des moyens (Virement avec coordonnées + **boutons Copier**, Mobile Money réel copiable, Carte « bientôt disponible ») + **formulaire « Je déclare un don »** (nom, email, montant, devise USD/CDF/EUR, moyen, message) → `createDon`.
- `app/don/page.tsx` : reste **serveur** (métadonnées conservées), intro + `<DonationClient />` + carte de remerciement. Bouton « Donner maintenant » inactif supprimé.
- ⚠️ Coordonnées bancaires : placeholders « À compléter » dans `donation-client.tsx` (`BANK_DETAILS`) à remplacer par les vraies infos.

**Vérification** : `tsc` → 0 erreur ; `npm run build` → succès.

### Frontend — Admin `/admin/dons` ✅

- `app/admin/dons/page.tsx` : cartes récap (total dons, confirmés, montant confirmé USD) + tableau (donateur, montant, moyen, statut, date) avec **bascule de statut** annoncé/confirmé, **vue du message** (dialog) et suppression (`DeleteConfirmationModal`).
- `lib/permissions.ts` : `/admin/dons` ajouté pour `editeur`. `components/admin/sidebar.tsx` : entrée « Dons » (icône `HandHeart`).

**Vérification** : `tsc` → 0 erreur ; `npm run build` → succès.
**Bilan 3.3** : dons complets (backend + page publique avec formulaire d'intention + suivi admin). **À tester en runtime** : déclarer un don sur `/don` → réception des 2 emails + apparition dans `/admin/dons` + bascule de statut.
**À compléter** : vraies coordonnées bancaires dans `donation-client.tsx` (`BANK_DETAILS`).

---

## LOT 3.4 — Recherche globale

### Backend ✅

- `controllers/recherche.controller.js` : `rechercheGlobale` — recherche publique (`q` ≥ 2 caractères) sur **blogs publiés** (titre/extrait/tags), **événements publiés** (titre/description/lieu) et **fichiers publics** (nomReference/description, + catégorie), via `Op.like`, limite 8 par type, résultats **groupés** (`{ query, total, blogs, evenements, fichiers }`).
- `routes/recherche.route.js` : `GET /api/recherche` (public) + Swagger inline ; montage `app.use("/api/recherche", …)`.
- `api-docs.json` régénéré (85 chemins).

**Vérification** : `node --check` OK.

### Frontend ✅

- `types/user.ts` : `RechercheResponse` + items (blog/event/fichier).
- `actions/recherche.ts` : `rechercheGlobale(q)`.
- `app/recherche/page.tsx` : wrapper serveur (métadonnées, `robots: noindex`) + `Suspense` autour du client + Header/Footer.
- `app/recherche/search-client.tsx` : input (prérempli depuis `?q=`), fetch sur changement d'URL, résultats **groupés** (Articles / Événements / Ressources) avec liens, états chargement/vide.
- `components/header.tsx` : bouton **Recherche** (icône) dans les actions desktop + lien « Rechercher » dans le menu mobile.

**Vérification** : `tsc` → 0 erreur ; `npm run build` → route `/recherche` générée.
**Bilan 3.4** : recherche globale complète. **À tester en runtime** : rechercher un terme → résultats blog/événements/fichiers cliquables.

---

## LOT 3.7 — Événement : inscription dynamique + paiement

> ⚠️ **Garde-fou données** : toutes les évolutions de schéma sont **additives** (`queryInterface.addColumn` si la colonne est absente) — aucune donnée existante n'est perdue.

### Schéma (colonnes additives) ✅

- `models/evenement.model.js` : `estPayant` (bool, def. false), `montant` (decimal), `devise` (string, def. USD), `champsPersonnalises` (JSON, config des champs additionnels).
- `models/inscriptionEvenement.model.js` : `statutPaiement` (`non_paye`|`partiel`|`paye`|`accepte_non_paye`, def. `paye`), `montantPaye` (decimal, def. 0), `reponsesPersonnalisees` (JSON). Les champs de base (nomComplet, email, sexe, telephone, typeInscription auto) existaient déjà.
- `models/index.model.js` : helper `addColumnIfMissing(table, column, def)` + backfill des tables `evenements` et `inscriptionsevenements` dans `syncModels` (non destructif).

**Vérification** : `node --check` OK. Les colonnes sont ajoutées automatiquement au démarrage du backend sur une base existante, sans perte.

### Contrôleurs & flux (backend) ✅

- `createEvent`/`updateEvent` : acceptent `estPayant`, `montant`, `devise`, `champsPersonnalises` (parsing `FormData`/JSON).
- `registerToEvent` : intègre `reponsesPersonnalisees` (texte + **fichiers** via `upload.any()`), fixe `statutPaiement` (`non_paye` si payant, sinon `paye`). **Gratuit** → billet + email (inchangé) ; **payant** → email « à payer » (sans billet). `ensureAbonne` factorisé.
- `mettreAJourPaiement` (`PATCH /:id/inscriptions/:inscriptionId/paiement`, admin/editeur) : met à jour statut + montant ; si **payé** → génère **billet + reçu PDF** et envoie l'email (`eventPaymentConfirmedTemplate`).
- `getStatsFinancieresEvenement` (`GET /:id/finances`, admin/editeur) : attendu / encaissé / reste / répartition par statut / nb inscrits.
- `getSingleEventAdmin` : renvoie désormais `statutPaiement`, `montantPaye`, `reponsesPersonnalisees` par inscription.
- `utils/recu-pdf.js` : reçu PDF stylisé (attend la fin d'écriture). Templates emails ajoutés.
- Route d'inscription : `upload.any()` pour les champs `fichier`. Swagger régénéré (87 chemins).

**Vérification** : `node --check` OK sur tous les fichiers ; `swagger:gen` OK.

### Frontend — étapes 1 & 2 ✅

- **Types + actions** : `ChampPersonnalise`, `StatutPaiement`, `EvenementFinancesResponse` ; `Evenement`/`Inscription` enrichis. `registerToEvent` (FormData/fichiers), `updateEvent` (FormData/objet), `mettreAJourPaiementInscription`, `getEventFinances`.
- **Constructeur admin** (`components/admin/event-payment-fields.tsx`, contrôlé) : carte Paiement (toggle `estPayant` + montant + devise) + constructeur de champs personnalisés (ajout/suppression, type parmi 9, libellé, requis, options pour `select`). Intégré aux pages `events/new` et `events/edit` (état `paymentFields`, init depuis l'événement en édition, append dans le submit).

**Vérification** : `tsc` → 0 erreur ; `npm run build` → succès.

### Frontend — étape 3 (inscription publique dynamique) ✅

- `components/modals/register-event-modal.tsx` : reçoit `champs`, `estPayant`, `montant`, `devise`. Rend les champs de base + les champs personnalisés **par type** (input typé, textarea, select, checkbox, date, **fichier**). Validation des champs requis. Soumission en **FormData** (`reponsesPersonnalisees` JSON + fichiers appendus par id de champ). Bandeau « payant » + message adapté (billet immédiat si gratuit, sinon email « à payer »).
- `app/events/[slug]/event-detail-client.tsx` : passe la config de l'événement au modal.

**Vérification** : `tsc` → 0 erreur ; `npm run build` → succès.

### Frontend — étape 4 (suivi paiement admin) ✅

- `app/admin/events/view/[id]/page.tsx` : pour les événements **payants**, colonne **Paiement** dans la table des inscrits (Select : non payé / partiel [+ montant via prompt] / payé / accepté non payé → `mettreAJourPaiementInscription`, mise à jour locale + refetch finances) + **carte « Suivi financier »** (attendu / encaissé / reste / inscrits + répartition par statut) via `getEventFinances`.

**Vérification** : `tsc` → 0 erreur ; `npm run build` → succès.

**Bilan 3.7** ✅ : événement à inscription dynamique + paiement **complet** (backend schéma additif + flux + PDF billet/reçu + finances ; frontend constructeur admin + inscription publique dynamique + suivi paiement). **À tester en runtime** : créer un événement payant avec champs perso → s'inscrire (public) → email « à payer » → marquer payé en admin → réception billet + reçu → vérifier le suivi financier. **Garde-fou données respecté** (colonnes additives).

---

## LOT 3.8 — Newsletter : progression d'envoi

### Backend ✅

- `controllers/newsletter.controller.js` : refonte de `sendNewsletter` en **job d'arrière-plan**.
  - `startNewsletterSend(newsletter)` : garde anti-double-envoi (lignes `attente`), repart d'une base propre, `bulkCreate` des lignes de suivi `NewsletterAbonne` (`attente`), lance `runNewsletterSend` **sans await**.
  - `runNewsletterSend` : envoie chaque email et passe la ligne à `envoye`/`echec` ; à la fin, `newsletter.statut = "envoye"`.
  - `sendNewsletter` (handler) répond **202** immédiatement (`{ message, total }`).
  - `getNewsletterProgress` : compte les lignes par statut → `{ total, envoye, echec, attente, traite, pourcentage, statut }`.
  - `processScheduledNewsletters` réutilise `startNewsletterSend` (plus de faux `res`).
- `routes/newsletter.route.js` : `GET /:id/progress` (admin/editeur/membre). Swagger régénéré (88 chemins).

**Vérification** : `node --check` OK ; `swagger:gen` OK.

### Frontend ✅

- `types/user.ts` : `NewsletterProgress`. `actions/newsletter.ts` : `sendNewsletter` renvoie `{ message, total? }` ; `getNewsletterProgress`.
- `app/admin/newsletter/new/page.tsx` : après « Envoyer », toast « Envoi démarré » + redirection vers `/admin/newsletter/view/{id}`.
- `components/admin/newsletter-progress.tsx` (`NewsletterProgressBar`) : polling (2,5 s) de la progression tant que `en_cours`, barre `Progress` + compteurs (envoyés/échecs/en attente) + message « l'envoi continue en arrière-plan ».
- `app/admin/newsletter/view/[id]/page.tsx` : intègre la barre au-dessus des stats.

**Vérification** : `tsc` → 0 erreur ; `npm run build` → succès.
**Bilan 3.8** ✅ : envoi non bloquant + suivi de progression. **À tester en runtime** : envoyer une newsletter → suivre la barre ; naviguer ailleurs puis revenir → progression toujours visible.

---

## Correctifs de test

### Inscription événement — plus de redirection vers le PDF ✅

- **Symptôme** : après inscription, ouverture d'un onglet `…/uploads/tickets/ticket-….pdf` → **404**.
- **Cause** : le contrôleur attache le billet à l'email puis **supprime** le fichier temporaire (`deleteFile`) → `pdfUrl` renvoyé pointe vers un fichier déjà supprimé. Le billet est en réalité **dans l'email** (pièce jointe).
- **Correctif** : `components/modals/register-event-modal.tsx` n'ouvre plus `pdfUrl`. Message adapté : gratuit → « billet envoyé par email » ; payant → « email pour régler, billet après paiement ».

### Améliorations événement payant (retours de test) ✅

1. **Détails d'inscription visibles (admin)** : bouton « Détails » par inscrit → modal affichant les champs de base + les **réponses aux champs personnalisés** (lien « Voir le fichier » pour les uploads).
2. **Montant partiel → modal** : `window.prompt` remplacé par un modal dédié (saisie du montant reçu).
3. **Reçu PDF stylisé + QR** : `utils/recu-pdf.js` réécrit — en-tête, bandeau statut (payé/partiel), carte détails, **QR code de vérification** (contenu auto-porteur `BHS-RECU|REC-…`), pied de page.
4. **Paiement → email en arrière-plan** : `mettreAJourPaiement` répond **immédiatement** ; billet + reçu envoyés via `envoyerBilletEtRecu` (job non bloquant + nettoyage des fichiers).
5. **Renvoi billet + reçu** : `renvoyerTicketInscription` répond immédiatement et envoie en arrière-plan **billet + reçu** si l'inscription payante est réglée (sinon billet seul pour un gratuit ; refus si payant non réglé). Le bouton admin s'intitule « Renvoyer billet + reçu » dans ce cas.

**Vérification** : Back `node --check` OK ; Front `tsc` 0 erreur + `build` OK.
**Note** : `Backend/utils/email.template.js` reste ta modification locale (templates paiement) — non commitée par moi ; pense à la committer.

### Export PDF du rapport financier (événement payant) ✅

- `utils/event-finances-pdf.js` : `generateEventFinancesPdf(stream, data)` — en-tête (logo + titre + infos événement), **cartes résumé** (attendu/encaissé/reste/inscrits), répartition par statut, **tableau des inscrits** (nom, email, téléphone, statut, montant) avec en-tête coloré/zébrage + pagination, pied de page.
- `controllers/evenement.controller.js` : `exporterFinancesEvenement` (calcule les finances + liste, streame le PDF en réponse).
- `routes/evenement.route.js` : `GET /api/evenements/:id/finances/export` (admin/editeur). Swagger 89 chemins.
- Front : `getEventFinancesExportUrl` + bouton **« Exporter le rapport (PDF) »** dans la carte « Suivi financier » (ouverture nouvel onglet, cookie httpOnly envoyé).

**Vérification** : Back `node --check` OK ; Front `tsc` 0 erreur + `build` OK.

---

## LOT 3.5 — Commentaires blog

**Constat** : la partie **publique existait déjà** dans `app/blog/[slug]/blog-post-client.tsx` (formulaire nom/email/contenu → `createCommentaire`, liste des commentaires approuvés + réponses imbriquées, états chargement/vide). Il manquait la **modération admin** (sans elle, les commentaires en `attente` ne s'affichent jamais) et un **anti-spam**.

### Modifications ✅

- **Sécurité backend** : `GET /api/commentaires` (`getAllCommentaires`, données sensibles : emails/IP) passé derrière `authenticationJWT` + `authorizeRoles("admin","editeur","membre")` (était **public**).
- **Action** : `actions/comment.ts` → ajout de `getAllCommentaires`.
- **Modération admin** : `app/admin/comments/page.tsx` — liste filtrable par statut (en attente / approuvés / refusés / tous), **Approuver** / **Refuser** (`modererCommentaire`, `modereBy` = utilisateur courant), **Supprimer**. Entrée sidebar « Commentaires » (icône `MessageSquareText`) + permission `editeur` (`/admin/comments`).
- **Anti-spam** : champ **honeypot** masqué (`website`) ajouté au formulaire public ; si rempli → soumission ignorée silencieusement.

**Vérification** : Front `tsc` → 0 erreur, `build` → `/admin/comments` généré ; Back `node --check` OK.
**Bilan 3.5** : commentaires activés de bout en bout. **À tester en runtime** : poster un commentaire → le modérer (approuver) dans `/admin/comments` → il apparaît sous l'article.

### Note Swagger

- `swagger.js` exporte `swaggerSpec` ; `generate-swagger.js` + `npm run swagger:gen` régénèrent `api-docs.json` (à relancer après chaque changement d'API).

---

## LOT 5.1 — Agenda / RDV

### Backend ✅
- Modèles : `creneauRdv` (date, heures, capacité, actif), `rendezVous` (coordonnées, motif, date/heure, statut en_attente/approuve/refuse/reprogramme, note), `parametreAgenda` (singleton coordinateur). Associations RDV↔créneau. Tables créées par `syncModels` (non destructif).
- `utils/agenda-email.template.js` (séparé de `email.template.js`) : confirmation + changement de statut.
- `controllers/agenda.controller.js` : paramètre (get/put), créneaux (admin CRUD + disponibles public avec calcul du reste), reserverRdv (public, contrôle capacité, email arrière-plan), getRendezVous (admin), suiviRdv (public par email), updateStatutRdv (approuver/refuser/reprogrammer, email arrière-plan), deleteRdv.
- `routes/agenda.route.js` : `/api/agenda` (routes spécifiques avant `:id`). Swagger 93 chemins.

Vérification : `node --check` OK ; `swagger:gen` OK. Reste : front admin (config créneaux + coordinateur + gestion RDV) + front public (créneaux, réservation, suivi).

### Frontend ✅ (admin + public)
- `actions/agenda.ts` + types (`CreneauRdv`, `RendezVous`, `ParametreAgenda`, `RdvStatut`).
- `app/admin/agenda/page.tsx` : coordinateur (édition), créneaux (ajout + table + actif + suppression), demandes de RDV (filtre statut, approuver/refuser/reprogrammer via modal, suppression). Sidebar « Agenda / RDV » + permission éditeur.
- `app/rendez-vous/page.tsx` (+ `rdv-client.tsx`) : page publique — réservation d'un créneau disponible + suivi par email. Lien « Rendez-vous » ajouté au header public.

Vérification : `tsc` 0 erreur ; `build` OK. **Bilan 5.1** : agenda/RDV complet. **À tester runtime** : créer des créneaux (admin) → réserver (public) → email confirmation → approuver/refuser/reprogrammer (admin) → email de statut → suivi public par email.

---

## LOT 5.3 — Anniversaires ✅

### Backend
- `models/anniversaire.model.js` : nom, jour, mois, année?, email?, note, `delaiRappelJours` (def. 3), actif. Table créée par `syncModels`.
- `utils/anniversaire-email.template.js` : `birthdayAlertTemplate` (jour J), `birthdayReminderTemplate` (rappel).
- `controllers/anniversaire.controller.js` : CRUD + `verifierAnniversaires()` (jour J → bcc abonnés actifs ; rappel J-N → bcc admins/éditeurs) + `declencherVerification` (manuel).
- `routes/anniversaire.route.js` : `/api/anniversaires` (admin+editeur) + `POST /verifier`.
- **Planificateur** : `node-cron` installé ; `utils/scheduler.js` (`startScheduler`) — job quotidien 07:00 Africa/Lubumbashi ; démarré dans `app.js` après `syncModels`. Swagger 96 chemins.

### Frontend
- `types` + `actions/anniversaire.ts`.
- `app/admin/anniversaires/page.tsx` : ajout (nom, jour, mois, rappel, email/année), table (date, rappel, actif switch, édition dialog, suppression), bouton **« Lancer la vérification »**. Sidebar « Anniversaires » (Cake) + permission éditeur.

Vérification : `node --check` OK ; `tsc` 0 erreur ; `build` OK. **À tester runtime** : ajouter un anniversaire du jour → « Lancer la vérification » → email aux abonnés ; anniversaire à J-N → rappel aux admins.

## Lot 5.4 — Tâches / Kanban

**Backend**
- Modèles `Tache` (titre, description, priorité, statut a_faire|en_cours|fait, échéance, récurrence aucune|quotidien|hebdo|mensuel, assignes JSON multi-utilisateurs, rappelJoursAvant, dernierRappel, createdBy) et `TacheCommentaire` (idTache, idUtilisateur, contenu). Getter JSON défensif sur `assignes`.
- Associations : Tache→createur, Tache↔TacheCommentaire (CASCADE), TacheCommentaire→auteur.
- Contrôleur `tache.controller.js` : CRUD + filtres (?statut, ?assigne=me), commentaires (ajout/suppression auteur ou admin), `getTaches` renvoie aussi la liste des `assignables` (évite un appel à /api/users). Reprogrammation auto d'une tâche récurrente marquée « fait » (échéance suivante + retour à a_faire). Rappels e-mail (assignés + créateur) via `verifierRappelsTaches`.
- Routes `/api/taches` (staff : admin/éditeur/membre) + `/api/taches/rappels` (admin/éditeur). Gabarit e-mail `tache-email.template.js`.
- Planificateur : nouveau cron quotidien 07:30 Africa/Lubumbashi pour les rappels de tâches.
- Swagger régénéré (101 chemins).

**Frontend**
- Types `Tache`, `TacheCommentaire`, `TacheAssigne`, statuts/priorités/récurrences + réponses.
- Action `actions/tache.ts` (CRUD, commentaires, rappels).
- Page `/admin/taches` : vue Kanban 3 colonnes avec drag & drop (mise à jour optimiste du statut), cartes (priorité, échéance en retard, récurrence, compteur de commentaires, avatars assignés), dialog création/édition (priorité, échéance, récurrence, rappel, assignés multi via cases), dialog détail + fil de commentaires, filtre « Mes tâches », bouton « Lancer les rappels » (admin/éditeur).
- Sidebar + permission `/admin/taches` (éditeur + membre) synchronisées via `permissions.ts` (proxy.ts réutilise `hasAccessToPage`).

**Vérifs** : `node --check` OK sur tous les fichiers backend ; `tsc --noEmit` propre ; `npm run build` réussi.

## Lot 5.5 — Tableau de bord (mise à jour)

**Backend** — `dashboard.controller.js` étendu (clés ajoutées, rétro-compatible) :
- `rendezVous` : 5 prochains RDV (à venir, en attente/approuvés) + nombre en attente.
- `anniversaires` : 5 anniversaires les plus proches (calcul de la prochaine occurrence + `dansJours`).
- `taches` : compteurs `aFaire`/`enCours` + 5 prochaines échéances.
- `pointage` : sessions et heures pointées du mois en cours.
- `dons` : 5 dons récents + total confirmé par devise.
- `finances` : nombre d'inscriptions événements + encaissé par devise.
- Swagger : propriétés de réponse documentées, régénéré (101 chemins).

**Frontend**
- Types `dashboard.ts` étendus (DashboardRdv, DashboardAnniversaire, DashboardTache, DashboardDon + sous-objets).
- Composant `components/admin/dashboard-overview.tsx` : 4 cartes de stats secondaires cliquables (RDV en attente, tâches actives, heures pointées, inscrits) + 5 panneaux (Prochains RDV, Anniversaires à venir, Tâches à échéance, Dons récents, Finances événements) avec liens « Voir tout », badges statut/priorité, états vides.
- Intégré dans `app/admin/page.tsx` entre les cartes de stats et le graphique.

**Vérifs** : `node --check` OK ; `tsc --noEmit` propre ; `npm run build` réussi.

## Lot 5.2 — Calendrier agrégé + export .ics

**Utilitaire & composant partagés**
- `lib/ics.ts` : génération de fichiers .ics (iCalendar) et de liens Google Agenda. Gère les événements horaires (début/fin, fin par défaut +1 h), la journée entière et la récurrence annuelle (anniversaires), avec échappement des caractères spéciaux.
- `components/add-to-calendar.tsx` : bouton réutilisable (menu déroulant) — « Télécharger (.ics) » ou « Google Agenda ».

**Admin** — page `/admin/calendrier` :
- Agrège événements (getAllEventsAdmin), rendez-vous (getRendezVous) et anniversaires (getAnniversaires).
- Vue **mois** (grille 6 semaines lundi→dimanche, jour courant surligné, 3 items max/jour + « +N de plus ») et vue **liste** chronologique.
- Navigation par mois + bouton « Aujourd'hui », filtres par type (couleurs : événement=primary, RDV=bleu, anniversaire=ambre).
- Clic sur une entrée → modal détail (date longue, lieu, statut, description) avec export .ics/Google.
- Sidebar + permission éditeur (`/admin/calendrier`).

**Public**
- Détail événement (`event-detail-client.tsx`) : bouton « Ajouter au calendrier » à côté de l'inscription.
- Suivi des RDV (`rdv-client.tsx`) : export .ics par rendez-vous non refusé.

**Vérifs** : `tsc --noEmit` propre ; `npm run build` réussi (route `/admin/calendrier`). Lot 100 % frontend, aucune donnée touchée.

## Refonte visuelle du tableau de bord (UI/UX)

Application du design system « Bento Grid + Data-Dense Dashboard » (skill ui-ux-pro-max), thème crimson via tokens.
- Hiérarchie repensée : **KPIs héro** (4 cartes cliquables : utilisateurs, articles, événements, abonnés + badge de tendance mensuelle) → **bento** (graphique des visites sur 2/3 + carte « Aperçu rapide » sur 1/3) → **panneaux temps-réel** (RDV, anniversaires, tâches) → **finances** (dons, événements) → **activité récente** (onglets).
- Micro-interactions cohérentes : hover (bordure primaire, ombre douce), transitions 150–300ms, focus visibles, `cursor-pointer` sur les cartes cliquables, chiffres en `tabular-nums`.
- États de chargement : **skeletons** pour les KPIs, l'aperçu rapide et les panneaux (au lieu d'un écran vide).
- En-tête enrichi (titre serif + date du jour en toutes lettres).
- Composant `dashboard-overview.tsx` scindé : `DashboardQuickStats` (rail du bento) + panneaux agrégés.

Vérifs : `tsc --noEmit` propre ; `npm run build` réussi.

## Dashboard façon « Maxton » (données réelles + graphiques)

Refonte inspirée d'un dashboard premium (carte d'accueil, KPIs à sparkline, donut, barres, jauges radiales) — branchée uniquement sur de vraies agrégations.

**Backend** (`dashboard.controller.js`)
- `serie` : séries des 6 derniers mois (nouveaux utilisateurs, abonnés, événements, articles) pour les sparklines et la croissance.
- `taches.fait` ajouté (répartition complète à faire / en cours / fait).
- `dons` : périmètres mois courant et année (`moisParDevise`, `anneeParDevise`, `moisCount`, `anneeCount`) pour les jauges.

**Frontend**
- Infra graphiques `components/admin/charts/chart-core.ts` : enregistrement chart.js + palette dérivée des tokens `--chart-*` lue au runtime et ré-évaluée au changement de thème (clair/sombre), helper `withAlpha` (oklch).
- Composants : `KpiSparkline` (mini-courbe), `TasksDonut` (répartition tâches, centre = total), `GrowthBar` (barres groupées utilisateurs vs abonnés), `DonsRadial` (jauge dons mois/année).
- Page `/admin` recomposée : en-tête + **carte d'accueil** (salutation, dons confirmés de l'année, CTA) + aperçu rapide ; **4 KPIs** avec tendance + sparkline réelle ; **répartition des tâches** + **croissance 6 mois** ; **dons ce mois / cette année** (jauges) ; panneaux agrégés ; activité récente. Skeletons de chargement partout.
- Le graphique « visites » à données aléatoires est retiré au profit de données réelles.

Vérifs : `node --check` OK ; `tsc --noEmit` propre ; `npm run build` réussi.

## Dashboard — recentrage analytique (événements, articles, users, abonnés, pointage)

Sur retour utilisateur : dons rétrogradés à un simple KPI, focus sur l'analyse.

**Backend** (`dashboard.controller.js`)
- Pointage : série des heures sur 6 mois (`serie.heures`), tendance mensuelle (`pointage.stat`), `pointage.topContributeurs` (top 5 du mois par profil).
- Événements : `aVenir`, `passes`, `tauxRemplissage` (places inscrites / totales).
- Articles : `blogs.parCategorie` (répartition par catégorie).
- Abonnés : `abonnes.parStatut` (actif / inactif / désabonné).

**Frontend**
- Nouveaux composants graphiques : `DonutChart` (générique), `HoursLine` (courbe heures), `CategoryBar` (barres horizontales). Suppression de `tasks-donut` et `dons-radial`.
- Page `/admin` recentrée : en-tête (salutation) ; **6 KPIs** (utilisateurs, abonnés, événements, articles, heures pointées avec tendance+sparkline, dons en KPI compact) ; **Croissance 6 mois** + carte **Événements** (donut à venir/passés, taux de remplissage, inscriptions, encaissé) ; **Heures pointées 6 mois** + **Top contributeurs** ; **Articles par catégorie** + **Abonnés par statut** ; panneaux opérationnels (RDV, anniversaires, tâches) ; activité récente.
- `dashboard-overview` allégé aux 3 panneaux opérationnels (dons/finances/quickstats retirés).

Vérifs : `node --check` OK ; `tsc --noEmit` propre ; `npm run build` réussi.

## Calendrier — entrées manuelles

Ajout d'un module d'entrées de calendrier saisies à la main (rappels, réunions internes, notes).
- Backend : modèle `EntreeCalendrier` (titre, description, date, heureDebut/Fin, lieu, journeeEntiere, createdBy) + CRUD `/api/calendrier` (admin/éditeur). Nouvelle table auto-créée par `db.sync` (aucune donnée touchée). Swagger régénéré (103 chemins).
- Frontend : types + `actions/calendrier.ts` ; page `/admin/calendrier` enrichie — bouton « Ajouter », formulaire (titre, date, journée entière ou heures début/fin, lieu, description), nouveau type « Perso » (couleur émeraude) agrégé dans les vues mois/liste et le filtre, édition/suppression depuis la modale de détail, export .ics automatique.

Vérifs : `node --check` OK ; `tsc --noEmit` propre ; `npm run build` réussi.

## Correctif — connexion bloquée en production

**Symptôme** : en prod, la connexion réussit (toast « Connexion réussie ») mais l'utilisateur reste sur `/connexion` ; toute route `/admin` renvoie vers `/connexion`.

**Cause** : le cookie `token` était posé par `api.burningheartihs.org` sans attribut `Domain` (`COOKIE_DOMAIN` absent de `.env.production.local`). Cookie « host-only » → jamais envoyé à `burningheartihs.org`, donc `proxy.ts` ne voyait aucun jeton. En local, `localhost:3000` / `localhost:5500` partagent les cookies, d'où l'absence du bug en dev.

**Modifications**
- Backend `utils/user.utils.js` : domaine du cookie = `COOKIE_DOMAIN`, à défaut dérivé de `FRONT_URL` en production (`.burningheartihs.org`) ; nouveau `clearAuthCookie(res)` qui efface aussi l'ancien cookie sans domaine (sinon l'API resterait authentifiée après déconnexion). Utilisé par `logout` et `supprimerCompte`.
- Backend `.env.production.local` : `COOKIE_DOMAIN=".burningheartihs.org"` ; nouveau `Backend/.env.example`.
- Frontend `proxy.ts` : export renommé `config` (Next.js 16 ignore `proxyConfig`, le matcher n'était pas appliqué) ; plus de redirection `/connexion` → `/connexion` en boucle quand le jeton est invalide ou l'API injoignable.
- Frontend `.env.production` (`NEXT_PUBLIC_API_URL` prod, lu automatiquement par `next build`) + `.env.example`.
- Guide de mise en production : [`DEPLOIEMENT.md`](DEPLOIEMENT.md).

Note : l'entrée 0.1 ci-dessus indiquait à tort que l'export `config` devient `proxyConfig` en Next.js 16 — seul le nom du fichier et de la fonction changent.

## Lot 5.6 — Numéro, Table de prière, Galerie & home éditoriale

**Numéro de téléphone** : `+243 898 961 612` partout (contact, footer, home, PDF générés dans l'admin, Mobile Money de la page Don, JSON-LD). Les coordonnées sont centralisées dans `Frontend/lib/site.ts` (`CONTACT_PHONE`, `CONTACT_PHONE_DISPLAY`, `CONTACT_EMAIL`, `MOBILE_MONEY_NUMBER`). La page Contact rend désormais le numéro cliquable (`tel:`).

**Backend**
- `DemandePriere` (`demandes_priere`) : prénom, email, intention, `intentionPublique` (reformulation), `partagePublic` (accord), `statut` nouvelle/validee/archivee, `datePriere`, `source` visiteur/equipe, `traitePar`.
- `/api/prieres` : `POST /` public (validation 5–2000 caractères, email facultatif, champ piège `siteWeb`), `GET /aujourdhui` public (date du jour à Bukavu ; n'expose que prénom + texte des intentions partagées, compte les confidentielles), `GET /` + `PUT /:id` + `DELETE /:id` + `POST /equipe` (admin/éditeur). Planifier une demande la valide. Notification in-app/push aux admins/éditeurs à chaque dépôt.
- `Galerie` (`galeries`) + `PhotoGalerie` (`photos_galerie`, cascade) : `/api/galeries/public` (paginé, tri `dateActivite` décroissant, `nombrePhotos`), `/api/galeries/public/:slug`, CRUD admin, `PUT/DELETE /:id/photos/:idPhoto`. Slug unique suffixé. Upload `uploadImagesGalerie` (champ `images`, `uploads/galeries`, JPG/PNG/WEBP/GIF, 10 Mo, 30 max, erreurs 400 lisibles). Fichiers supprimés du disque avec la photo/l'album ; couverture réattribuée si supprimée.
- Swagger régénéré (124 chemins). Tables créées par `db.sync` (non destructif).

**Frontend**
- Types + `actions/priere.ts`, `actions/galerie.ts` ; helpers `lib/media.ts` (`mediaUrl`, dates FR).
- Public : `/priere` (intentions du jour + formulaire avec consentement), `/galerie` (pagination « Voir plus »), `/galerie/[slug]` (métadonnées serveur, JSON-LD `ImageGallery`, grille en colonnes, visionneuse avec flèches clavier).
- Admin : `/admin/prieres` (onglets avec compteurs, recherche, planification + reformulation, intention de l'équipe, archivage), `/admin/galerie` + `/admin/galerie/[id]` (`nouveau` pour créer ; glisser-déposer avec validation, couverture, légendes enregistrées au blur).
- Home : hero 75svh → « À la une » (article vedette + 3 récents, colonne Agenda à venir puis passés) → bandeau Table de prière (crimson) → Galerie (bento, masquée s'il n'y a aucun album) → À propos → Témoignages → Newsletter → Contact. Doublon d'email du bloc contact supprimé.
- Navigation : « Galerie » et « Prière » ajoutés ; le menu desktop s'affiche à partir de `xl` (1280 px) sans « Accueil » (le logo y mène), menu mobile en dessous. Footer : lien Événements corrigé (`/evenements` → `/events`), ajout Galerie et Table de prière. Sitemap : `/galerie`, `/priere` et albums.
- Sidebar admin + `lib/permissions.ts` : `/admin/prieres` et `/admin/galerie` ouverts à l'éditeur.

**Vérifications** : lint backend propre, modules/associations chargés, `tsc` propre, `npm run build` réussi. Rendu vérifié en 1440 / 768 / 375 px avec l'API de prod (articles/événements réels) et des données simulées pour les nouvelles sections. Non testé contre la base locale (MySQL arrêté).

## Correctif — modal de détail du calendrier admin

**Symptôme** : sur `/admin/calendrier`, le détail d'un événement affichait le HTML brut de la description (`<strong>`, `<br />`…) et, pour un long contenu, la modale débordait de l'écran (contenu tronqué, actions inaccessibles).

**Modifications**
- Nouveau `Frontend/lib/html.ts` : `sanitizeHtml` (retire scripts, iframes, formulaires, attributs `on*`/`style`, URL `javascript:`/`data:` ; liens externes en nouvel onglet) et `htmlToText` (texte brut lisible).
- `app/admin/calendrier/page.tsx` : seules les descriptions d'**événements** (éditeur riche) sont rendues en HTML assaini ; motifs de RDV (saisis par le public), notes d'anniversaire et entrées perso restent en texte brut. Modale restructurée : en-tête et barre d'actions fixes, corps défilant (`max-h-[90dvh]`), largeur `sm:max-w-xl`. L'export `.ics` / agenda externe reçoit la description en texte brut.
- `app/globals.css` : classe `.prose-description` (paragraphes, gras, liens, listes, titres, citations, images) basée sur les tokens du thème.

**Vérifications** : `tsc` propre ; modale testée sur une page temporaire avec une description longue (contenu défilant, actions visibles, `<script>`/`onerror` neutralisés).

## Correctif — photos de la galerie invisibles + choix de la couverture

**Cause** : Next.js 16 refuse par défaut d'optimiser (`next/image`) une image servie par une IP privée ; en local l'API est sur `localhost:5500`, l'optimiseur répondait 400 et toutes les images de l'API apparaissaient cassées (galerie, mais aussi couvertures d'articles/événements en dev). En production l'API (`api.burningheartihs.org`) a une IP publique et n'est pas concernée.

**Modifications**
- `Frontend/next.config.mjs` : `images.dangerouslyAllowLocalIP` activé **uniquement hors production**.
- `app/admin/galerie/[id]/page.tsx` : choix de couverture explicite — bouton « Utiliser comme couverture » sous chaque photo (état « Photo de couverture » + contour sur la photo active, chargement pendant l'enregistrement) ; aperçu « Photo de couverture » dans le panneau Informations ; à la création (ou album sans couverture), étoile sur les photos à envoyer pour choisir celle qui deviendra la couverture (placée en tête de l'envoi).

**Vérifications** : `tsc` propre ; `/_next/image` répond 200 pour les photos locales ; page album vérifiée (7 photos affichées, visionneuse et flèches clavier).

## Correctif — photo de profil (`/admin/profile`)

**Cause** : l'instance axios (`lib/axios.ts`) impose `Content-Type: application/json` ; axios 1.x convertit alors un `FormData` en JSON et le fichier est perdu. `updateUser` et `createUser` (`actions/users.ts`) n'indiquaient pas `multipart/form-data` (contrairement à la galerie/aux témoignages). Vérifié avec l'axios du projet : sans en-tête → `application/json`, fichier absent ; avec → multipart, fichier présent. L'aperçu local (`data:`) était en plus préfixé par l'URL de l'API, d'où un aperçu cassé.

**Modifications**
- `actions/users.ts` : `multipart/form-data` explicite pour `createUser` et `updateUser` (corrige aussi l'avatar dans la modale d'édition d'utilisateur).
- `app/admin/profile/page.tsx` : la photo est **enregistrée dès qu'elle est choisie** (spinner sur l'avatar, toast), validation format/taille (JPG/PNG/WEBP/GIF, 5 Mo), bouton clavier-accessible ; le formulaire « Compte » ne gère plus que nom + email.
- `hooks/useAuth.ts` : événement `PROFIL_MIS_A_JOUR` pour rafraîchir l'utilisateur ; les en-têtes (site + admin) affichent la nouvelle photo sans recharger et utilisent `mediaUrl` (plus de requête `…/undefined`).
- Backend `middlewares/upload.middleware.js` : `uploadAvatar` (une image, 5 Mo, formats image, erreurs 400 lisibles) ; filtre d'images mutualisé avec la galerie. Utilisé par `POST /api/users/add` et `PATCH /api/users/update/:id`.
- **Sécurité** `controllers/utilisateur.controller.js` : un non-admin ne peut plus modifier le compte d'un autre (403) ni changer de rôle (auparavant un `membre` pouvait se donner le rôle `admin`) ; rôle validé côté admin. Fichier envoyé supprimé en cas de refus. Swagger mis à jour.

**Vérifications** : `tsc` propre, lint backend propre, API démarrée (routes OK, 401 sans jeton). Non testé connecté (pas d'accès au compte).

## Correctif — responsive mobile des sections ajoutées

**Symptôme** : sur mobile (360 px), la page d'accueil débordait horizontalement (largeur de page 418 px) : les colonnes « À la une » et « Agenda » mesuraient 402 px.

**Cause** : les grilles n'avaient de colonnes déclarées qu'à partir de `sm`/`lg`. En mobile, la piste implicite est `auto` et chaque élément garde sa largeur min-content (`min-width: auto`), qui pousse la piste au-delà de l'écran avec certains contenus réels.

**Modifications**
- `grid-cols-1` (= `minmax(0, 1fr)`) ajouté en base à toutes les grilles ajoutées : home (À la une, liste compacte, bandeau Table de prière, Galerie), `/priere` (mise en page + engagements + formulaire), `/galerie`, admin Table de prière, admin Galerie (liste + éditeur).
- `break-words` sur les textes saisis (titres et extraits d'articles, intentions, description et titre d'album ; titre d'album en `text-3xl` sur mobile) pour les longs liens insécables.
- Admin Table de prière : onglets de filtre qui passent à la ligne au lieu de défiler (tous visibles) ; double padding des cartes supprimé (`py-0`), idem pour les cartes d'album.

**Vérifications** (360 px, `scrollWidth = 360` partout) : `/` avec les articles réels de la prod, `/priere`, `/galerie` ; écrans admin Table de prière / Galerie / éditeur d'album rendus sur une route de test temporaire avec données simulées (textes et emails longs) et photos réelles de la base locale. `tsc` propre.

## Lot 5.7 : back-office complet, supervision et paramètres

**Socle commun** (`Frontend/components/admin/`)
- `liste-admin.tsx` : recherche en tapant, filtres, pagination, tableau ou cartes, états vide, chargement et erreur. Toutes les listes l'utilisent, via `actions/admin.ts`.
- `page-admin.tsx` (en-tête, cartes de statistiques), `bouton-export.tsx`, `palette-commandes.tsx` (Ctrl+K), `graphique-evolution.tsx`.

**Paramètres**
- Table `Parametre` : une ligne par section, seulement si elle a été modifiée. Les contenus d'origine sont dans `Frontend/lib/parametres.ts`.
- `app/admin/settings/schema.ts` décrit les champs ; `champs.tsx` les affiche. Pour rendre un nouveau contenu modifiable : l'ajouter à `PARAMETRES_DEFAUT`, puis au schéma.
- Après un enregistrement, le cache du site est vidé. Le mot de passe SMTP est chiffré et jamais renvoyé.

**Supervision**
- Visites : empreinte quotidienne anonyme, sans cookie ni adresse conservée. Pays obtenu localement.
- Blocages vérifiés par l'API à chaque requête. Impossible de bloquer sa propre adresse ou son propre pays. Les images et fichiers statiques restent servis.
- Journal : chaque modification faite par un membre connecté.

**Rapports** : `Backend/services/rapports.service.js` décrit les colonnes ; `utils/rapport-export.js` produit le PDF ou l'Excel. Un rapport s'ajoute en une entrée.

**Compatibilité mobile** : l'application installée ne connaît pas les statuts « terminé » et « annulé ». `GET /api/agenda/rendez-vous` les convertit, sauf avec `complet=1`.

**Sécurité** : `/api/auth/reset-password` renvoyait le jeton de réinitialisation dans sa réponse. Corrigé, à déployer rapidement.

**Accueil** : le carrousel charge ses photos une par une et n'avance que si la suivante est reçue. Photos d'origine ramenées à 2400 px.

**Vérifications** : `tsc` et build de production propres, lint backend propre. Essais de l'API en mémoire sur la base locale (statistiques, 22 rapports en PDF et Excel, anniversaire et intention, disque, blocages, paramètres). Écrans contrôlés sur une route temporaire avec données fictives, en 360 et 1440 px, clair et sombre. Non testé connecté. Le lint du frontend ne tourne pas : ESLint n'y est pas configuré.

## Newsletters programmées

**Cause** : la fonction d'envoi existait mais rien ne l'appelait, et on ne choisissait qu'un jour, sans heure. Le lien « Modifier » menait à une page inexistante.

**Modifications**
- `Backend/services/newsletter.service.js` : le planificateur vérifie chaque minute les newsletters dont l'heure est venue. Si plusieurs instances de l'API tournent, une seule envoie.
- Plus de 24 h de retard : la newsletter retourne aux brouillons et les administrateurs sont prévenus, rien ne part tout seul.
- Envoi coupé par un redémarrage : repris après 15 minutes, sans doublon pour les abonnés déjà servis (au pire, l'email en cours au moment de la coupure).
- Aucun email parti (panne SMTP) : retour aux brouillons au lieu de « envoyée ».
- Pendant l'envoi, `dateEnvoi` sert de témoin d'activité ; modification et suppression sont refusées.
- Front : `components/admin/editeur-newsletter.tsx` sert à créer et à modifier (`/admin/newsletter/[id]/edit`).
- Hors production l'envoi automatique est inactif, car la base locale contient de vrais abonnés. `NEWSLETTERS_PROGRAMMEES=true` l'active.

**Vérifications** : essais sur la base locale avec un faux transport d'emails (heure venue, double déclenchement, retard, reprise, panne, envoi manuel), lignes supprimées ensuite. `tsc`, build et lint backend propres. Aucun vrai email envoyé.

## Désinscription des emails

**Cause** : chaque newsletter contenait un lien « désabonner » vers une page inexistante, et l'API ne proposait aucune désinscription publique.

**Modifications**
- `Backend/utils/desinscription.js` : lien signé (HMAC avec `JWT_SECRET`) propre à chaque abonné, pour que personne ne puisse désabonner quelqu'un d'autre en changeant le numéro du lien.
- API publique : `GET` et `POST /api/abonnes/desinscription/:id`, `POST /api/abonnes/desinscription/lien`. Ouvrir le lien ne désabonne pas, il faut confirmer (les antivirus de messagerie ouvrent les liens).
- En-têtes `List-Unsubscribe` sur les newsletters et les annonces d'événements. Les alertes d'anniversaire, envoyées en un seul email groupé, mènent à `/unsubscribe`, où l'on indique son adresse.
- Anciens emails, ou `JWT_SECRET` modifié : la page propose de recevoir un nouveau lien. Un seul lien par adresse toutes les 10 minutes, réponse identique que l'adresse soit abonnée ou non.
- Une personne désabonnée peut se réabonner avec le formulaire habituel (refusé jusqu'ici).
- Page exclue des moteurs de recherche et du comptage des visites.

**Vérifications** : 17 essais de l'API sur un abonné fictif supprimé ensuite, avec un faux transport d'emails ; page contrôlée à 360 et 1280 px. Aucun vrai email envoyé.

## Navbar : logo, menu mobile, et erreur au lancement de l'API

**API** : « YAMLSemanticError » au démarrage venait d'une description Swagger contenant « : » sans guillemets (`routes/priere.route.js`). Corrigé, la rubrique Prières apparaît dans `/api-docs`.

**Logo** : l'image complète (emblème, nom, devise et marges vides) tenait dans 48 px, se faisait écraser quand la place manquait, et son bordeaux disparaissait sur fond sombre.
- `components/logo-site.tsx` : emblème seul et nom en texte, dans la navbar, le pied de page et la barre latérale de l'administration. Deux fichiers : `public/images/embleme.png` et `embleme-sombre.png`.
- Un logo choisi dans les paramètres reste prioritaire et garde ses proportions.

**Menu mobile** : `components/menu-mobile.tsx`, plein écran sous 1280 px. Liens numérotés, don, recherche, connexion ou espace personnel. Échap ferme, le focus reste dans le menu, la liste défile sur petit écran.

**Navbar connectée** : à 1280 px elle dépassait de l'écran ; « Administration » devient une icône à partir de cette largeur.

**Vérifications** : 360, 670, 1024, 1280 et 1600 px, thèmes clair et sombre, connecté et non connecté (affichage simulé). `tsc` et build propres.
