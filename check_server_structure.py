#!/usr/bin/env python3
import paramiko

hostname = "vh412.timeweb.ru"
username = "ci87380"
password = "4Tnndd4d7"
port = 22

print("🔍 Checking server configuration...")

try:
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    print(f"Connecting to {username}@{hostname}...")
    client.connect(hostname, port=port, username=username, password=password)
    print("✅ Connected!")
    
    # Find where baltset.ru actually points
    check_command = """
echo "=== Checking possible document roots ==="
ls -la /home/c/ci87380/ | grep baltset
echo ""
echo "=== Checking if site uses different structure ==="
find /home/c/ci87380 -maxdepth 3 -name "baltset.ru" -type d 2>/dev/null
echo ""
echo "=== Checking for WordPress or other CMS ==="
ls -la /home/c/ci87380/baltset.ru/public_html/ 2>/dev/null || echo "public_html not accessible"
echo ""
echo "=== Checking current web root structure ==="
ls -la /home/c/ci87380/public_html/ 2>/dev/null || echo "~/public_html not found"
"""
    
    print(f"\n📝 Checking configuration...")
    stdin, stdout, stderr = client.exec_command(check_command)
    exit_status = stdout.channel.recv_exit_status()
    
    output = stdout.read().decode('utf-8')
    error = stderr.read().decode('utf-8')
    
    if output:
        print(output)
    if error:
        print(f"Errors: {error}")
    
    client.close()
        
except Exception as e:
    print(f"❌ Error: {e}")
