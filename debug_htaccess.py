#!/usr/bin/env python3
import paramiko

hostname = "vh412.timeweb.ru"
username = "ci87380"
password = "4Tnndd4d7"
port = 22

print("🔍 Проверка .htaccess и конфигурации...")

try:
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    print(f"Подключение к {username}@{hostname}...")
    client.connect(hostname, port=port, username=username, password=password)
    print("✅ Подключено!")
    
    check_command = """
echo "=== .htaccess в корне сайта ==="
cat ~/public_html/.htaccess

echo ""
echo "=== .htaccess в /app ==="
cat ~/public_html/app/.htaccess

echo ""
echo "=== Попробуем создать простой test.html ==="
echo "<html><body><h1>Test OK</h1></body></html>" > ~/public_html/app/test.html
chmod 644 ~/public_html/app/test.html
ls -la ~/public_html/app/test.html
"""
    
    print(f"\n📝 Проверка конфигурации...")
    stdin, stdout, stderr = client.exec_command(check_command)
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

print("\n🌐 Проверка test.html...")
import subprocess
result = subprocess.run(["curl", "https://baltset.ru/app/test.html"], capture_output=True, text=True)
print(f"Ответ: {result.stdout[:200]}")

print("\n🌐 Проверка index.html...")
result2 = subprocess.run(["curl", "https://baltset.ru/app/index.html"], capture_output=True, text=True)
print(f"Ответ: {result2.stdout[:200]}")
