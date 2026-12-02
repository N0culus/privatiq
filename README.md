# Privatiq — site vitrine

Site statique (HTML / CSS / JS, sans framework ni dépendance) publié sur
[privatiq.fr](https://privatiq.fr) via GitHub Pages.

## Aperçu en local

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

## Structure

| Fichier | Rôle |
|---|---|
| `index.html`, `approche.html`, `services.html`, `tarifs.html`, `solutions.html`, `ressources.html`, `contact.html` | Pages principales |
| `article-*.html` | Articles du blog |
| `mentions-legales.html` | Mentions légales et confidentialité |
| `404.html` | Page d'erreur servie par GitHub Pages |
| `css/style.css`, `js/main.js` | Styles et scripts communs |
| `fonts/` | Polices Inter et Inter Tight auto-hébergées (licence SIL OFL) |
| `img/` | Visuels repris des supports de présentation |
| `js/calculateur.js` | Calculateur de prix de la page Tarifs |
| `CNAME` | Domaine personnalisé pour GitHub Pages |
| `sitemap.xml`, `robots.txt`, `og-image.png` | Référencement et aperçu des liens |

L'en-tête et le pied de page sont dupliqués dans chaque page : une modification
du menu doit être reportée dans tous les fichiers `.html`.

## Formulaire de contact

GitHub Pages n'exécute pas de code serveur : le formulaire prépare un e-mail
pré-rempli vers `contact@privatiq.fr` dans le logiciel de messagerie du visiteur.
L'adresse est définie en haut de `js/main.js` (`CONTACT_EMAIL`).
