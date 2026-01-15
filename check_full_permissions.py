#!/usr/bin/env python3
import paramiko

# Server configuration
hostname = "vh412.timeweb.ru"
username = "ci87380"
password = "4Tnndd4d7"
port = 22

print("🔍 Checking directory permissions chain...")

try:
    # Create SSH client
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    # Connect to server
    print(f"Connecting to {username}@{hostname}...")
    client.connect(hostname, port=port, username=username, password=password)
    print("✅ Connected successfully!")
    
    # Check entire permission chain
    check_command = """
ls -ld /home/c/ci87380/baltset.ru
ls -ld /home/c/ci87380/baltset.ru/public_html
ls -ld /home/c/ci87380/baltset.ru/public_html/app
ls -la /home/c/ci87380/baltset.ru/public_html/app/
echo "=== Fixing all permissions in chain ==="
chmod 755 /home/c/ci87380/baltset.ru
chmod 755 /home/c/ci87380/baltset.ru/public_html
chmod 755 /home/c/ci87380/baltset.ru/public_html/app
cd /home/c/ci87380/baltset.ru/public_html/app
find . -type f -exec chmod 644 {} \\;
find . -type d -exec chmod 755 {} \\;
echo "=== Verifying permissions ==="
ls -ld /home/c/ci87380/baltset.ru
ls -ld /home/c/ci87380/baltset.ru/public_html
ls -ld /home/c/ci87380/baltset.ru/public_html/app
"""
    
    print(f"\n📝 Executing permission check and fix...")
    stdin, stdout, stderr = client.exec_command(check_command)
    
    # Wait for command to complete
    exit_status = stdout.channel.recv_exit_status()
    
    # Print output
    output = stdout.read().decode('utf-8')
    error = stderr.read().decode('utf-8')
    
    if output:
        print(output)
    if error:
        print(f"Errors: {error}")
    
    client.close()
    print("\n✅ Permissions fixed!")
        
except Exception as e:
    print(f"❌ Error: {e}")
