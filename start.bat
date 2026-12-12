@echo off
cd /d "%~dp0"
echo Starting Wheel of Fate 2.0 with ParrotAI image server...
echo Open http://127.0.0.1:8000 in your browser once ready.
python -u parrot\app.py
pause
