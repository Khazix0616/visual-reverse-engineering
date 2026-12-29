"""Restore the reviewed three-repository maintenance suite into one portable root.

MIT (original software). Existing visual assets use CC BY 4.0 Khazix0616.
This tool binds published production tags and archive digests.
The supported range is declared by the production registry.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import sys
import time

TAG = "v1.0.0"
OWNER = "https://github.com/Khazix0616/"
REPOS = {
    "core": "visual-reverse-engineering",
    "ppt": "ppt-production-workbench",
    "video": "video-production-workbench",
}
PACKS = {
    "fabric": ("v0.1.0-preview.1", "d08b58dd5b68bb117c6d980d0d0f07fdeb6c6990332f1906ac489e7b5f4f5a7b", 83728419),
    "light-stills": ("v0.1.0-preview.1", "56eda6ace4d64448f14b03594cb002bef2dde33afff63fb68e84dcc91360b05c", 16714098),
    "light-motion": ("v0.2.0-preview.2", "0cca2e95a6333617fc1ddc776b2fe1c95f53b0c8af7ac30d9dd66fa18e0175e0", 26255959),
}
CATALOG_SHA = "bcf36d439a2cef355dda5a3babe5d2f5dce23e9f7e877ba29fa211859c44ddf2"


def check(condition, message):
    if not condition:
        raise ValueError(message)


def physical(path):
    absolute = path.absolute()
    for candidate in (absolute, *absolute.parents):
        if os.path.lexists(candidate):
            info = candidate.lstat()
            check(not stat.S_ISLNK(info.st_mode) and
                  not getattr(info, "st_file_attributes", 0) & 1024,
                  f"Linked path rejected: {candidate}")
    return absolute


def digest(path):
    with physical(path).open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def git_environment():
    safe = {key: value for key, value in os.environ.items()
            if not key.upper().startswith("GIT_")}
    safe.update(GIT_TERMINAL_PROMPT="0", GIT_CONFIG_NOSYSTEM="1",
                GIT_CONFIG_GLOBAL=os.devnull)
    return safe


def git(*args):
    return subprocess.check_output(
        ["git", "-c", "credential.helper=", "-c", "core.autocrlf=false", "-c", "http.lowSpeedLimit=1024", "-c", "http.lowSpeedTime=45",
         *map(str, args)], env=git_environment(), encoding="utf-8").strip()


def checkout(root, folder, repository):
    target = physical(root / folder)
    if target.exists():
        physical(target / ".git")
        check((target / ".git").is_dir(), "Expected a standalone Git checkout")
    if not target.exists():
        git("clone", "--branch", TAG, "--depth", "1", OWNER + repository + ".git", target)
    head = git("-C", target, "rev-parse", "HEAD")
    check(head == git("-C", target, "rev-parse", "refs/tags/" + TAG + "^{commit}"), f"Wrong {folder} version")
    check(git("-C", target, "remote", "get-url", "origin") == OWNER + repository + ".git",
          f"Wrong {folder} origin")
    check(not git("-C", target, "status", "--porcelain", "--untracked-files=no"),
          f"Tracked {folder} files differ from pinned commit")
    return head


def core_cli(root, *args):
    cli = root / "core" / "preview_cli.py"
    subprocess.run([sys.executable, "-I", "-B", "-c",
                    "import runpy,sys;from pathlib import Path;"
                    "p=Path(sys.argv.pop(1));sys.path.insert(0,str(p.parent));"
                    "runpy.run_path(str(p),run_name='__main__')",
                    str(cli), *map(str, args)], check=True, cwd=root / "core",
                   env=git_environment())


def restore(root):
    root = physical(root)
    root.mkdir(parents=True, exist_ok=True)
    commits = {folder: checkout(root, folder, repo) for folder, repo in REPOS.items()}
    core = root / "core"
    check(digest(core / "catalog.json") == CATALOG_SHA, "Catalog digest mismatch")
    catalog = json.loads((core / "catalog.json").read_text(encoding="utf-8"))
    for name, (_, sha, size) in PACKS.items():
        data = catalog["packs"][name]
        check(data["sha256"] == sha and data["bytes"] == size and data["tag"] == PACKS[name][0],
              f"Pack mismatch: {name}")
    for folder in ("ppt", "video"):
        lock = json.loads((root / folder / "core.lock.json").read_text(encoding="utf-8"))
        check(lock["commit"] == commits["core"] and lock["tag"] == TAG and
              lock["packs"] == {name: value[1] for name, value in PACKS.items()},
              f"Adapter lock mismatch: {folder}")
        for name, sha in lock["code"].items():
            check(digest(core / name) == sha, f"Adapter code mismatch: {name}")
    cache = physical(root / "fresh-cache")
    assets = physical(core / "assets")
    core_cli(root, "doctor")
    for name in PACKS:
        for attempt in range(3):
            try:
                core_cli(root, "fetch", name, "--target", assets, "--cache", cache)
                break
            except subprocess.CalledProcessError:
                if attempt == 2:
                    raise
                time.sleep(2 ** attempt)
    core_cli(root, "verify", "all", "--target", assets)
    for name, (_, sha, size) in PACKS.items():
        archive = physical(cache / sha)
        check(archive.is_file() and archive.stat().st_size == size and digest(archive) == sha,
              f"Verified release archive unavailable: {name}. Use a fresh root.")
    subprocess.run([sys.executable, "-B", str(core / "production.py"), "verify", "all"],
                   cwd=root, check=True, env=git_environment())
    receipt = {
        "scope": "PRODUCTION_SCOPE_RESTORED",
        "repositories": {folder: {"repository": OWNER + repo, "tag": TAG, "commit": commits[folder]}
                         for folder, repo in REPOS.items()},
        "packs": {name: {"tag": tag, "sha256": sha, "bytes": size}
                  for name, (tag, sha, size) in PACKS.items()},
        "source_catalog_sha256": CATALOG_SHA,
        "formal_protocol_publication": True,
        "full_production_parity": False,
    }
    output = physical(root / "workbench-lock.json")
    if output.exists():
        check(json.loads(output.read_text(encoding="utf-8")) == receipt,
              "Existing receipt differs from verified suite")
    else:
        with output.open("x", encoding="utf-8") as file:
            json.dump(receipt, file, indent=2)
            file.write("\n")
    print(json.dumps(receipt, indent=2))
    return receipt


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path, help="New independent working directory")
    args = parser.parse_args()
    try:
        restore(args.root)
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(2)
