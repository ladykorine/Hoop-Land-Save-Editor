"""Stage a Linux AppDir from checked downloads in a new temporary directory."""
from pathlib import Path
import re
import shutil
import subprocess

linux = Path(__file__).resolve().parent
repo = linux.parent
root = Path("AppDir")
usr = root/"usr"
app = usr/"editor"
std = usr/"lib/python3.12"
site = std/"site-packages"
qt = Path("qt")
py = Path("python")


def put(source, target):
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, target)
    target.chmod(0o755 if source.stat().st_mode & 0o111 else 0o644)


def package(file):
    put(file, site/file.relative_to(qt))


for name in ("AppRun", "HoopLandEditor.desktop"):
    put(linux/name, root/name)
(root/"AppRun").chmod(0o755)
put(repo/"windows/HoopLandEditor.svg", root/"HoopLandEditor.svg")
(root/".DirIcon").symlink_to("HoopLandEditor.svg")
put(py/"bin/python3.12", usr/"bin/python3.12")
shutil.copytree(py/"lib/python3.12", std, ignore=shutil.ignore_patterns(
    "site-packages", "__pycache__", "*.pyc", "*tkinter*", "idlelib", "test",
    "ensurepip", "turtledemo", "venv", "config-*", "_dbm.*.so"))
for module in ["lz4", "shiboken6"]:
    shutil.copytree(qt/module, site/module, ignore=shutil.ignore_patterns(
        "__pycache__", "*.pyc", "*.pyi", "frame"))
for path in qt.glob("*.dist-info/*"):
    if path.name in ("WHEEL", "METADATA"):
        package(path)
for path in (qt/"PySide6").glob("*.py"):
    package(path)
for module in "Core Gui Widgets WebChannel WebEngineCore WebEngineWidgets Network PrintSupport".split():
    package(qt/"PySide6"/("Qt"+module+".abi3.so"))
for path in (qt/"PySide6").glob("libpyside6*.so.*"):
    package(path)
q = qt/"PySide6/Qt"
package(q/"libexec/QtWebEngineProcess")
for path in (q/"resources").iterdir():
    package(path)
for path in (q/"translations/qtwebengine_locales").glob("en-*.pak"):
    package(path)
for folder in ("xcbglintegrations", "wayland-graphics-integration-client",
               "wayland-decoration-client", "wayland-shell-integration"):
    for path in (q/"plugins"/folder).glob("*.so"):
        package(path)
for plugin in ("platforms/libqwayland.so", "platforms/libqxcb.so", "platforms/libqoffscreen.so",
               "imageformats/libqjpeg.so", "imageformats/libqwebp.so",
               "platforminputcontexts/libcomposeplatforminputcontextplugin.so",
               "platforminputcontexts/libibusplatforminputcontextplugin.so"):
    package(q/"plugins"/plugin)


def dependencies(file):
    header = subprocess.check_output(["readelf", "-d", file], text=True)
    for name in re.findall(r"Shared library: \[(.*?)\]", header):
        if name not in found and (q/"lib"/name).exists():
            found.add(name)
            package(q/"lib"/name)
            dependencies(q/"lib"/name)


found = set()
for library in list((site/"PySide6").rglob("*.so*")) + [q/"libexec/QtWebEngineProcess"]:
    dependencies(library)

# Explicit list excludes caches, user saves, generated art and local configuration.
for name in ("agents.py", "art-index.json", "artwork.py", "edit.js", "editor.py", "index.html",
             "installation.py", "launch.py", "portrait.js", "season.py", "style.css", "ui.js"):
    put(repo/"editor"/name, app/name)
for name in ("LICENSE", "README.md", "GUIDE.md", "COMPONENTS.md"):
    put(repo/name, app/name)
put(linux/"PORTABLE.md", app/"PORTABLE.md")
docs = usr/"share/doc"
for directory in (linux/"notices", repo/"notices"):
    for notice in directory.glob("*.txt"):
        put(notice, docs/notice.name)
put(py/"lib/python3.12/LICENSE.txt", docs/"Python.txt")
for path in root.rglob("*"):
    if path.is_symlink() and not path.resolve().is_relative_to(root.resolve()):
        raise ValueError(f"External symlink: {path}")
    if path.name in {"cities.json", "countries.json", "local-art-v1.json"} or path.name.endswith(
            (".bak", ".pyc", ".ttf", ".png", ".unity3d", "_LEAGUE_SAVE_FILE")):
        raise ValueError(f"Unexpected file: {path}")
