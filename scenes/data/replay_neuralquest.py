"""Replays the training in github.com/NishikaRaj/NeuralQuest and saves what the scenes need.

    git clone https://github.com/NishikaRaj/NeuralQuest /somewhere/NeuralQuest
    python scenes/data/replay_neuralquest.py /somewhere/NeuralQuest

Her code trains with seed 42, so every run gives the same 5,000 episodes. The first spot below is the one in her
project, and the script stops if that run differs from her own outputs/training_history.csv. For the other spots it
runs the same training with only the reward moved. Those runs are real, but they are not part of her repo.
"""

import contextlib
import csv
import io
import json
import sys
from pathlib import Path

repo = Path(sys.argv[1])
sys.path.insert(0, str(repo / "src"))

import neuralquest.grid_q_learning as learning  # noqa: E402
from neuralquest.grid_environment import GridWorld  # noqa: E402

SPOTS = [(3, 3), (4, 0), (1, 2)]  # row and column of the reward in each round of the banner
SNAPSHOTS = [1, 5, 10, 20, 40, 80, 150, 300, 600, 1200, 2500, 5000]  # episodes at which the learned values are saved
ATTEMPT = 8  # steps of the failed attempt that the banner shows
make_table = learning.initialize_q_table


def train(spot):
    runs, values, table = [], {}, {}

    def grid(carrying):
        return [[round(max(table["q"][(r, c, carrying)]), 2) for c in range(5)] for r in range(5)]

    class Recorder(GridWorld):
        def __init__(self):
            super().__init__()
            self.objective = spot

        def reset(self):
            if len(runs) in SNAPSHOTS:
                values[len(runs)] = [grid(False), grid(True)]
            state = super().reset()
            runs.append([])
            return state

        def step(self, action):
            before = self.agent_position
            result = super().step(action)
            runs[-1].append({"from": before, "to": self.agent_position, "try": self.actions[action], "reward": result[1]})
            return result

    def keep_table(env):
        table["q"] = make_table(env)
        return table["q"]

    learning.GridWorld, learning.initialize_q_table = Recorder, keep_table
    with contextlib.redirect_stdout(io.StringIO()):
        q, rewards, successes = learning.train_agent()
    values[5000] = [grid(False), grid(True)]

    env = Recorder()
    state, done = env.reset(), False
    while not done:
        state, _, terminated, truncated, _ = env.step(learning.choose_action(state, q, 0, deterministic=True))
        done = terminated or truncated
    trained = runs.pop()

    # the failed early episode that sees most of the maze in its first steps, without stumbling over the reward
    def interest(n):
        steps = runs[n][:ATTEMPT]
        bumps = sum(s["from"] == s["to"] for s in steps)
        return len({s["to"] for s in steps}) - abs(bumps - 2) * 0.6

    failed = [n for n in range(1, 100) if not successes[n] and spot not in [s["to"] for s in runs[n][:ATTEMPT]]]
    pick = max(failed, key=interest)
    return rewards, successes, {
        "objective": spot,
        "attempt": {"episode": pick + 1, "reward": rewards[pick], "steps": runs[pick][:ATTEMPT]},
        "trained": {"reward": sum(s["reward"] for s in trained), "steps": trained},
        "values": values,
        "rewards": rewards,
    }


rounds = []
for spot in SPOTS:
    rewards, successes, data = train(spot)
    if spot == GridWorld().objective:
        history = list(csv.DictReader(open(repo / "outputs" / "training_history.csv")))
        if [(float(h["reward"]), int(h["success"])) for h in history] != list(zip(rewards, successes)):
            sys.exit("The replay does not match outputs/training_history.csv. Has the training code changed?")
        print("matches her training_history.csv in all", len(history), "episodes")
    rounds.append(data)
    a, t = data["attempt"], data["trained"]
    print(spot, f"failed episode {a['episode']} ({a['reward']}), trained: {len(t['steps'])} steps, reward {t['reward']}")

env = GridWorld()
walls = env.obstacles
for data in rounds:
    for s in data["trained"]["steps"]:
        assert tuple(s["to"]) not in walls and s["from"] != s["to"], "the trained route runs into a wall"
path = Path(__file__).with_name("neuralquest.json")
path.write_text(json.dumps({"start": env.start, "exit": env.exit, "obstacles": sorted(walls), "rounds": rounds}, separators=(",", ":")))
