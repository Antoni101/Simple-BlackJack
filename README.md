
# abBlackJack

I made this basic Blackjack game with JavaScript, HTML, and CSS after watching a quick 5-minute video on how it works because I’ve never played before.

Play here: [abBlackJack](https://antoni101.github.io/Simple-BlackJack/)

It’s super simple, but it works! The project has since been migrated to Vue 3, TypeScript, Vite, Tailwind CSS and Pinia while retaining the original game and visual style.

## Features

- Standard blackjack with automatic Aces, hit/stand, Double Down, one split into two independently settled hands, and a 3:2 natural blackjack payout (ordinary wins pay 1:1 profit).
- Virtual-cash betting with adjustable chips, growing minimum bets, and a redesigned responsive felt table.
- Five upgrades: loss protection, profit multiplier, interest, extra lives, and limited redraws.
- Dealer bosses every fifth round and optional randomized events every third completed round.
- Persistent statistics, recent round history, achievements, unlockable table themes and card backs, and saved runs that restore split hands and upgrades.
- Floating parallax cards, individual card-dealing animations, chip stacks, sound effects, and adjustable sound/animation preferences.

All money and chips are fictional. No real-money transactions or online account are required.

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
