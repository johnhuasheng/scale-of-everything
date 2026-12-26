@echo off
chcp 65001 >nul
title 尺度之旅 — Scale of Everything 一键启动器
cd /d "%~dp0"

echo ================================================================
echo   尺度之旅 — Scale of Everything (跨62个数量级3D数字科学博物馆)
echo ================================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js 环境，请先安装 Node.js 18+ ^(https://nodejs.org/^)
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/2] 首次运行，正在安装项目依赖...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 依赖安装失败，请检查网络连接。
        pause
        exit /b 1
    )
)

if not exist "public\models\human_figure.glb" (
    call node scripts/generateAssets.mjs
)

if not exist "public\data\science-database.json" (
    call node scripts/exportScienceJson.mjs
)

echo [启动] 正在启动本地三维探索服务器并自动打开浏览器...
start "" "http://localhost:5173"
call npm run dev
pause
