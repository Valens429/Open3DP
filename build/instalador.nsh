; Registra Open3DP como opción para abrir imágenes. Windows deja al usuario elegir el predeterminado.
!include LogicLib.nsh

!macro RegistrarTipo PROGID NOMBRE ICONO
  WriteRegStr SHCTX "Software\Classes\${PROGID}" "" "${NOMBRE}"
  WriteRegStr SHCTX "Software\Classes\${PROGID}\DefaultIcon" "" "${ICONO}"
  WriteRegStr SHCTX "Software\Classes\${PROGID}\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
!macroend

!macro RegistrarExtension EXT PROGID
  WriteRegStr SHCTX "Software\Classes\${EXT}\OpenWithProgids" "${PROGID}" ""
  WriteRegStr SHCTX "Software\Open3DP\Capabilities\FileAssociations" "${EXT}" "${PROGID}"
  WriteRegStr SHCTX "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\SupportedTypes" "${EXT}" ""
!macroend

!macro customInstall
  ; Nombres que verá Windows, en español o en inglés según su idioma.
  IntOp $R0 $LANGUAGE & 0x3FF
  ${If} $R0 == 10
    StrCpy $R1 "Imagen"
    StrCpy $R2 "Proyecto Open3DP"
    StrCpy $R3 "Editor de dibujo 2D y 3D"
  ${Else}
    StrCpy $R1 "Image"
    StrCpy $R2 "Open3DP project"
    StrCpy $R3 "2D and 3D drawing editor"
  ${EndIf}
  !insertmacro RegistrarTipo "Open3DP.Imagen" "$R1" "$INSTDIR\resources\imagen.ico,0"
  !insertmacro RegistrarTipo "Open3DP.Proyecto" "$R2" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  !insertmacro RegistrarExtension ".png" "Open3DP.Imagen"
  !insertmacro RegistrarExtension ".jpg" "Open3DP.Imagen"
  !insertmacro RegistrarExtension ".jpeg" "Open3DP.Imagen"
  !insertmacro RegistrarExtension ".webp" "Open3DP.Imagen"
  !insertmacro RegistrarExtension ".o3dp" "Open3DP.Proyecto"
  WriteRegStr SHCTX "Software\Classes\.o3dp" "" "Open3DP.Proyecto"
  WriteRegStr SHCTX "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  WriteRegStr SHCTX "Software\Open3DP\Capabilities" "ApplicationName" "Open3DP"
  WriteRegStr SHCTX "Software\Open3DP\Capabilities" "ApplicationDescription" "$R3"
  WriteRegStr SHCTX "Software\RegisteredApplications" "Open3DP" "Software\Open3DP\Capabilities"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend

!macro customUnInstall
  DeleteRegKey SHCTX "Software\Classes\Open3DP.Imagen"
  DeleteRegKey SHCTX "Software\Classes\Open3DP.Proyecto"
  DeleteRegValue SHCTX "Software\Classes\.png\OpenWithProgids" "Open3DP.Imagen"
  DeleteRegValue SHCTX "Software\Classes\.jpg\OpenWithProgids" "Open3DP.Imagen"
  DeleteRegValue SHCTX "Software\Classes\.jpeg\OpenWithProgids" "Open3DP.Imagen"
  DeleteRegValue SHCTX "Software\Classes\.webp\OpenWithProgids" "Open3DP.Imagen"
  DeleteRegKey SHCTX "Software\Classes\.o3dp"
  DeleteRegKey SHCTX "Software\Classes\Applications\${APP_EXECUTABLE_FILENAME}"
  DeleteRegKey SHCTX "Software\Open3DP"
  DeleteRegValue SHCTX "Software\RegisteredApplications" "Open3DP"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
