# 🥫 PantryPop

**Le suivi anti-gaspi ultra-rapide pour tes produits ouverts et tes dates courtes.**

PantryPop est une Progressive Web App (PWA) mobile-first conçue pour éviter d'oublier ce qui se périme vite au frigo. Contrairement aux applications d'inventaire lourdes où l'on scanne toutes ses courses, PantryPop se concentre uniquement sur les **produits critiques** : ceux que l'on vient d'ouvrir (crème fraîche, pesto, lait, jambon) ou ceux achetés avec une date limite proche.

---

## ✨ Fonctionnalités principales

* **Scan de code-barres & base Open Food Facts :** Reconnaissance instantanée du produit via la caméra (API native `BarcodeDetector` avec fallback `@zxing/browser`) ou saisie manuelle des chiffres.
* **Cache partagé intelligent :** Chaque produit scanné est sauvegardé dans un catalogue Supabase commun (`products_catalog`) pour un chargement instantané lors des prochains scans.
* **Calcul automatique des dates réelles :**
  * **Produit ouvert :** calcule automatiquement la date limite réelle selon la catégorie du produit (ex. : 3 jours pour la viande/charcuterie, 4 jours pour la crème/yaourt, 30 jours pour les condiments) tout en tenant compte de la DLC emballage si elle est plus proche.
  * **Produit fermé (date courte) :** saisie rapide via des raccourcis en un tap (`+2j`, `+4j`, `+7j`, `+14j`) ou sélecteur de date.
* **Actions rapides au pouce :**
  * **Ouvrir maintenant :** bascule un produit fermé en ouvert et recalcule sa durée de vie à partir du jour même.
  * **+1j :** repousse la date limite d'une journée si le produit est encore bon.
  * **Terminé :** retire le produit de la liste une fois consommé.
* **Alertes Web Push automatiques :** Notification groupée envoyée chaque matin via Vercel Cron lorsqu'un ou plusieurs produits arrivent à expiration le jour même.
* **Espaces personnels isolés (RLS) :** Connexion rapide par pseudo et mot de passe ; chaque utilisateur dispose de son propre frigo sécurisé.

---

## 🛠️ Stack technique

* **Framework :** Next.js (App Router, TypeScript)
* **Styles :** Tailwind CSS
* **Backend & Base de données :** Supabase (PostgreSQL, Auth, Row Level Security)
* **API externe :** Open Food Facts API v2
* **Scan caméra :** `BarcodeDetector` API & `@zxing/browser`
* **Notifications & Automatisation :** Service Worker natif, Web Push (VAPID), Vercel Cron Jobs
* **Hébergement :** Vercel

---

## 🗄️ Architecture de la base de données

Le projet repose sur trois tables principales dans Supabase :

1. `products_catalog` : catalogue partagé des produits scannés (`barcode`, `name`, `brand`, `image_url`, `category_tag`, `default_opened_days`).
2. `pantry_items` : inventaire personnel de chaque utilisateur (`user_id`, `barcode`, `custom_name`, `status` [`opened` | `closed`], `opened_at`, `dlc_date`, `effective_expiry_date`), protégé par Row Level Security.
3. `push_subscriptions` : enregistrement des appareils abonnés aux notifications Web Push (`user_id`, `endpoint`, `p256dh`, `auth`).
