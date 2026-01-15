#!/bin/bash

# Deployment script for baltset.ru/app
# Server: vh412.timeweb.ru (185.114.247.43)

set -e

echo "🚀 Starting deployment to baltset.ru/app..."

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Server configuration
SERVER_USER="ci87380"
SERVER_HOST="vh412.timeweb.ru"
SERVER_IP="185.114.247.43"
REMOTE_PATH="/home/c/ci87380/baltset.ru/public_html/app"

# Step 1: Install dependencies
echo -e "${BLUE}📦 Installing dependencies...${NC}"
npm install

# Step 2: Build production version
echo -e "${BLUE}🔨 Building production version...${NC}"
NODE_ENV=production npm run build

# Step 3: Check if build was successful
if [ ! -d "dist" ]; then
    echo -e "${RED}❌ Build failed! dist directory not found${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Build completed successfully!${NC}"

# Step 4: Create deployment package
echo -e "${BLUE}📦 Creating deployment package...${NC}"
cd dist
tar -czf ../app-deploy.tar.gz .
cd ..

echo -e "${GREEN}✅ Package created: app-deploy.tar.gz${NC}"

# Step 5: Upload to server via SCP
echo -e "${BLUE}📤 Uploading to server...${NC}"
echo "Connecting to: ${SERVER_USER}@${SERVER_HOST}"

# Upload the package
scp app-deploy.tar.gz ${SERVER_USER}@${SERVER_HOST}:~/

# Step 6: Extract on server
echo -e "${BLUE}📂 Extracting files on server...${NC}"

ssh ${SERVER_USER}@${SERVER_HOST} << 'ENDSSH'
# Create app directory if it doesn't exist
mkdir -p /home/c/ci87380/baltset.ru/public_html/app

# Backup existing files
if [ -d "/home/c/ci87380/baltset.ru/public_html/app" ] && [ "$(ls -A /home/c/ci87380/baltset.ru/public_html/app)" ]; then
    echo "Creating backup..."
    BACKUP_DIR="/home/c/ci87380/backups/app_$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$BACKUP_DIR"
    cp -r /home/c/ci87380/baltset.ru/public_html/app/* "$BACKUP_DIR/" 2>/dev/null || true
    echo "Backup created at: $BACKUP_DIR"
fi

# Extract new files
cd /home/c/ci87380/baltset.ru/public_html/app
tar -xzf ~/app-deploy.tar.gz

# Cleanup
rm ~/app-deploy.tar.gz

# Set permissions
find . -type d -exec chmod 755 {} \;
find . -type f -exec chmod 644 {} \;

echo "Files extracted successfully!"
ENDSSH

# Step 7: Cleanup local files
echo -e "${BLUE}🧹 Cleaning up local files...${NC}"
rm app-deploy.tar.gz

echo -e "${GREEN}✅ Deployment completed successfully!${NC}"
echo -e "${GREEN}🌐 Your app is now available at: https://baltset.ru/app/${NC}"
echo ""
echo "To test the deployment:"
echo "curl -I https://baltset.ru/app/"
