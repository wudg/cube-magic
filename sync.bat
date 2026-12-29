@echo off
:: 使用 PowerShell 获取当前日期（格式：YYYYMMDD）
for /f %%d in ('powershell -command "Get-Date -Format 'yyyyMMdd'"') do set "currentDate=%%d"

:: ====================== 设置代理 ======================
git config --global http.proxy http://127.0.0.1:10809
git config --global https.proxy https://127.0.0.1:10809

:: 执行 Git 命令
git add .
git commit -m "%currentDate%"
git pull
git push

:: ====================== 提交完成，取消代理 ======================
git config --global --unset http.proxy
git config --global --unset https.proxy

echo Done!