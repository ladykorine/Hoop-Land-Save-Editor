#define UNICODE
#include <windows.h>
#include <wchar.h>
#include <strsafe.h>

// No shell and no reliance on PATH, the working directory or a system Python.
int WINAPI wWinMain(HINSTANCE instance, HINSTANCE previous, PWSTR args, int show) {
    static WCHAR dir[32768], python[32768], cmd[32768];
    DWORD n = GetModuleFileNameW(NULL, dir, ARRAYSIZE(dir));
    WCHAR *last = wcsrchr(dir, L'\\');
    if (!n || n >= ARRAYSIZE(dir) || !last) goto error;
    *last = 0;
    if (FAILED(StringCchPrintfW(python, ARRAYSIZE(python), L"%ls\\runtime\\pythonw.exe", dir)) ||
        FAILED(StringCchPrintfW(cmd, ARRAYSIZE(cmd), L"\"%ls\" -I -B \"%ls\\editor\\launch.py\" %ls", python, dir, args)))
        goto error;
    STARTUPINFOW si = {sizeof(si)};
    PROCESS_INFORMATION pi = {0};
    if (!CreateProcessW(python, cmd, NULL, NULL, FALSE, 0, NULL, dir, &si, &pi)) goto error;
    CloseHandle(pi.hThread);
    WaitForSingleObject(pi.hProcess, INFINITE);
    DWORD code = 1;
    GetExitCodeProcess(pi.hProcess, &code);
    CloseHandle(pi.hProcess);
    if (!code || wcsstr(args, L"--check")) return code;
error:
    MessageBoxW(NULL, L"Extract the entire ZIP before starting the editor. Run Check.cmd in the extracted folder for diagnostics.",
                L"Hoop Land Editor could not start", MB_OK | MB_ICONERROR);
    return 1;
}
