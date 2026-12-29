"""Public VPI protocol reader and production routing. MIT, Khazix0616."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import xml.etree.ElementTree as ET
from zipfile import ZipFile

import preview_cli

CORE = Path(__file__).resolve().parent
ROOT = CORE.parent
VERSION = "v1.0.0"
BOOKS = {"P": "s13-static-gold", "U": "s12-black", "M": "s13-dynamic-blue-gold",
         "L": "s13-static-gold", "E": "s13-static-gold"}


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(path):
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def checkout(folder):
    def git(*args):
        return subprocess.check_output(["git", "-C", str(folder), *args], text=True).strip()
    head = git("rev-parse", "HEAD")
    require(head == git("rev-parse", "refs/tags/" + VERSION + "^{commit}"), "Version mismatch")
    require(not git("status", "--porcelain", "--untracked-files=no"), "Tracked source drift")
    return head


def reader(book):
    directory = CORE / "protocols"
    registry = json.loads((directory / "registry.json").read_text("utf8"))
    require(registry["version"] == VERSION, "Protocol version")
    record = registry["books"][book]
    files = {}
    for name, sha in record["files"].items():
        path = directory / name
        require(path.parent == directory and digest(path) == sha, "Protocol drift: " + name)
        files[path.suffix] = path
    with ZipFile(files[".docx"]) as doc:
        xml = ET.fromstring(doc.read("word/document.xml"))
    body = ["".join(t.text or "" for t in para.findall(".//{*}t")) for para in xml.findall(".//{*}p")]
    require(body == files[".txt"].read_text("utf8").splitlines(), "DOCX/TXT mismatch")
    require(len(body) == record["paragraphs"] and VERSION in body[2], "Incomplete protocol")
    return len(body)


def execute(book, query, ffprobe):
    paragraphs = reader(book)
    commit = checkout(CORE)
    for folder in ("ppt", "video"):
        project = ROOT / folder
        checkout(project)
        lock = json.loads((project / "core.lock.json").read_text("utf8"))
        require(lock["commit"] == commit and lock["tag"] == VERSION, "Adapter version mismatch")
    route = preview_cli.resolve(query)
    pack = route["pack"]
    catalog = preview_cli.index()
    preview_cli.verify(CORE / "assets" / pack, catalog["packs"][pack])
    result = {"version": VERSION, "book": book, "paragraphs": paragraphs,
              "route": route["id"], "files": route["files"], "pack": pack,
              "sha256": catalog["packs"][pack]["sha256"]}
    if book == "P" or book == "M":
        project = ROOT / ("ppt" if book == "P" else "video")
        adapter = "adapter.py" if book == "P" else "verify_clip.py"
        args = [sys.executable, "-I", "-B", "-c",
                "import runpy,sys;from pathlib import Path;p=Path(sys.argv.pop(1));"
                "sys.path.insert(0,str(p.parent));runpy.run_path(str(p),run_name='__main__')",
                str(project / adapter), str(CORE), str(CORE / "assets"), route["id"]]
        if book == "M":
            args.extend(["--ffprobe", ffprobe])
        result["adapter"] = json.loads(subprocess.check_output(args, text=True, encoding="utf8"))
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["verify", "run"])
    parser.add_argument("book", choices=[*BOOKS, "all"])
    parser.add_argument("query", nargs="?")
    parser.add_argument("--ffprobe", default="ffprobe")
    args = parser.parse_args()
    if args.book == "all" and args.query:
        parser.error("Select a single protocol for a custom query")
    if args.action == "run" and args.book in ("E", "all"):
        parser.error("E is the compliance gate. Use verify E or verify all.")
    for key in BOOKS if args.book == "all" else [args.book]:
        if args.action == "verify":
            result = {"book": key, "paragraphs": reader(key), "commit": checkout(CORE)}
        else:
            result = execute(key, args.query or BOOKS[key], args.ffprobe)
        print(json.dumps(result, ensure_ascii=False))
