@echo off
setlocal

if exist "%~dp0.env" (
  for /f "usebackq tokens=1,* delims==" %%a in ("%~dp0.env") do (
    if not "%%a"=="" if not "%%a:~0,1%"=="#" set "%%a=%%b"
  )
)

java -jar "%~dp0backend\form-engine-backend-1.0.0.jar"
