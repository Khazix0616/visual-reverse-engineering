"""MIT. Khazix0616. Install and route a pinned multi-repository VPI production suite."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import runpy

HERE = Path(__file__).resolve().parent
OWNER = "https://github.com/Khazix0616/"
BASE = "893a4be72130e23ab5ac2d1dd945f2260aecbc3d"
PPT = "6c9e6df58acf0ee62d6286fbe9286af5631d9757"
VIDEO_BASE = "5d685a9994a1b681ec3a71ac60391af3e11cade5"
VIDEO = "22adfec60aa170944b15caaad264a1cd32be2e61"
ENGINE = "202f5da8a5977b420a36da027e2a8eb96fe1197b"
REPOS = {
    "core": ("visual-reverse-engineering", "v1.0.0", BASE),
    "ppt": ("ppt-production-workbench", "v1.0.0", PPT),
    "video": ("video-production-workbench", "v1.0.0", VIDEO_BASE),
    "video-v1.0.1": ("video-production-workbench", "v1.0.1", VIDEO),
    "core-v1.1.0": ("visual-reverse-engineering", "v1.1.0", ENGINE),
}
S15 = {"s15-black-gold-engine": "createPbrMaterial",
       "s15-advanced-motion-engine": "createIdentity",
       "s15-broadcast-graphics": "createBroadcast"}
S12 = ("s12-cinematic-typography", "s12-title-card", "s12-pickem-transition",
       "s12-lower-third", "s12-motion-grammar", "s12-visual-integration")
BOOKS = {"P": "ppt/route.py", "U": "core/production.py", "M": "video/job.py",
         "L": "core/production.py", "E": "core/production.py"}


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def git(*args):
    return subprocess.check_output(["git", "-c", "credential.helper=", "-c",
                                    "core.autocrlf=false", *map(str, args)], encoding="utf8").strip()


def checkout(root, name, offline):
    repo, tag, commit = REPOS[name]
    target = root / name
    check(target.resolve() == target, "Linked repository: " + name)
    if not target.exists():
        check(not offline, "Missing repository: " + name)
        git("clone", "--branch", tag, "--depth", "1", OWNER + repo + ".git", target)
    check((target / ".git").resolve() == target / ".git", "Linked Git directory")
    check((target / ".git").is_dir(), "Expected independent checkout: " + name)
    check(git("-C", target, "rev-parse", "HEAD") == commit, "Commit mismatch: " + name)
    check(git("-C", target, "rev-parse", "refs/tags/" + tag + "^{commit}") == commit, "Tag mismatch: " + name)
    check(git("-C", target, "remote", "get-url", "origin") == OWNER + repo + ".git", "Origin mismatch: " + name)
    check(not git("-C", target, "status", "--porcelain", "--untracked-files=no"), "Tracked drift: " + name)


def route(root, name):
    if name in S15:
        return {"id": name, "entry": "core-v1.1.0/s15/index.ts", "export": S15[name],
                "commit": ENGINE, "requires": {"three": "0.186.1"}, "scope": "browser source"}
    if name in S12:
        result = json.loads(subprocess.check_output([sys.executable, "-I", "-B",
            str(root / "video-v1.0.1/scripts/resolve_central.py"), "--workflow", name], encoding="utf8"))
        result["entry"] = "core/" + result["entry"]
        return result
    if name in ("s12-fabric-motion", "s12-procedural-cloth", "s12-fabric-banner"):
        raise ValueError("FABRIC_ROUTE_RETIRED")
    raise ValueError("Unknown workflow: " + name)


def restore(root, offline=False):
    root = root.absolute()
    check(root.resolve() == root, "Linked suite directory")
    root.mkdir(parents=True, exist_ok=True)
    for name in REPOS:
        checkout(root, name, offline)
    old = runpy.run_path(str(root / "core/restore_workbenches.py"))
    if offline:
        old["core_cli"](root, "verify", "all", "--target", root / "core/assets")
        for name, (_, digest, size) in old["PACKS"].items():
            archive = root / "fresh-cache" / digest
            check(archive.stat().st_size == size and old["digest"](archive) == digest, name)
        subprocess.run([sys.executable, "-B", str(root / "core/production.py"), "verify", "all"],
                       cwd=root, check=True)
    else:
        old["restore"](root)
    receipt = {"repositories": REPOS, "protocols": BOOKS,
               "protocol_version": "v1.0.0", "workflows": [*S12, *S15],
               "asset_lock": "workbench-lock.json", "full_parity": False}
    path = root / "suite-lock.json"
    value = json.dumps(receipt, indent=2)
    check(path.resolve() == path, "Linked lock")
    if path.exists():
        check(path.read_text("utf8") == value, "Suite lock mismatch")
    else:
        with path.open("x", encoding="utf8") as stream:
            stream.write(value)
    return receipt


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--workflow")
    parser.add_argument("--book", choices=BOOKS)
    args = parser.parse_args()
    if args.workflow:
        if args.book not in (None, "M", "U"):
            parser.error("Motion source routing supports M or U")
        for name in REPOS:
            checkout(args.root.absolute(), name, True)
        result = route(args.root.absolute(), args.workflow)
        if args.book:
            checked = subprocess.check_output([sys.executable, "-B",
                str(args.root.absolute() / "core/production.py"), "verify", args.book], encoding="utf8")
            result["protocol"] = json.loads(checked)
        print(json.dumps(result))
    elif args.book:
        for name in REPOS:
            checkout(args.root.absolute(), name, True)
        subprocess.run([sys.executable, "-B", str(args.root.absolute() / "core/production.py"),
                        "verify", args.book], check=True)
        print(json.dumps({"book": args.book, "entry": BOOKS[args.book]}))
    else:
        print(json.dumps(restore(args.root, args.offline)))
