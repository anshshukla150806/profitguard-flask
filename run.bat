@echo off
cd /d "%~dp0"
echo Installing requirements (first time only)...
python -m pip install -r requirements.txt || py -m pip install -r requirements.txt
echo.
echo Starting Profit Guider. Keep this window open. Browser opens in 3 seconds...
start "" /b cmd /c "timeout /t 3 >nul && start http://127.0.0.1:5000"
python app.py || py app.py
pause
