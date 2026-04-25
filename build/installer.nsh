!macro customInit
  ; Force close any running WordReview Engine instance before installation
  DetailPrint "Checking for running WordReview Engine..."
  ExecWait 'taskkill /F /IM "WordReview Engine.exe" /T' $0
  Sleep 1500
!macroend

; If installation is cancelled or fails, make sure no app process is left behind
Function .onInstFailed
  ExecWait 'taskkill /F /IM "WordReview Engine.exe" /T' $0
FunctionEnd

!macro customUnInstall
  ; Close app before uninstall to prevent "file in use" errors
  ExecWait 'taskkill /F /IM "WordReview Engine.exe" /T' $0
  Sleep 1000
!macroend
