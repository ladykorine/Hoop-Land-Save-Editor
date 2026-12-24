# Hoop Land Save Editor

A Linux-first desktop editor for Hoop Land season saves. Pick a save slot and league, find a player, and review your changes before saving. The editor makes and verifies a backup before replacing a league file.

**Linux is the primary platform. Windows has not been tested with Hoop Land on a native Windows PC and is not formally supported.** Automated Windows checks cover packaging, startup and synthetic saves only.

- Edit attributes, potential, development, skills, accessories, nationality and contracts.
- Find career players before college and create unsigned pro free agents.
- Preview players and league logos using your own game installation and local files.
- Adjust teams, league rules, sliders and career settings.

## Linux quick start

Download **HoopLandEditor-x86_64.AppImage** from [Releases](https://github.com/ladykorine/Hoop-Land-Save-Editor/releases). No system Python or Qt installation is needed. Open a terminal in the download folder and run these commands.

```sh
chmod +x HoopLandEditor-x86_64.AppImage
./HoopLandEditor-x86_64.AppImage
```

If FUSE is unavailable, run `./HoopLandEditor-x86_64.AppImage --appimage-extract-and-run`. The AppImage targets recent x86-64 Linux desktops with X11 or Wayland. See [Linux requirements and troubleshooting](linux/PORTABLE.md).

The editor looks for Steam, Flatpak Steam, additional library folders and the Proton save directory. Choose **Save folder** to browse manually. For a custom installation, replace both example paths.

```sh
./HoopLandEditor-x86_64.AppImage --game "/path/to/steamapps/common/Hoop Land" --saves "/path/to/Hoop Land/Season Saves"
```

## Edit safely

1. Finish any active game, close Hoop Land and let Steam sync. Test on a copy first.
2. Choose a save slot, league and player. Make your edits, then select **Review & save → Back up & save**.
3. Reopen the league in Hoop Land to verify it. Use **Backups** in the editor to restore an earlier league.

Linux backups and cached graphics normally live in `~/.local/share/HoopLandEditor/`. To keep them beside the AppImage, pass `--portable` as the first option. Keep that data folder private. See the [editing and recovery guide](GUIDE.md).

## Run with Python on any compatible desktop

Download **Code → Download ZIP** and extract it, or clone the repository. Open a terminal in the folder containing `requirements.txt`. Use 64-bit CPython 3.12 with pip and venv. You need a graphical desktop and compatible PySide6, Qt WebEngine and lz4 packages. Other platforms are unverified.

Create and activate a virtual environment once per installation. Choose the commands for your shell.

**Linux, macOS or another POSIX shell**

```sh
python3.12 -m venv .venv
. .venv/bin/activate
```

**Windows PowerShell**

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**Windows Command Prompt**

```bat
py -3.12 -m venv .venv
.venv\Scripts\activate.bat
```

**All platforms** — install the dependencies once, then start the editor.

```sh
python -m pip install -r requirements.txt
python editor/launch.py
```

On subsequent launches, reactivate the environment and run only `python editor/launch.py`. You can also skip activation by replacing `python` in both commands with `.venv/bin/python` on POSIX or `.\.venv\Scripts\python.exe` on Windows.

For a read-only startup check, run `python editor/launch.py --check`. If the editor cannot find the game or saves, pass explicit paths. This is particularly important outside Linux and Windows.

```sh
python editor/launch.py --game "/path/to/Hoop Land" --saves "/path/to/Season Saves"
```

Use `--storage "/path/to/editor-data"` for a custom backup and cache directory. From source, `--portable` uses a private `data` folder in the repository. Close Hoop Land manually before editing, especially on platforms without process detection.

## Experimental Windows preview

Windows is not formally supported. If you try the unsigned ZIP, extract the entire archive before running **HoopLandEditor.exe**. The usual saves folder is `%USERPROFILE%\AppData\LocalLow\Koality Game\Hoop Land\Season Saves`. Backups and cached art default to `%LOCALAPPDATA%\HoopLandEditor`. See [Windows notes](windows/Readme.txt).

## Compatibility and privacy

The editor targets Hoop Land 1.20.3. It works offline and reads graphics, fonts and locations from a compatible local game installation. Missing or changed game files can limit previews, country editing and free agent creation. League logos require the referenced local images. Game assets, saves, caches and extracted city tables are excluded from the distribution.

This is an unofficial fan project independent of Koality Game. Original editor code uses the [MIT license](LICENSE). Dependencies keep their own terms. See [components and notices](COMPONENTS.md).

## Development

After installing the Python dependencies, run `python tests/test_editor.py`. The tests use temporary files.

- On x86-64 Linux, use Python 3.12, pip, Bash, curl, tar, binutils and squashfs-tools. Run `bash linux/build.sh` to create the AppImage and SHA-256 checksum in `dist/`. The script verifies downloaded inputs against [pinned hashes](linux/sha256.txt).
- For the experimental Windows ZIP, install `ziglang==0.13.0` with pip and run `python windows/build.py`.

## AI Disclosure

Developed entirely with the use of OpenAI Astra 6.3. 
