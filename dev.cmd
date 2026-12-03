@echo off
cd /d "%~dp0"
echo Star Leap Hub - dev server di http://localhost:3001
node "node_modules\next\dist\bin\next" dev --port 3001
