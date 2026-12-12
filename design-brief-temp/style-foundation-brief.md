# Visual redesign foundation — step 1

## Objective
Update the existing SITE 1101 portfolio stylesheet foundation to the requested dark video-game / 3D-modeling visual direction. This is only the foundation step; do not redesign page-specific layouts, shared components, HTML content, or game behavior yet.

## Requested design tokens
Use CSS custom properties for the exact colors: background #0d0b16, surface #17142a, text #f1eefc, muted text #a6a0c3, main accent #8b5cf6, and second accent #a3e635. Reserve lime for buttons and progress treatments as later components are updated. Use Space Grotesk for headings/body, JetBrains Mono for small labels and menu, and Press Start 2P only in the game. Load the requested Google Fonts, with system fallbacks.

## Step 1 scope
Split the monolithic css/styles.css into css/base.css, css/components.css, and css/pages.css. Preserve the existing content and all page behavior. For this step, establish theme variables, font stacks, resets, body background/text defaults, and readable focus styling in base.css. Keep the existing page and component styling working by moving appropriate rules into the new component and page files without changing their visual treatment yet. Update all four HTML files to load the three stylesheets in base/components/pages order. Do not change HTML content or any JavaScript. Keep the site plain HTML/CSS/JS and all internal paths relative. Do not add comments or unrelated files.

## Current implementation
Work in the existing portfolio at C:\Users\omarj\Documents\Project 4. The current design source is css/styles.css and all four pages load it. The resume game already exists and must remain untouched.
