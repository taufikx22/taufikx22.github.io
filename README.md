# TFKX22

## Preview

From the portfolio folder, run the following command and open http://127.0.0.1:4173/ in a browser.

```powershell
python -m http.server 4173 --bind 127.0.0.1 --directory site
```

Use HTTP for previews. Opening index.html directly from disk skips project loading.

## Desktop controls

- Drag a title bar to move a window and drag the lower right corner to resize. Double-click the title bar to maximize or restore. On phones one window is shown at a time. The taskbar switches between open apps.
- Drag an icon onto another to reorder. Right-click the desktop for layout controls. Alt + backtick cycles windows, Alt + F3 opens Task Manager and Escape closes the foreground window.
- Start > Wallpaper or the weather button changes weather, light and motion. Seasonal uses December holiday lights and snow, snow in January and February, and clear skies otherwise. Local time sets the lighting. Sunrise and Day recolor the scene locally. Snow and Christmas add snow to Mount Fuji and the rooftops. This is a theme, not a live forecast.
- Socials is a fixed contact card. It can be minimized or closed.
- Drag Byte, or focus Byte and use the arrow keys. Byte wanders until you pin a position. Use Start > Byte Monitor > Call Byte home to reset it. Train Byte in Arcade to teach a trick, then click Byte on the desktop.
- Start > File Explorer and Terminal share a fictional filesystem. The prompt and `pwd` show the current folder. Try `ls`, `cat readme.txt`, `cd ~/Documents`, `cat skills.txt` and `tree /`. Use `help cat` for examples and quote paths with spaces. Task Manager only manages this site’s apps and simulated processes.
- Start > Badges shows exploration challenges. Layout, Byte preferences, badges, weather and bookmarks use local storage in the current browser. No account is needed.
- Arcade includes Tic-tac-toe with hints and three difficulties, editable Pathfinder maps for comparing BFS, Dijkstra and A*, three Descent terrains with undo, and ten-trial Train Byte sessions. Chess can also launch from Arcade.
- Music generates three looping tracks on your device. Select a track or use the arrow buttons, then press Play. Pause keeps your place. Rain can play independently and has its own level. Mute silences music, rain and desktop sounds together. Minimize the player to keep listening or close it to stop all audio. Byte dances to the tempo of audible tracks when ambient motion is enabled. The selected track and both volume levels are saved locally. Reopening the player always starts silent.
- Start > Shut down closes apps, plays a farewell and returns to the power screen. It does not shut down the device.

## Update Works

The source for Works is `portfolio-projects.json` in the project root. The optional local `PORTFOLIO_HANDOVER.md` contains research notes. Edit the source, then run the following from the project root with Node.js.

```powershell
node build-works.cjs
node build-works.cjs --check
```

The first command replaces `site/projects.json`. The second checks whether the public copy matches the source without writing anything. The static site uses only the public copy. No GitHub connection or build step is needed on the host. Preview Works at http://127.0.0.1:4173/?app=works.

- Keep a stable id and the exact GitHub URL. Set `display`, `featured` and `sort_order` in the source. The builder checks ownership against the inventory and rejects duplicates.
- Recheck deployments before publishing. Only `page_reachable` records with HTTPS URLs get demo links. A response from a page does not confirm its features. The site shows the date of the check.
- Only publish screenshots you have reviewed. Optimize a copy under `site/assets/works/` named after the project id. Add the matching README path and descriptive alt text to the artwork map in `build-works.cjs`. Keep private audit notes outside the public directory.
- For a quick edit of the public copy, open `project-editor.html` directly in desktop Chrome or Edge and select `site/projects.json`. The editor preserves additional metadata and supports drafts, reordering, and optional GitHub homepage discovery. It does not verify the links. Carry permanent changes back to the root source before rebuilding.
- Run `desktop.test.cjs` with `PREVIEW` set to the Works preview URL to test all cards, features, images and links against the handover. The normal desktop test covers navigation and bookmarks.

## Publish

The [deployment guide](DEPLOY.md) covers the first push, GitHub Pages and Namecheap DNS. The Pages workflow publishes `site/`. Keep `planning/` and the handover notes local.

| Path | Purpose |
| --- | --- |
| `site/index.html`, `site/style.css`, `site/intro.js` | Site entry point, shared styles and CRT boot |
| `site/desktop.js` and neighboring app modules | Desktop, windows and individual apps |
| `site/assets/` | Artwork and project images used by the live site |
| `portfolio-projects.json`, `build-works.cjs` | Works source data and generator for `site/projects.json` |
| `project-editor.html` | Local Works editor |
| `*.test.cjs`, `train_digits.py` | Checks and digit model training |
| `.github/workflows/pages.yml` | GitHub Pages publishing workflow |
| `planning/`, `PORTFOLIO_HANDOVER.md` | Local planning, transcript and research notes |

