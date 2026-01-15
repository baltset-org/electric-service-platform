#!/usr/bin/env python3
"""
Автономный деплой на electro39.ru
Загружает архив на сервер и распаковывает
"""

import subprocess
import sys
import os
from pathlib import Path

# Конфигурация
SERVER_IP = "176.98.178.109"
SERVER_USER = "root"
DOMAIN = "electro39.ru"
LOCAL_DIR = Path("/Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main")
ARCHIVE_NAME = "dist-latest.tar.gz"
REMOTE_TEMP = "/tmp"
REMOTE_DIR = f"/var/www/{DOMAIN}/html"

def run_command(cmd, check=True, shell=False):
    """Выполнить команду"""
    print(f"🔧 Выполнение: {cmd if isinstance(cmd, str) else ' '.join(cmd)}")
    try:
        result = subprocess.run(
            cmd,
            check=check,
            capture_output=True,
            text=True,
            shell=shell
        )
        if result.stdout:
            print(result.stdout)
        return result
    except subprocess.CalledProcessError as e:
        print(f"❌ Ошибка: {e}")
        if e.stderr:
            print(e.stderr)
        raise

def add_to_known_hosts():
    """Добавить хост в known_hosts"""
    print("\n🔐 Добавление сервера в known_hosts...")
    cmd = f"ssh-keyscan -H {SERVER_IP} >> ~/.ssh/known_hosts"
    run_command(cmd, check=False, shell=True)

def upload_archive():
    """Загрузить архив на сервер"""
    print(f"\n📤 Загрузка {ARCHIVE_NAME} на сервер...")
    archive_path = LOCAL_DIR / ARCHIVE_NAME
    
    if not archive_path.exists():
        print(f"❌ Архив не найден: {archive_path}")
        sys.exit(1)
    
    print(f"✅ Архив найден: {archive_path.stat().st_size / 1024:.1f} KB")
    
    cmd = [
        "scp",
        "-o", "StrictHostKeyChecking=no",
        "-o", "ConnectTimeout=10",
        str(archive_path),
        f"{SERVER_USER}@{SERVER_IP}:{REMOTE_TEMP}/"
    ]
    
    run_command(cmd)
    print("✅ Архив загружен")

def deploy_on_server():
    """Развернуть приложение на сервере"""
    print("\n🚀 Развёртывание на сервере...")
    
    # Создаём bash скрипт для выполнения на сервере
    remote_script = f"""
set -e

# Создание директорий
echo "Создание директорий..."
mkdir -p {REMOTE_DIR}
mkdir -p /var/www/{DOMAIN}/logs

# Резервная копия
if [ -d "{REMOTE_DIR}" ] && [ "$(ls -A {REMOTE_DIR})" ]; then
    BACKUP_DIR="/var/www/{DOMAIN}/html_backup_$(date +%Y%m%d_%H%M%S)"
    echo "Создание резервной копии в $BACKUP_DIR..."
    cp -r {REMOTE_DIR} "$BACKUP_DIR"
fi

# Очистка
echo "Очистка целевой директории..."
rm -rf {REMOTE_DIR}/*

# Распаковка
echo "Распаковка архива..."
cd {REMOTE_TEMP}
tar -xzf {ARCHIVE_NAME}

# Перемещение
echo "Перемещение файлов..."
mv dist/* {REMOTE_DIR}/ 2>/dev/null || true
rm -rf dist
rm -f {ARCHIVE_NAME}

# Права доступа
echo "Установка прав доступа..."
chown -R www-data:www-data {REMOTE_DIR}
chmod -R 755 {REMOTE_DIR}
find {REMOTE_DIR} -type f -exec chmod 644 {{}} \\;

echo ""
echo "✅ Развёртывание завершено!"
echo "📁 Содержимое директории:"
ls -lh {REMOTE_DIR}/ | head -10
"""
    
    cmd = [
        "ssh",
        "-o", "StrictHostKeyChecking=no",
        "-o", "ConnectTimeout=10",
        f"{SERVER_USER}@{SERVER_IP}",
        remote_script
    ]
    
    run_command(cmd)

def main():
    """Главная функция"""
    print("╔═══════════════════════════════════════════════════════════════╗")
    print("║  АВТОНОМНЫЙ ДЕПЛОЙ НА ELECTRO39.RU (Python)                   ║")
    print("╚═══════════════════════════════════════════════════════════════╝")
    
    try:
        # Переход в рабочую директорию
        os.chdir(LOCAL_DIR)
        print(f"📂 Рабочая директория: {LOCAL_DIR}")
        
        # Добавление хоста
        add_to_known_hosts()
        
        # Загрузка архива
        upload_archive()
        
        # Развёртывание
        deploy_on_server()
        
        print("\n╔═══════════════════════════════════════════════════════════════╗")
        print("║  ✅ ДЕПЛОЙ ЗАВЕРШЁН УСПЕШНО!                                  ║")
        print("╚═══════════════════════════════════════════════════════════════╝")
        print("\n🌐 Сайт доступен:")
        print(f"   http://{SERVER_IP}:7777/{DOMAIN}")
        print(f"   http://{DOMAIN}")
        
    except Exception as e:
        print(f"\n❌ Ошибка деплоя: {e}")
        print("\n💡 Альтернативный способ:")
        print("   1. Откройте FastPanel: http://176.98.178.109:8888")
        print("   2. File Manager → загрузите dist-latest.tar.gz")
        print("   3. Terminal → распакуйте архив")
        sys.exit(1)

if __name__ == "__main__":
    main()
