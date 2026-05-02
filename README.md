# Site configurable avec CRM

Ce projet fournit un mini-site web statique avec un CRM de configuration et un backend Node.js/Express.

## Installation

Ouvrez un terminal dans le dossier du projet et exécutez :

```
npm install
```

## Démarrage

```
npm start
```

Puis ouvrez `http://localhost:3000` dans votre navigateur.

## Fonctionnalités

- Page d’accueil dynamique (`index.html`)
- Interface CRM protégée par authentification (`login.html` / `admin.html`)
- Gestion de plusieurs pages du site avec slug personnalisés
- Éditeur WYSIWYG pour le contenu des pages
- Gestion des utilisateurs CRM
- Export / import de la configuration au format JSON
- Stockage persistant avec base de données SQLite
- API REST backend pour lecture, écriture, réinitialisation et authentification

## Identifiants par défaut

- utilisateur : `admin`
- mot de passe : `admin123`
