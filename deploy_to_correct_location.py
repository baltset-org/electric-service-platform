#!/usr/bin/env python3
import paramiko

hostname = "vh412.timeweb.ru"
username = "ci87380"
password = "4Tnndd4d7"
port = 22

print("🚀 Деплой приложения в правильную директорию ~/public_html/app...")

try:
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    print(f"Подключение к {username}@{hostname}...")
    client.connect(hostname, port=port, username=username, password=password)
    print("✅ Подключено!")
    
    # Копируем файлы из неправильной директории в правильную
    deploy_command = """
echo "=== Создание директории ~/public_html/app ==="
mkdir -p ~/public_html/app

echo "=== Бэкап существующих файлов ==="
if [ -d ~/public_html/app ] && [ "$(ls -A ~/public_html/app)" ]; then
    BACKUP_DIR=~/backups/app_$(date +%Y%m%d_%H%M%S)
    mkdir -p "$BACKUP_DIR"
    cp -r ~/public_html/app/* "$BACKUP_DIR/" 2>/dev/null || true
    echo "Бэкап создан в: $BACKUP_DIR"
fi

echo "=== Копирование файлов из ~/baltset.ru/public_html/app ==="
cp -r ~/baltset.ru/public_html/app/* ~/public_html/app/

echo "=== Установка прав доступа ==="
chmod 755 ~/public_html/app
cd ~/public_html/app
find . -type f -exec chmod 644 {} \;
find . -type d -exec chmod 755 {} \;

echo "=== Проверка файлов ==="
ls -la ~/public_html/app/

echo "✅ Деплой завершён!"
"""
    
    print(f"\n📝 Выполнение деплоя...")
    stdin, stdout, stderr = client.exec_command(deploy_command)
    exit_status = stdout.channel.recv_exit_status()
    
    output = stdout.read().decode('utf-8')
    error = stderr.read().decode('utf-8')
    
    if output:
        print(output)
    if error:
        print(f"Предупреждения: {error}")
    
    client.close()
    print("\n✅ Деплой завершён!")
        
except Exception as e:
    print(f"❌ Ошибка: {e}")

print("\n🌐 Проверка сайта...")
import subprocess
result = subprocess.run(["curl", "-I", "https://baltset.ru/app/"], capture_output=True, text=True)
print(result.stdout)

if "200" in result.stdout:
    print("✅ Сайт работает!")
elif "404" in result.stdout:
    print("⚠️ 404 - файлы не найдены")
elif "403" in result.stdout:
    print("⚠️ 403 - проблема с правами доступа")
