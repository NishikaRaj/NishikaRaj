# Editing this profile

The pictures are small 3D scenes, drawn by code in `scenes/` and saved as animated WebP files in `assets/`. The text between them is normal Markdown in `README.md`.

## Before the page goes live

1. Replace `EMAIL_ADDRESS`, `LINKEDIN_URL` and `PORTFOLIO_URL` in `README.md`, or delete the signs you don't need.
2. After the merge into `main`, open **Actions → Status board → Run workflow** once. That creates the `live` branch with the status board. Until then that one picture is missing.

## Set up

You need Python, Node and Chromium.

```
cd scenes && npm install && cd ..
pip install playwright pillow numpy
```

## Change something

| I want to change | Where |
|---|---|
| Words inside the pictures, the list of tools | `scenes/content.json` |
| Colours, light, trees, houses, props | `scenes/world.js` |
| The robot | `scenes/robot.js` |
| One picture | the file with its name, for example `scenes/worldsim.js` |
| Picture size, quality, frames per second | `SCENES` in `scenes/render.py` |
| What the status board shows | `scripts/status_board.py` |

Watch a scene live while you work on it, and reload the page after each change:

```
python scenes/render.py worldsim --play
```

Then make the finished picture. The banner takes a while, the others are quicker.

```
python scenes/render.py worldsim
```

`--look` draws a few quick stills into `preview/`, and `--still` redraws only the version for visitors who have motion turned off.

## Good to know

- **Paths:** GitHub does not translate the addresses in `srcset`, so the phone and still versions need the full `raw.githubusercontent.com` address. They work once the files are on `main` of NishikaRaj/NishikaRaj.
- **Status board:** the daily job saves to the `live` branch, never to `main`. That is why the bot is not in the contributors list.
- **Loops:** each scene has an `update(t)` that draws the moment `t`. The first and the last moment must match, or the loop jumps. `render.py` prints both numbers.

## Where the numbers come from

- **Banner and NeuralQuest:** `scenes/data/replay_neuralquest.py` repeats the training from the NeuralQuest repo with the same seed. The run with the reward at row 3, column 3 matches `outputs/training_history.csv` in all 5,000 episodes. The other two spots in the banner use the same code with only the reward moved. Those runs are real, but they are not in the NeuralQuest repo.
- **Speech:** the wave is a real recording from the dataset, and the columns come from the confusion matrix of the final model.
- **Transactions:** the skyline is the project's sample data. Each tower is about six days, as tall as the largest payment in them.
- **Palette:** the five colours are the ones in `palette_preview.html`. The picture is made up.
- **WorldSim:** the pipes follow `src/simulation/build_network.py`. The leak is acted.

Fonts: Unbounded and JetBrains Mono (SIL Open Font License, see `scenes/fonts/`). Tool logos: Simple Icons (CC0).
