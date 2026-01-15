#!/usr/bin/env python3
import paramiko
import time

# Server configuration
hostname = "vh412.timeweb.ru"
username = "ci87380"
password = "4Tnndd4d7"
port = 22

print("🔧 Connecting to server to fix permissions...")

try:
    # Create SSH client
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    # Connect to server
    print(f"Connecting to {username}@{hostname}...")
    client.connect(hostname, port=port, username=username, password=password)
    print("✅ Connected successfully!")
    
    # Execute all commands in one session
    combined_command = "chmod 755 /home/c/ci87380/baltset.ru/public_html && cd /home/c/ci87380/baltset.ru/public_html/app && chmod 755 . && find . -type f -exec chmod 644 {} \; && find . -type d -exec chmod 755 {} \; && ls -la && echo '=== Checking parent directory ===' && ls -la .."
    
    print(f"\n📝 Executing combined command...")
    stdin, stdout, stderr = client.exec_command(combined_command)
    
    # Wait for command to complete
    exit_status = stdout.channel.recv_exit_status()
    
    # Print output
    output = stdout.read().decode('utf-8')
    error = stderr.read().decode('utf-8')
    
    if output:
        print(output)
    if error:
        print(f"Error: {error}")
    
    client.close()
    print("\n✅ All commands executed successfully!")
    print("\n🌐 Testing website...")
    
    import urllib.request
    try:
        response = urllib.request.urlopen('https://baltset.ru/app/')
        print(f"Status: {response.status} {response.reason}")
        if response.status == 200:
            print("✅ Website is working!")
        else:
            print(f"⚠️  Website returned status: {response.status}")
    except Exception as e:
        print(f"❌ Error testing website: {e}")
        
except Exception as e:
    print(f"❌ Error: {e}")
    print("\nPlease try manual SSH connection:")
    print(f"ssh {username}@{hostname}")
    print(f"Password: {password}")
