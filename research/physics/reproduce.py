"""Rebuild the offline research. See REPRODUCE.md for the scope of each target."""

from pathlib import Path
import argparse
import os
import subprocess
import sys
import tempfile
import time

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
CACHE = Path(
    os.environ.get(
        "STUDIO_PHYSICS_DATA", Path(tempfile.gettempdir()) / "Studio-physics-20261224"
    )
).resolve()

# Source-only tests of equations. Include the released, historical and experimental
# paths, alternative readings and analytic checks. No network needed after install.
CORE = """om sweeps ranges limits prefix persistence upper torso mechanics graded direct specificity design suffix duration body mouth density"""
# Existing cache is reused. A complete download is a separate explicit request.
FETCH = """download meshes areas story spoken phones timing blank contacts microphone replication
variants spelling speech_frames contours aperture lessons"""
EXTERNAL = """movement bench reduced morphology carry transfer nasal energy nasalance port
contact_stats pairs bridge nonlinear replica_stats closure blends trajectories
sanskrit_stats context proxy_control wall_stats stress detection anchors speech_axis
isolated rulers contrast manifold calibration onset effort perception dental kinetic memory"""
# Acquisition inputs have separate licenses. Do not silently switch to network
# if a user chooses a cache-only re-analysis.
LOCAL_RUN = """import sys, runpy
def offline(event,args):
    if event in {"socket.connect","socket.getaddrinfo","socket.gethostbyname"}:
        raise RuntimeError("Cache is incomplete. See REPRODUCE.md before a separate fetch.")
sys.addaudithook(offline)
sys.argv=sys.argv[1:]
runpy.run_path(sys.argv[0],run_name="__main__")
"""


def run(args):
    if sys.flags.optimize:
        raise RuntimeError("This suite uses assertions. Disable Python optimization.")
    if CACHE.is_relative_to(ROOT):
        raise ValueError("Keep the data outside the repository")
    CACHE.mkdir(parents=True, exist_ok=True)
    env = dict(
        os.environ,
        STUDIO_PHYSICS_DATA=str(CACHE),
        PYTHONUTF8="1",
        PYTHONDONTWRITEBYTECODE="1",
        OPENBLAS_NUM_THREADS="1",
        OMP_NUM_THREADS="1",
        MKL_NUM_THREADS="1",
        TOKENIZERS_PARALLELISM="false",
    )
    started = time.perf_counter()

    def invoke(stage, cmd, cwd=HERE):
        print("Step", stage, flush=True)
        tic = time.perf_counter()
        # Only this controlled list of scripts is runnable. Never use a shell.
        log = CACHE / ("run-" + stage + ".log")
        with log.open("wb") as log_file:
            p = subprocess.run(
                cmd, cwd=cwd, env=env, stdout=log_file, stderr=subprocess.STDOUT
            )
        if p.returncode:
            sys.stderr.write(log.read_text(encoding="utf8", errors="replace")[-3000:])
            raise SystemExit(f"Failed at {stage}. See {log}")
        print("  passed in", round(time.perf_counter() - tic, 2), "s", flush=True)

    def execute(name, params=(), network=False):
        flags = [] if network else ["-c", LOCAL_RUN]
        invoke(name, [sys.executable, "-u", *flags, name + ".py", *params])

    goal = args.target

    def stages(names):
        steps = names.split()
        if args.resume:
            steps = steps[steps.index(args.resume) :]
        return steps

    if goal in ("core", "full"):
        vite = ROOT / "node_modules" / "vite-node" / "vite-node.mjs"
        if not vite.is_file():
            raise SystemExit("First run npm ci from the project root.")
        for key in ("export", "upper", "coda"):
            invoke("ts-" + key, ["node", str(vite), "research/" + key + ".mjs"], ROOT)
        invoke("envelope", ["node", "research/envelope.mjs"], ROOT)
        execute("windows", ["--certificate", "--extensions"])
        execute("dental", ["--geometry"])
        for name in stages(CORE):
            execute(name)
    if goal in ("download", "full"):
        if not args.network:
            raise SystemExit("Read REPRODUCE.md. Fetching data requires --network.")
        for name in stages(FETCH):
            execute(name, network=True)
    if goal in ("cached", "full"):
        for name in stages(EXTERNAL):
            execute(name)
        execute("mouth", ["--check-contours"])
    if goal in ("windows", "full"):
        execute("windows")
        execute("window_table", [] if args.write else ["--check"])
    if goal in ("rescale", "full"):
        execute("rescale", [] if args.write else ["--check"])
        execute("rescale_upper", [] if args.write else ["--check"])
    if goal not in ("download", "windows", "rescale"):
        params = [] if args.write else ["--check"]
        if goal == "core":
            params.append("--core")
        execute("aggregate", params)
        execute("test_core")
    print(
        goal,
        "complete after",
        round(time.perf_counter() - started, 2),
        "s. Logs are in",
        CACHE,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "target",
        choices=["core", "windows", "rescale", "download", "cached", "full", "verify"],
    )
    parser.add_argument(
        "--network",
        action="store_true",
        help="Enable external sources for the download stages after reviewing their terms",
    )
    parser.add_argument(
        "--write",
        action="store_true",
        help="Replace the aggregate table snapshots instead of comparing them",
    )
    parser.add_argument(
        "--resume",
        metavar="NAME",
        help="Resume a core, download or cached run at this Python step, after fixing a failure",
    )
    args = parser.parse_args()
    if args.resume:
        choices = {"core": CORE, "download": FETCH, "cached": EXTERNAL}
        steps = choices.get(args.target, "")
        if args.resume not in steps.split():
            parser.error(
                "Choose a step for this target from "
                + (steps or "core, download or cached")
            )
    if args.target in ("download", "full") and not args.network:
        parser.error("Review the source terms first. These stages require --network.")
    run(args)
