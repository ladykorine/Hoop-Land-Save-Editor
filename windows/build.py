"""Build the portable x64 ZIP on Linux or Windows with Python 3.12+ and Zig 0.13."""
from hashlib import sha256
from pathlib import Path
from shutil import copy2, which
from zipfile import ZipFile, ZIP_DEFLATED
from urllib.request import urlopen
import os, subprocess, sys, tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
WORK = Path(os.environ.get("BUILD_DIR", ROOT/"build")).resolve()
OUTPUT = ROOT/"dist"
SOURCE = "agents.py art-index.json artwork.py edit.js editor.py index.html installation.py launch.py portrait.js season.py style.css ui.js win_support.py".split()
MODULES = "Core Gui Widgets Network PrintSupport WebChannel WebEngineCore WebEngineWidgets".split()
LIBS = MODULES + "OpenGL OpenGLWidgets Positioning Qml QmlModels QmlWorkerScript Quick QuickWidgets Svg QmlMeta QmlCore QmlNetwork".split()


def inputs():
    WORK.mkdir(exist_ok=True, parents=True)
    manifest = {}
    for line in (HERE/"sha256.txt").read_text().splitlines():
        digest, name = line.split()
        manifest[WORK/name] = digest
    python = WORK/"python.zip"
    if not python.exists():
        with urlopen("https://www.python.org/ftp/python/3.12.10/python-3.12.10-embed-amd64.zip",timeout=90) as response:
            python.write_bytes(response.read())
    if any(not p.exists() for p in manifest):
        subprocess.run([sys.executable,"-m","pip","download","--only-binary=:all:",
                        "--platform","win_amd64","--python-version","312","--implementation","cp",
                        "--dest",str(WORK/"wheels"),"-r",str(ROOT/"requirements.txt")],check=True)
    for p, digest in manifest.items():
        if sha256(p.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Unexpected contents in {p}")
    return manifest


def include(name):
    folder, _, f = name.partition("/")
    if ".dist-info" in folder:
        return f == "METADATA" or f.startswith("licenses/")
    if folder in ("shiboken6","lz4"):
        return f.endswith((".pyd",".dll",".py"))
    if folder != "PySide6":
        return False
    if "/" not in f:
        return (f.endswith(".py") or f in {"pyside6.abi3.dll","QtWebEngineProcess.exe","opengl32sw.dll"}
                or f in {"Qt"+mod+".pyd" for mod in MODULES}
                or f in {"Qt6"+mod+".dll" for mod in LIBS}
                or f.startswith(("msvcp","vcruntime","concrt")))
    if f.startswith("resources/"):
        return ".debug." not in f and "devtools" not in f
    return f.startswith(("translations/qtwebengine_locales/en-","plugins/styles/")) or f in {
        "plugins/platforms/qwindows.dll","plugins/platforms/qoffscreen.dll",
        "plugins/imageformats/qjpeg.dll","plugins/imageformats/qwebp.dll",
        "plugins/imageformats/qico.dll","plugins/imageformats/qsvg.dll"}


def assemble(dest, files):
    zig = os.environ.get("ZIG") or which("zig")
    if not zig:
        import ziglang
        zig = str(Path(ziglang.__file__).with_name("zig.exe" if os.name=="nt" else "zig"))
    res = WORK/"icon.res"
    subprocess.run([zig,"rc","/fo",str(res),"launcher.rc"],cwd=HERE,check=True)
    subprocess.run([zig,"cc","-target","x86_64-windows-gnu","-municode","-Wl,--subsystem,windows",
                    "-Os","-s","launcher.c",str(res),"-o",str(dest/"HoopLandEditor.exe")],cwd=HERE,check=True)
    runtime = dest/"runtime"
    for path in files:
        with ZipFile(path) as archive:
            for name in archive.namelist():
                if path.suffix == ".zip" or include(name):
                    archive.extract(name,runtime)
    (runtime/"python312._pth").write_text("python312.zip\n.\n../editor\n",encoding="ascii")
    (dest/"editor").mkdir()
    for name in SOURCE:
        copy2(ROOT/"editor"/name,dest/"editor")
    for name in ["LICENSE","GUIDE.md","COMPONENTS.md"]:
        copy2(ROOT/name,dest)
    (dest/"notices").mkdir()
    for path in (ROOT/"notices").glob("*.txt"):
        copy2(path,dest/"notices")
    for name in ["Readme.txt","Check.cmd"]:
        (dest/name).write_bytes((HERE/name).read_text(encoding="utf-8").replace("\n","\r\n").encode())


def main():
    files = inputs()
    OUTPUT.mkdir(exist_ok=True)
    result = OUTPUT/"HoopLandEditor-Windows-x64.zip"
    with tempfile.TemporaryDirectory(dir=WORK) as tmp:
        folder = Path(tmp)/"HoopLandEditor"
        folder.mkdir()
        assemble(folder,files)
        with ZipFile(result,"w",compression=ZIP_DEFLATED,compresslevel=6) as archive:
            for file in sorted(folder.rglob("*")):
                if file.is_file():
                    archive.write(file,file.relative_to(tmp))
    checksum = sha256(result.read_bytes()).hexdigest()
    result.with_suffix(".zip.sha256").write_text(f"{checksum}  {result.name}\n")
    print(result,checksum)


if __name__ == "__main__":
    main()
