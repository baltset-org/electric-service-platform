#!/usr/bin/env python3
import paramiko

hostname = "vh412.timeweb.ru"
username = "ci87380"
password = "4Tnndd4d7"
port = 22

print("🚀 Настройка nginx для baltset.ru/app...")

try:
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    print(f"Подключение к {username}@{hostname}...")
    client.connect(hostname, port=port, username=username, password=password)
    print("✅ Подключено!")
    
    # Проверяем доступ к nginx конфигурации
    config_check = """
echo "=== Поиск конфигурации nginx ==="
find ~ -name "*.conf" -type f 2>/dev/null | grep -i nginx || echo "Конфиг не найден в домашней директории"

echo ""
echo "=== Проверка доступных директорий ==="
ls -la ~ | grep -E "conf|nginx|etc"

echo ""
echo "=== Проверка панели управления ==="
ls -la ~/.config/ 2>/dev/null || echo "~/.config не найден"

echo ""
echo "=== Альтернативное решение: создание .htaccess в корне ==="
echo "# Allow access to app directory" > ~/public_html/.htaccess.new
echo "Options +FollowSymLinks" >> ~/public_html/.htaccess.new
echo "RewriteEngine On" >> ~/public_html/.htaccess.new
echo "" >> ~/public_html/.htaccess.new
echo "# Don't rewrite if file exists" >> ~/public_html/.htaccess.new
echo "RewriteCond %{REQUEST_FILENAME} -f [OR]" >> ~/public_html/.htaccess.new
echo "RewriteCond %{REQUEST_FILENAME} -d" >> ~/public_html/.htaccess.new
echo "RewriteRule ^ - [L]" >> ~/public_html/.htaccess.new

cat ~/public_html/.htaccess.new

echo ""
echo "=== Попытка создать nginx конфиг в пользовательской директории ==="
mkdir -p ~/conf/nginx
cat > ~/conf/nginx/app.conf << 'EOF'
location /app {
    alias /home/c/ci87380/public_html/app;
    index index.html;
    try_files \$uri \$uri/ /app/index.html;
    
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

cat ~/conf/nginx/app.conf

echo ""
echo "=== Создание директории для статических файлов вне корня ==="
mkdir -p ~/baltset_app
cp -r ~/public_html/app/* ~/baltset_app/
ls -la ~/baltset_app/
"""
    
    print(f"\n📝 Выполнение настройки...")
    stdin, stdout, stderr = client.exec_command(config_check)
    exit_status = stdout.channel.recv_exit_status()
    
    output = stdout.read().decode('utf-8')
    error = stderr.read().decode('utf-8')
    
    if output:
        print(output)
    if error:
        print(f"Предупреждения: {error}")
    
    # Теперь попробуем через панель Timeweb API или создадим обходной путь
    workaround = """
echo "=== ОБХОДНОЕ РЕШЕНИЕ: Использование PHP редиректа ==="
cat > ~/public_html/app.php << 'PHPEOF'
<?php
// Redirect to app/index.html
header('Location: /app/index.html');
exit;
PHPEOF

chmod 644 ~/public_html/app.php
ls -la ~/public_html/app.php

echo ""
echo "=== Создание index.php в корне для обработки /app ==="
cat > ~/public_html/index_backup.php << 'PHPEOF2'
<?php
\$request_uri = \$_SERVER['REQUEST_URI'];

// If request starts with /app/ serve files from app directory
if (strpos(\$request_uri, '/app/') === 0) {
    \$file_path = __DIR__ . \$request_uri;
    
    if (file_exists(\$file_path) && is_file(\$file_path)) {
        // Serve the file
        \$finfo = finfo_open(FILEINFO_MIME_TYPE);
        \$mime = finfo_file(\$finfo, \$file_path);
        finfo_close(\$finfo);
        
        header('Content-Type: ' . \$mime);
        readfile(\$file_path);
        exit;
    } else {
        // Serve index.html for SPA routing
        \$index_path = __DIR__ . '/app/index.html';
        if (file_exists(\$index_path)) {
            header('Content-Type: text/html');
            readfile(\$index_path);
            exit;
        }
    }
}

// Original site content
require __DIR__ . '/index.htm';
PHPEOF2

ls -la ~/public_html/index_backup.php

echo "✅ Конфигурация создана!"
"""
    
    print(f"\n📝 Применение обходного решения...")
    stdin, stdout, stderr = client.exec_command(workaround)
    exit_status = stdout.channel.recv_exit_status()
    
    output = stdout.read().decode('utf-8')
    error = stderr.read().decode('utf-8')
    
    if output:
        print(output)
    if error:
        print(f"Предупреждения: {error}")
    
    client.close()
    print("\n✅ Настройка завершена!")
        
except Exception as e:
    print(f"❌ Ошибка: {e}")

print("\n" + "="*60)
print("📋 СЛЕДУЮЩИЕ ШАГИ:")
print("="*60)
print("\n1. Зайдите в панель управления Timeweb")
print("2. Найдите раздел 'Сайты' или 'Веб-серверы'")
print("3. Для сайта baltset.ru найдите 'Настройки nginx'")
print("4. Добавьте конфигурацию из файла ~/conf/nginx/app.conf")
print("5. Или создайте поддомен app.baltset.ru")
print("\nФайл конфигурации создан на сервере: ~/conf/nginx/app.conf")
