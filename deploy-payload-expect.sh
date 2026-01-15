#!/usr/bin/expect -f

# ═══════════════════════════════════════════════════════════════
# АВТОМАТИЧЕСКИЙ ДЕПЛОЙ PAYLOAD CMS С ВВОДОМ ПАРОЛЯ
# ═══════════════════════════════════════════════════════════════

set timeout 300
set SERVER_IP "176.98.178.109"
set SERVER_USER "root"

# ВАЖНО: Замените пароль здесь или передайте как аргумент
if {$argc > 0} {
    set PASSWORD [lindex $argv 0]
} else {
    puts "Использование: ./deploy-payload-expect.sh <пароль_сервера>"
    puts "Или отредактируйте скрипт и укажите пароль внутри"
    exit 1
}

puts "╔═══════════════════════════════════════════════════════════════╗"
puts "║  🎯 АВТОМАТИЧЕСКИЙ ДЕПЛОЙ PAYLOAD CMS                        ║"
puts "╚═══════════════════════════════════════════════════════════════╝"
puts ""

# Запуск основного скрипта
spawn bash -c "cd /Users/user/Documents/Projects/Github/balt-set.ru/electric-service-automation-main && ./deploy-payload-admin.sh"

# Ожидание запроса пароля при SCP
expect {
    "password:" {
        send "$PASSWORD\r"
        exp_continue
    }
    "yes/no" {
        send "yes\r"
        exp_continue
    }
    eof
}

puts ""
puts "✅ Деплой завершён!"
puts ""
