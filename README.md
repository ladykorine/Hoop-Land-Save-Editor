# Hoop Land Save Editor

An unofficial desktop editor for Hoop Land season saves on Windows and Linux. Pick a slot and league, find a player and review changes before writing. Each save or restore creates a verified backup of the current league if it exists.

- Edit player attributes, potential, development, skills, accessories, nationality and contracts.
- Find career players before college and create unsigned pro free agents.
- Preview player appearance and league logos from your own installation and local save files.
- Adjust teams, league rules, sliders and career settings.

## Windows x64 preview

1. Extract the entire **HoopLandEditor-Windows-x64.zip** into a new folder. The GitHub source archive is for developers.
2. Finish any active game, close Hoop Land and let Steam finish syncing.
3. Double-click **HoopLandEditor.exe**. Keep the runtime and editor folders beside it.
4. Select a league, edit a player, then choose **Review & save → Back up & save**. Reopen the save in the game to verify it.

The preview is unsigned. No Python installation is required. Use **Save folder** if the game saves are missing. The usual location is

    %USERPROFILE%\AppData\LocalLow\Koality Game\Hoop Land\Season Saves

The editor checks Steam and its library folders. For a custom installation, use a shortcut or command like this one.

    HoopLandEditor.exe --game "D:\SteamLibrary\steamapps\common\Hoop Land"

Open **Backups** to restore an earlier league. Windows stores backups and cached graphics in %LOCALAPPDATA%\HoopLandEditor by default. Launch with --portable to use a data folder beside the executable. Keep that folder private and preserve it when upgrading. Share only the clean distribution ZIP. Run Check.cmd for a read-only diagnostic.

## Compatibility and privacy

See the [editing and recovery guide](GUIDE.md). Test on a copy first. The save format and art index target Hoop Land 1.20.3. Other game builds may have different formats. A compatible local installation is required for country data, new free agents and the full preview. Game images, fonts, city tables, Workshop downloads, caches and personal saves are excluded from the source and release builds.

The editor reads local files offline. It can read a league logo if the referenced image is available locally. The game and its assets belong to their respective owners. This project is independent of Koality Game.

## Run from source on Linux or Windows

Use 64-bit Python 3.12 in a virtual environment. On Linux, install the distribution's Qt WebEngine system dependencies if needed. The editor searches common Steam and Flatpak Steam locations and the game's Proton prefix on Linux.

    python -m pip install -r requirements.txt
    python editor/launch.py
    python editor/launch.py --check
    python tests/test_editor.py

Optional paths are --game, --saves and --storage. Use --portable instead of --storage to keep data next to the source folder. --check reads a league when available and uses temporary storage.

## Build a Windows ZIP

Run the following in a clean Python 3.12 environment on x64 Windows or Linux. The script downloads pinned Windows wheels and the embeddable Python runtime, checks their hashes, compiles the launcher and assembles a clean ZIP in dist.

    python -m pip install ziglang==0.13.0
    python windows/build.py

The [Windows workflow](.github/workflows/windows.yml) tests the extracted bundle and retains a temporary artifact on success. A workflow build does not publish a release. For distribution, use GitHub Releases with the tested ZIP and checksum. Keep the source, third-party licenses and corresponding dependency sources available.

## License

Original editor code is under the [MIT license](LICENSE). Third-party dependencies retain their own terms. See [components and notices](COMPONENTS.md).
