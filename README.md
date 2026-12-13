# Analyst Prep Arcade

Practice games for investment banking online assessments. Static site, no build step, no server.

## What is inside
- Bank game assessments (Pymetrics style): Balloon, Digits, Keypresses, Stop, Arrows, Tower, Cards, Lengths, Faces, Easy or Hard, Money Exchange 1 and 2
- Aptitude and technical: Three Statement Lab (24 accounting scenarios with visual walkthroughs), Three Statement Lab (24 fill in the blank accounting scenarios with visual walkthroughs), Mental Math (choose any mix of addition, subtraction, multiplication, division, percentages), Numerical Reasoning, Verbal Reasoning, Pattern Sequences, Brainteasers, Sales and Trading Teasers, Technical Flashcards
- Finance soft skills: Color Word Clash, 2-Back, Estimate and Calibrate, Take the Bet, Judgment Calls
- A help panel on every game, a progress page with export and import, and a research page with sources

Scores save in the browser with localStorage. Use Export backup on the Progress page before clearing browser data.

## Put it on GitHub Pages
1. Create a new repository, for example `analyst-prep`.
2. Upload every file in this folder, keeping the `js` folder.
3. In the repository go to Settings, then Pages. Under Build and deployment pick Deploy from a branch, branch `main`, folder `/ (root)`.
4. Your site appears at `https://YOUR-USERNAME.github.io/analyst-prep/` after a minute or two.

## Add or change a game
Each game is an object pushed onto `window.GAMES` in the files under `js/`. Copy an existing one, give it a unique `id`, a `cat` of `bank`, `apt` or `soft`, a `help` block, and a `start(c)` function that calls `c.finish(score, detailLines)` when done.

Unofficial practice tool. Not affiliated with Pymetrics, Harver, SHL, HireVue or any bank.
