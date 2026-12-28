# Chairman: Football Club Owner Simulator

Buy a football club, build its ground, back its manager and take it up the pyramid.
Play it at https://nyelemma.github.io/Football-owner/

## Run it on your computer

    npm install
    npm run dev

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the game locally |
| `npm run typecheck` | Check the types |
| `npm test` | Play whole careers and check the results, money and saves |
| `npm run build` | Build the published version into `dist` |

## Where things are

| Folder | Contents |
| --- | --- |
| `src/engine` | The game itself. No interface code. `advance.ts` plays a week and rolls over a season |
| `src/save` | Saving (`db.ts`) and upgrades from older versions (`migrate.ts`) |
| `src/ui` | The interface. One file per group of screens in `src/ui/pages` |
| `src/styles` | Colours, type and layout |
| `tests` | Simulated careers, save tests and a real save from the first version |

Money only moves through `earn` and `spend` in `finance.ts`, so the accounts always add up.

## Saves

Careers live in the player's browser (IndexedDB), tied to the web address. **Moving the game to another
address would leave everyone's careers behind**, which is why it stays on GitHub Pages. Players can download
a career as a file and open it on another device.

If you change the shape of the saved data, raise `SAVE_VERSION` and add a step in `src/save/migrate.ts`.
Careers from the original version are read from `localStorage` and copied. The original is never changed.

## Publishing

Every push to `main` runs the checks, builds the game and publishes it (`.github/workflows/pages.yml`).
If a check fails, the live game stays as it was. GitHub Pages is free for this repository.

To go back: revert the commit on `main` and push. The first version is kept as the tag `v1-legacy`
and the branch `legacy-v1`.
