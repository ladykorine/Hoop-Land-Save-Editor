# Bundled components

## Linux AppImage

The editor uses the MIT license. The AppImage contains CPython 3.12.13 from [python-build-standalone](https://github.com/astral-sh/python-build-standalone/releases/tag/20260623), PySide6 and Qt 6.11.3, python-lz4 4.4.5, LZ4 and the [AppImage runtime](https://github.com/AppImage/type2-runtime/tree/fedfad5). The input hashes are in linux/sha256.txt.

Run the AppImage with `--appimage-extract` in an empty folder to inspect the editor in `squashfs-root/usr/editor` and notices in `squashfs-root/usr/share/doc`. To test modified Qt libraries, replace compatible shared libraries and bindings under `usr/lib/python3.12/site-packages` in the extracted folder and run `./AppRun --check`. The Qt, Chromium and LZ4 references below apply to both packages.

## Windows preview

The original editor and launcher use the MIT license in LICENSE. The included runtime components keep their own terms. See the notices directory, runtime/LICENSE.txt and the distribution metadata in runtime. No game files, extracted game resources or save data are included.

* CPython 3.12.10, official Windows x64 embeddable package, with a custom module search path. https://www.python.org/downloads/release/python-31210/
* Qt 6.11.3, Qt WebEngine (including Chromium), PySide6 Essentials and Addons, and shiboken6 from Qt for Python. The ZIP selects dynamically loaded modules from the unmodified wheels and includes the Microsoft runtime DLLs supplied with them. See notices/LGPL-3.0-only.txt, notices/GPL-3.0-only.txt, notices/Chromium.txt and notices/ICU.txt. See https://doc.qt.io/qtforpython-6/licenses.html and https://doc.qt.io/qt-6/qtwebengine-licensing.html for third-party components. Upstream source trees are https://download.qt.io/archive/qt/6.11/6.11.3/submodules/ and https://code.qt.io/cgit/pyside/pyside-setup.git/ at 6.11.3.
* python-lz4 4.4.5 and LZ4. See notices/Python-LZ4.txt and notices/LZ4.txt. https://github.com/python-lz4/python-lz4 and https://github.com/lz4/lz4

The Qt libraries are used under the GNU Lesser General Public License version 3. Users may modify and replace these libraries and debug their changes. In a copy of the extracted ZIP, replace the corresponding DLLs, Python bindings and plugins under runtime/PySide6 and runtime/shiboken6 with compatible builds. Launch Check.cmd to test them. Editor scripts are in editor.

Before redistributing binaries, check third-party notices and make the matching library sources available as required. The build procedure and input checksums are in windows.