## Extend the desktop

- site/index.html holds the About template and desktop controls. Edit site/skills.js for the shared skills list in About, Terminal and File Explorer. Change the bio in #profile and replace site/assets/profile.svg with a square avatar, or update the image path in the template. The layout is in site/about.css. Social links are in site/socials.js. Edit site/about.json for Profile highlights and Library content. Run `node build-works.cjs` after changing achievements to refresh the embedded Profile data and Works results. Only Library needs a separate JSON request. A highlight with a project repository name in `project` opens that project in Works. Its `result` also appears in Works after running `node build-works.cjs`. The Works window still uses projects.json so existing data files remain compatible.
- Add items to the matching lists in site/about.json. Items appear in file order. Put the newest achievements and blog posts first. Each item needs a `title`. Optional fields include `date`, `author`, `note`, `body`, `url` and `linkLabel`. A post with a `body` opens in place. Use `\n\n` between paragraphs. For externally hosted posts or certificates, supply an HTTPS link in `url`. The reading lists are `books`, `manga` and `lightNovels`.
- site/desktop.js registers apps, renders folders and manages the windows and taskbar. An app can supply a template with a matching ID or a render function for custom interactions. Keep project presentation changes in site/works.js.
- site/intro.js controls the power button, dial, animation and reduced-motion behavior.
- site/style.css and site/assets/ hold the desktop and monitor visuals.

Check power, dial, skip, replay, folders, close and minimize at desktop and phone widths after changes. Reopen a minimized window using its folder or Start entry.

## Chess

Open Chess on the desktop or from Start. You play White. Click a piece and a highlighted destination, or use the arrow keys and Enter. The opponent runs locally and searches one, two or three half-moves on Easy, Normal or Hard. Undo takes back your last turn including the reply. A game survives switching windows until you refresh or choose New game. Threefold repetition and the fifty-move rule trigger automatic draws.

When castling is legal, use the castle button, move the king two squares, or select the king and then its rook. En passant is available immediately after a qualifying two-square pawn move. Choose a queen, rook, bishop or knight on promotion.

The capture trays show the pieces each side has taken. Undo restores them as well as the board. At game end, choose View board to inspect the position or Play again to reset it.

Run the chess rules tests from the repository root with `node chess.test.cjs`.

## AI desktop

- Byte uses local rules, stays idle in background tabs and never sends interactions to a server. Click the companion for hints. The neural screensaver appears after 90 seconds on an idle desktop unless reduced motion or data saving is enabled.
- AI Lab includes a nearest-neighbor map, a handwritten digit reader, genetic path search, word matching across twelve example sentences, Q-learning and a hand-wired XOR network. Switching experiments resets their state.
- Terminal is a local simulation. Type help for commands. The ask command uses keyword matching. No operating system commands are executed.
- In Chess, expand Engine after a computer move. A star marks the chosen move. Each line shows a search continuation. Click a candidate to highlight its start and end squares. Positive evaluations favor Black. Measured elapsed time includes pauses to let the browser handle input.
- Use Start > Wallpaper or click the clock three times. Try model --info and sudo make me a sandwich in Terminal.

## Performance

Run node performance.test.cjs to check the startup and desktop asset budgets. The test sums file sizes before HTTP compression for a fresh load. It includes desktop.js and companion.js after boot and excludes unused resolution variants. It excludes transport overhead and optional apps. Site assets use WebP, with smaller copies at viewport widths up to 700px. The CRT artwork includes a PNG fallback for browsers without WebP support. Lab, Terminal and Chess are loaded when opened. If available, enable Brotli or gzip for text files on the static host. Revalidate the HTML and JSON on deployment. Bump the style.css and intro.js version in index.html when updating scripts or styles. The script loader passes the same version to desktop apps.

## Tests

The digit reader runs locally when you open its tab. Drawings stay in memory and are discarded when leaving the experiment. The model uses 14,000 simulated pen drawings and a training split of the [UCI Optical Recognition of Handwritten Digits dataset](https://doi.org/10.24432/C50P49) by E. Alpaydin and C. Kaynak, distributed via scikit-learn. The reader crops each drawing, scales it onto a 12 × 12 grid and uses a small neural network to rank the digits. The gap between the top two scores flags close calls. It does not detect every non-digit.

To rebuild the bundled model, run `python train_digits.py` with NumPy, Pillow and scikit-learn installed. No Python runtime is required for deployment. Run `node digits.test.cjs` to exercise the JavaScript reader on simulated strokes at two sizes and three slants.

Run node chess.test.cjs and node performance.test.cjs with Node.js. For the optional UI smoke test, start the preview, make jsdom available to Node and run node desktop.test.cjs. Set PREVIEW to override the default local URL. Canvas drawing, pointer capture, audio hardware and browser layout are simulated. Check the rendered desktop and touch behavior separately on real browsers before publishing.
