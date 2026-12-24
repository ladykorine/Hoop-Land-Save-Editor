# Hoop Land Season Editor for Linux

This unofficial AppImage is for x86-64 Linux desktops. The editor runs locally and needs no system Python, pip, Qt or installation step. It expects a recent Linux desktop with glibc 2.34 or newer, a working Wayland or X11 session, standard graphics libraries, NSS, and Chromium user namespace support. Some X11 desktops need the xcb-cursor library.

## Start

Mark the file executable in its properties, then double-click it. Or run these commands from the download folder.

```sh
chmod +x HoopLandEditor-x86_64.AppImage
./HoopLandEditor-x86_64.AppImage
```

If FUSE mounting is unavailable, use `./HoopLandEditor-x86_64.AppImage --appimage-extract-and-run`. For an offline startup check, pass `--check`. It opens the picker and tries to render a local league without writing to the save.

## Find the game

The editor checks native Steam and Flatpak Steam libraries for Hoop Land. The tested game data is the Linux Proton installation of the Windows 1.20.3 build. The app reads its graphics, fonts and locations locally. Logos come from the Workshop Images folder beside Season Saves. Unsupported game versions can limit previews, country editing and free agent creation. Choose **Save folder** to open another save directory. To specify both directories, use the following command with your own paths.

```sh
./HoopLandEditor-x86_64.AppImage --game "/path/to/steamapps/common/Hoop Land" --saves "/path/to/Hoop Land/Season Saves"
```

Finish any active game, close Hoop Land and let Steam sync before saving. Use **Review & save** to check edits. The editor backs up the original league before writing. **Backups** lets you restore it.

## Where personal files go

Normally backups and the graphics cache use the current user's local data directory, usually `~/.local/share/HoopLandEditor/`. This keeps the installed and portable versions' backup history together when they open the same save directory.

To carry those files on a writable drive, run `./HoopLandEditor-x86_64.AppImage --portable`. A private `.AppImage.data` folder is then created next to the executable. Keep the same filename and bring that folder along to retain the same local data. Backup history is grouped by the absolute save location. This option does not relocate Steam saves.

For sharing, separate the AppImage from all private folders. The graphics cache contains local image and font data. Backups contain save files. The AppImage itself includes the editor source, a generic icon, a game bundle lookup index and bundled runtime components. It does not include Hoop Land artwork, team or league logos, game fonts, saves, personal configuration or extracted geography tables.

Use `--appimage-extract` in an empty directory to inspect the contents. Readable editor source and component information are under `squashfs-root/usr/editor`. Dependency notices are under `squashfs-root/usr/share/doc`. Check the component terms and source availability before public distribution.
