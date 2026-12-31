
# abBlackJack

I made this basic Blackjack game with JavaScript, HTML, and CSS after watching a quick 5-minute video on how it works because I’ve never played before.

Play here: [abBlackJack](https://antoni101.github.io/Simple-BlackJack/)

It’s super simple, but it works! The project has since been migrated to Vue 3, TypeScript, Vite, Tailwind CSS and Pinia while retaining the original game and visual style.

## Features

- Blackjack with manually adjustable Aces and a virtual-cash upgrade shop.
- Select chip denominations, add or remove chips, clear the bet, or go all in.
- Resume a saved run, including a dealt hand; progress and statistics are stored in the current browser.
- How to Play guide, local statistics, interface sound volume, animation preferences, and three table themes.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

- `npm run build` — type-check and build the game into `dist/`.
- `npm test` — test the core game rules (Node.js 24+).
- `npm run preview` — preview a production build.

## Project structure

- `src/App.vue` — the game screen, betting controls and upgrade shop
- `src/components/PlayingCard.vue` — the playing card display
- `src/stores/game.ts` — Pinia game state, round flow and animations
- `src/game.ts` — typed deck, hand and upgrade rules
- `styles.css` — original visual styling plus Tailwind utilities

For GitHub Pages, publish the generated `dist/` directory rather than the source files.

<img width="1135" alt="Screenshot 2025-01-24 at 4 00 27 PM" src="https://github.com/user-attachments/assets/00975cf9-46e6-495d-af4f-1c4c32a32e71" />
<img width="487" alt="Screenshot 2025-01-24 at 4 00 43 PM" src="https://github.com/user-attachments/assets/6c60798f-67c4-45a9-9c56-df5ba0a68e85" />
