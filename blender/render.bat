@echo off
REM Lantern Night world test: renders 240 frames at 1080p, then joins them into an MP4.
REM Usage: render.bat [path\to\blender.exe]
cd /d "%~dp0"
set BLENDER=%~1
if "%BLENDER%"=="" set BLENDER=blender
"%BLENDER%" -b -P scene.py -- 0:240 renders/f_#.png 128 1920 1080
"%BLENDER%" -b -P encode.py -- renders lantern-night.mp4 30
echo Done: %~dp0lantern-night.mp4
