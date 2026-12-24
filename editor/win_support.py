"""Windows-only Steam discovery and process checks."""
import ctypes as c
from ctypes import wintypes as w
import os
from pathlib import Path
import winreg


def steam_roots():
    for hive, key, name in [
        (winreg.HKEY_CURRENT_USER, r'Software\Valve\Steam', 'SteamPath'),
        (winreg.HKEY_LOCAL_MACHINE, r'SOFTWARE\WOW6432Node\Valve\Steam', 'InstallPath'),
        (winreg.HKEY_LOCAL_MACHINE, r'SOFTWARE\Valve\Steam', 'InstallPath'),
    ]:
        try:
            with winreg.OpenKey(hive, key) as handle:
                yield Path(winreg.QueryValueEx(handle, name)[0])
        except OSError:
            pass
    yield Path(os.environ.get('ProgramFiles(x86)', r'C:\Program Files (x86)'))/'Steam'
    yield Path(os.environ.get('ProgramFiles', r'C:\Program Files'))/'Steam'


class Process(c.Structure):
    _fields_ = [('size', w.DWORD), ('usage', w.DWORD), ('pid', w.DWORD),
                ('heap', c.c_size_t), ('module', w.DWORD), ('threads', w.DWORD),
                ('parent', w.DWORD), ('priority', w.LONG), ('flags', w.DWORD),
                ('exe', w.WCHAR * 260)]


def game_running():
    kernel = c.WinDLL('kernel32', use_last_error=True)
    snapshot = kernel.CreateToolhelp32Snapshot
    snapshot.argtypes = [w.DWORD, w.DWORD]
    snapshot.restype = w.HANDLE
    first, more = kernel.Process32FirstW, kernel.Process32NextW
    first.argtypes = more.argtypes = [w.HANDLE, c.POINTER(Process)]
    kernel.CloseHandle.argtypes = [w.HANDLE]
    handle = snapshot(2, 0)  # TH32CS_SNAPPROCESS
    if handle == w.HANDLE(-1).value:
        raise c.WinError(c.get_last_error())
    try:
        entry = Process()
        entry.size = c.sizeof(entry)
        found = first(handle, c.byref(entry))
        while found:
            if entry.exe.casefold() == 'hoop land.exe':
                return True
            found = more(handle, c.byref(entry))
        if c.get_last_error() != 18:  # ERROR_NO_MORE_FILES
            raise c.WinError(c.get_last_error())
        return False
    finally:
        kernel.CloseHandle(handle)
