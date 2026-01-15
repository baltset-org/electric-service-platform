#!/usr/bin/env python3
import paramiko

hostname = "vh412.timeweb.ru"
username = "ci87380"
password = "4Tnndd4d7"
port = 22

print("🔍 Поиск корневой директории сайта baltset.ru...")

try:
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    print(f"Подключение к {username}@{hostname}...")
    client.connect(hostname, port=port, username=username, password=password)
    print("✅ Подключено!")
    
    # Ищем где находится реальный веб-корень
    check_command = """
echo "=== Поиск директорий baltset.ru ==="
find /home/c/ci87380 -maxdepth 4 -type d -name "*baltset*" 2>/dev/null
echo ""
echo "=== Проверка public_html ==="
ls -la ~/public_html 2>/dev/null || echo "~/public_html не найден"
echo ""
echo "=== Проверка структуры baltset.ru ==="
ls -la ~/baltset.ru/public_html/ 2>/dev/null || echo "~/baltset.ru/public_html не найден"
echo ""
echo "=== Создание тестового файла для проверки ==="
echo "<?php phpinfo(); ?>" > ~/baltset.ru/public_html/test_app.php 2>/dev/null && echo "Тестовый файл создан в ~/baltset.ru/public_html/test_app.php" || echo "Не удалось создать тестовый файл"
echo ""
echo "=== Проверка WordPress ==="
ls ~/baltset.ru/public_html/ | grep -E "wp-|index.php" || echo "WordPress не найден"
"""
    
    print(f"\n📝 Выполнение проверки...")
    stdin, stdout, stderr = client.exec_command(check_command)
    exit_status = stdout.channel.recv_exit_status()
    
    output = stdout.read().decode('utf-8')
    error = stderr.read().decode('utf-8')
    
    if output:
        print(output)
    if error and "warning" not in error.lower():
        print(f"Ошибки: {error}")
    
    print("\n📝 Проверка через curl...")
    client.close()
        
except Exception as e:
    print(f"❌ Ошибка: {e}")

print("\n🌐 Проверка тестового файла...")
import subprocess
result = subprocess.run(["curl", "-I", "https://baltset.ru/test_app.php"], capture_output=True, text=True)
print(result.stdout)
