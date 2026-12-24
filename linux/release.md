# Hoop Land Save Editor for Linux

Download **HoopLandEditor-x86_64.AppImage** and the matching **.sha256** file. In the download folder, run the following commands.

    sha256sum -c HoopLandEditor-x86_64.AppImage.sha256
    chmod +x HoopLandEditor-x86_64.AppImage
    ./HoopLandEditor-x86_64.AppImage

Use a recent x86-64 Linux desktop. If FUSE is unavailable, add `--appimage-extract-and-run`. The editor reads graphics and league logos locally. A compatible Hoop Land 1.20.3 installation enables full previews, country data and free agent creation.

Close Hoop Land, let Steam sync and try a copied season first. The editor creates a verified backup before replacing a league. Keep your backups and local graphics cache private.

The repository README includes instructions for running from Python. Windows has not been tested with Hoop Land on a native Windows PC and is not formally supported.
