@echo off
cd /d "%~dp0"
.\backend\.venv\Scripts\python.exe -c "import subprocess, re; out=subprocess.check_output(['netstat','-ano','-p','TCP'], text=True); pids={m.group(1) for line in out.splitlines() if ':8000 ' in line or ':5173 ' in line for m in [re.search(r'LISTENING\s+(\d+)', line)] if m}; [subprocess.run(['taskkill','/F','/PID',p], capture_output=True) for p in pids]; print('Stopped AegisVault local servers.')"
