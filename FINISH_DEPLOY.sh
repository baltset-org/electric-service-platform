#!/bin/bash

# ═══════════════════════════════════════════════════════════
# ЗАВЕРШЕНИЕ ДЕПЛОЯ - ВЫПОЛНИТЕ ЭТИ КОМАНДЫ НА СЕРВЕРЕ
# ═══════════════════════════════════════════════════════════

echo "╔═══════════════════════════════════════════════════════════╗"
echo "║  📋 ИНСТРУКЦИЯ ДЛЯ ЗАВЕРШЕНИЯ ДЕПЛОЯ                     ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""
echo "✅ Архив dist.tar.gz уже загружен на сервер!"
echo ""
echo "🔐 ПОДКЛЮЧИТЕСЬ К СЕРВЕРУ:"
echo "   ssh root@176.98.178.109"
echo "   Пароль: gL,ipNuyCcP-8D"
echo ""
echo "📦 ВЫПОЛНИТЕ НА СЕРВЕРЕ:"
echo ""
echo "cd /var/www/electro39_ru_usr/data/www/electro39.ru"
echo "mkdir -p public_html"
echo "rm -rf public_html/*"
echo "tar -xzf dist.tar.gz -C public_html/"
echo "rm dist.tar.gz"
echo "chmod -R 755 public_html"
echo "ls -lh public_html/"
echo ""
echo "🎉 ГОТОВО! Проверьте: https://electro39.ru"
echo ""
