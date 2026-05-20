@REM ----------------------------------------------------------------------------
@REM Maven Start Up Batch script (Windows)
@REM ----------------------------------------------------------------------------
@IF "%__MVNW_ARG0_NAME__%"=="" (SET "MVN_CMD=mvn.cmd") ELSE (SET "MVN_CMD=%__MVNW_ARG0_NAME__%")
@SET MAVEN_PROJECTBASEDIR=%~dp0
@SET MVNW_REPODIR=%USERPROFILE%\.m2\wrapper\dists
@SET MVNW_DIST_URL=https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.9/apache-maven-3.9.9-bin.zip
@SET MVNW_DIST_PATH=%MVNW_REPODIR%\apache-maven-3.9.9-bin
@SET MVNW_ZIP=%MVNW_REPODIR%\apache-maven-3.9.9-bin.zip

@IF EXIST "%MVNW_DIST_PATH%\bin\mvn.cmd" GOTO USE_CACHED

@ECHO Downloading Maven 3.9.9...
@IF NOT EXIST "%MVNW_REPODIR%" @MKDIR "%MVNW_REPODIR%"
@powershell -Command "Invoke-WebRequest -Uri '%MVNW_DIST_URL%' -OutFile '%MVNW_ZIP%'"
@powershell -Command "Expand-Archive -Path '%MVNW_ZIP%' -DestinationPath '%MVNW_REPODIR%' -Force"
@IF NOT EXIST "%MVNW_DIST_PATH%" @RENAME "%MVNW_REPODIR%\apache-maven-3.9.9" "apache-maven-3.9.9-bin"

:USE_CACHED
@SET "JAVA_HOME=%JAVA_HOME%"
@"%MVNW_DIST_PATH%\bin\mvn.cmd" %*
