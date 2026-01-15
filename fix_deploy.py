#!/usr/bin/env python3
import paramiko

hostname = "vh412.timeweb.ru"
username = "ci87380"
password = "4Tnndd4d7"
port = 22

print("🔧 Проверка и исправление деплоя...")

try:
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    print(f"Подключение к {username}@{hostname}...")
    client.connect(hostname, port=port, username=username, password=password)
    print("✅ Подключено!")
    
    fix_command = """
echo "=== Проверка прав родительской директории ==="
ls -ld ~/public_html

echo "=== Копирование ВСЕХ файлов включая скрытые ==="
cp -r ~/baltset.ru/public_html/app/. ~/public_html/app/

echo "=== Проверка .htaccess ==="
ls -la ~/public_html/app/.htaccess 2>/dev/null || echo ".htaccess не найден"

echo "=== Установка прав на родительскую директорию ==="
chmod 755 ~/public_html

echo "=== Установка прав на app директорию ==="
chmod 755 ~/public_html/app

echo "=== Установка прав на все файлы ==="
cd ~/public_html/app
find . -type f -exec chmod 644 {} \;
find . -type d -exec chmod 755 {} \;

echo "=== Проверка всех файлов ==="
ls -la ~/public_html/app/

echo "=== Проверка родительских прав ==="
ls -ld ~/public_html
ls -ld ~/public_html/app
"""
    
    print(f"\n📝 Исправление прав...")
    stdin, stdout, stderr = client.exec_command(fix_command)
    exit_status = stdout.channel.recv_exit_status()
    
    output = stdout.read().decode('utf-8')
    error = stderr.read().decode('utf-8')
    
    if output:
        print(output)
    if error:
        print(f"Предупреждения: {error}")
    
    client.close()
        
except Exception as e:
    print(f"❌ Ошибка: {e}")

print("\n🌐 Проверка сайта...")
import subprocess
result = subprocess.run(["curl", "-I", "https://baltset.ru/app/"], capture_output=True, text=True)
print(result.stdout)

if "200" in result.stdout:
    print("\n✅ УСПЕХ! Сайт работает на https://baltset.ru/app/")
elif "404" in result.stdout:
    print("\n⚠️ 404 - файлы не найдены")
elif "403" in result.stdout:
    print("\n⚠️ 403 - всё ещё проблема с правами")
