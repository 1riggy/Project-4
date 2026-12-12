# Omar Jafarli Portfolio

ADA University, SITE 1101, Project 4.

A responsive portfolio built with plain HTML, CSS, and JavaScript. It includes Home, About, Projects, and an interactive resume game.

## Project structure

- `index.html` — Home page
- `about.html` — Background, courses, and skills
- `projects.html` — Project descriptions and images
- `resume.html` — Interactive resume and canvas game
- `css/base.css`, `css/components.css`, `css/pages.css` — Shared styles and page layouts
- `js/site.js`, `js/home-motion.js` — Navigation and Home interactions
- `js/resume-data.js`, `js/resume-render.js` — Resume content and rendering
- `js/game/data.js`, `js/game/game.js` — Game level data and logic
- `js/reviews.js`, `js/firebase-config.js` — Firestore reviews form and Firebase setup
- `firestore.rules` — Firestore access rules
- `assets/images/` — Profile and project images

## Run locally

Serve this folder with any static web server and open `index.html`. No framework, package installation, or build step is required. The site uses relative paths for GitHub Pages.

## Reviews

The reviews form uses Firebase Firestore. Configure the Firebase web app in `js/firebase-config.js` and deploy `firestore.rules` to the Firebase project. The Hour of AI photo is left as a placeholder until the approved `project2-blurred.jpg` is available; the original class photo is excluded from the repository.
