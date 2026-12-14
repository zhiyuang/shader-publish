"""Build the shared Claude and Codex skill archive from the repository root."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
NAME = "shader-publish"


def package():
    output = ROOT / "out"
    output.mkdir(exist_ok=True)
    target = output / f"{NAME}.zip"
    with TemporaryDirectory(dir=output) as staging:
        archive = Path(staging) / target.name
        with ZipFile(archive, "w", ZIP_DEFLATED) as bundle:
            for doc in ("SKILL.md", "SKILL.zh-CN.md", "README.md"):
                bundle.write(ROOT / doc, f"{NAME}/{doc}")
            for folder in ("agents", "assets", "references", "scripts", "examples"):
                for path in sorted((ROOT / folder).rglob("*")):
                    rel = path.relative_to(ROOT)
                    if any(part.startswith(".") or part in {"build", "__pycache__", "node_modules"}
                           for part in rel.parts):
                        continue
                    if path.is_file() and not path.is_symlink():
                        bundle.write(path, NAME / rel)
        archive.replace(target)
    print(target)


if __name__ == "__main__":
    package()
