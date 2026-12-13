; Custom NSIS installer script fragments for RemoteLink
; This file is intentionally minimal — add custom pages or registry keys here as needed.

; Example: add startup registry entry (disabled by default)
; !macro customInstall
;   WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "RemoteLink" "$INSTDIR\RemoteLink.exe --hidden"
; !macroend
