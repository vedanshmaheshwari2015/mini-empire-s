# Little Kingdoms

A small, browser-based kingdom-building game. Gather resources, place buildings, grow your population, recruit soldiers, and capture the nearby bandit camp.

## Play locally

Open `index.html` in a modern browser. The game is built with plain HTML, CSS, and JavaScript, so it needs no install step or build tools.

## Publish with GitHub Pages

1. Create a GitHub repository and add the files in this folder to its root.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select your default branch and the `/ (root)` folder, then save.
5. GitHub will show the published game URL in the Pages section.

## How to play

- Click trees to gather 20 wood and berry patches to gather 15 food. Resource spots refill after a short wait.
- Choose a building in the right panel, then click an open map tile to place it.
- Houses raise your population cap. A well-fed village slowly gains residents.
- Farms produce food over time. Villagers consume food as each day passes.
- Build a barracks, then recruit soldiers using wood and food.
- Click the enemy camp on the map or use **Attack enemy camp**. Each attack sends two soldiers and deals 20 damage.

## Project files

- `index.html` contains the game layout.
- `style.css` contains the responsive visual design.
- `game.js` contains the map drawing and game rules.

The current version keeps progress in the browser session. Refreshing the page starts a new kingdom.
