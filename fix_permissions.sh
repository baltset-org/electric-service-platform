#!/bin/bash

# SSH connection details
USER="ci87380"
HOST="vh412.timeweb.ru"
PASSWORD="4Tnndd4d7"

echo "Checking deployment on baltset.ru/app..."

# Using sshpass if available, otherwise will need manual password entry
if command -v sshpass &> /dev/null; then
    echo "Using sshpass for authentication..."
    
    # Check directory structure
    echo "=== Directory Structure ==="
    sshpass -p "$PASSWORD" ssh -o StrictHostKeyChecking=no ${USER}@${HOST} "ls -la /home/c/ci87380/baltset.ru/public_html/"
    
    echo ""
    echo "=== App Directory ==="
    sshpass -p "$PASSWORD" ssh -o StrictHostKeyChecking=no ${USER}@${HOST} "ls -la /home/c/ci87380/baltset.ru/public_html/app/"
    
    echo ""
    echo "=== Fixing Permissions ==="
    sshpass -p "$PASSWORD" ssh -o StrictHostKeyChecking=no ${USER}@${HOST} "chmod 755 /home/c/ci87380/baltset.ru/public_html/app && cd /home/c/ci87380/baltset.ru/public_html/app && find . -type f -exec chmod 644 {} \; && find . -type d -exec chmod 755 {} \;"
    
    echo "Permissions fixed!"
else
    echo "sshpass not found. Please enter password manually for each command."
    echo ""
    echo "Run these commands manually:"
    echo "ssh ${USER}@${HOST}"
    echo "Then:"
    echo "chmod 755 /home/c/ci87380/baltset.ru/public_html/app"
    echo "cd /home/c/ci87380/baltset.ru/public_html/app"
    echo "find . -type f -exec chmod 644 {} \;"
    echo "find . -type d -exec chmod 755 {} \;"
fi

echo ""
echo "Testing website..."
curl -I https://baltset.ru/app/
