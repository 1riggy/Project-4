# Light palette and floating navigation — implementation step

## Objective
Apply the user's newest global portfolio changes while preserving all existing page content and game behavior.

## Palette
Set CSS variables to exactly: background #f7f7f5, cards/surface #ffffff, text #161616, muted #5c5c5c, accent #2563eb, second accent #f97316. Update legacy aliases used by existing CSS so there are no leftover dark/violet/lime palette values. Keep Space Grotesk and JetBrains Mono from the previous direction; Press Start 2P remains reserved for the game. Keep contrast readable.

## Floating navigation
On all four pages, make the shared navbar fixed near the top with small outer margin, rounded corners, soft shadow, slight backdrop blur, and safe top spacing so it never covers the page content. It must work on phones with a keyboard-accessible hamburger button and a collapsed menu. Keep the existing active-page links, repository icon link, and all page content. Add a small plain JS file at js/site.js for menu behavior; do not modify game scripts.

## Scope
Modify only css/base.css, css/components.css, css/pages.css, the shared navigation/script references in the four existing HTML pages, and create js/site.js. No page copy, project content, reviews, Firebase, README, or game changes in this step. No comments. Preserve GitHub Pages relative paths and the current mobile/responsive page layouts.
