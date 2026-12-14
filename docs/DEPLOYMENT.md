# Deployment Guide - Shipping Intelligence

## Overview

This guide covers deploying Shipping Intelligence to production environments, including cloud platforms and on-premises servers.

---

## Local Development Deployment

### Prerequisites
- Python 3.8+
- pip package manager
- 4 GB RAM
- Ports 5000, 8080 available

### Quick Start

```bash
# 1. Extract project
unzip shipping_intelligence_complete_final.zip
cd shipping_intelligence_complete_final

# 2. Install dependencies
pip install -r requirements.txt

# 3. Run application
python3 RUN.py

# 4. Access dashboard
# Browser: http://localhost:8080
# API: http://localhost:5000
```

### Stopping the Application
```bash
# Press Ctrl+C in terminal
# Processes will terminate gracefully
```

---

## Production Deployment

### Architecture Overview

```
┌─────────────────┐
│   Web Browser   │
└────────┬────────┘
         │ HTTPS
         ↓
┌─────────────────────────────┐
│   Nginx/Apache Reverse      │
│   Proxy (Port 80/443)       │
└────────┬────────────────────┘
         │
         ├─────────────────┐
         ↓                 ↓
    ┌────────────┐  ┌────────────┐
    │  Flask API │  │  Dashboard │
    │  Port 5000 │  │  Port 8080 │
    └────────────┘  └────────────┘
         ↓                 ↓
    ┌────────────────────────────┐
    │   Model & Data Storage     │
    │   (Shared Volume)          │
    └────────────────────────────┘
```

### Environment Variables

Create `.env` file in project root:

```bash
# Flask Configuration
FLASK_ENV=production
FLASK_DEBUG=False
SECRET_KEY=your-secret-key-here

# Server Configuration
API_PORT=5000
DASHBOARD_PORT=8080
API_HOST=0.0.0.0

# Model Configuration
MODEL_PATH=models/delivery_model.pkl
DATA_PATH=data/

# Logging
LOG_LEVEL=INFO
LOG_FILE=logs/shipping_intelligence.log

# CORS Settings
CORS_ORIGINS=https://yourdomain.com
```

### Production Server Setup (Gunicorn)

#### 1. Install Gunicorn
```bash
pip install gunicorn
```

#### 2. Create WSGI Entry Point
Save as `wsgi.py`:
```python
import sys
sys.path.insert(0, 'code')
from server import create_app

app = create_app()

if __name__ == "__main__":
    app.run()
```

#### 3. Run with Gunicorn
```bash
# Single worker
gunicorn --bind 0.0.0.0:5000 wsgi:app

# Multiple workers (recommended for production)
gunicorn --workers 4 --bind 0.0.0.0:5000 wsgi:app

# With timeout and access logs
gunicorn --workers 4 \
         --bind 0.0.0.0:5000 \
         --timeout 120 \
         --access-logfile logs/access.log \
         --error-logfile logs/error.log \
         wsgi:app
```

### Production Server Setup (uWSGI)

#### 1. Install uWSGI
```bash
pip install uwsgi
```

#### 2. Create Configuration File
Save as `uwsgi.ini`:
```ini
[uwsgi]
module = wsgi:app
master = true
processes = 4
socket = 0.0.0.0:5000
vacuum = true
die-on-term = true
logto = logs/uwsgi.log
```

#### 3. Run uWSGI
```bash
uwsgi uwsgi.ini
```

---

## Docker Deployment

### Dockerfile

Create `Dockerfile` in project root:

```dockerfile
FROM python:3.9-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy project
COPY . .

# Expose ports
EXPOSE 5000 8080

# Run application
CMD ["python3", "RUN.py"]
```

### Docker Compose

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  shipping-api:
    build: .
    ports:
      - "5000:5000"
      - "8080:8080"
    volumes:
      - ./models:/app/models
      - ./data:/app/data
      - ./logs:/app/logs
    environment:
      - FLASK_ENV=production
      - FLASK_DEBUG=False
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5000/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3
```

### Build and Run Docker

```bash
# Build image
docker build -t shipping-intelligence .

# Run container
docker run -p 5000:5000 -p 8080:8080 shipping-intelligence

# Using Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

---

## Cloud Deployment

### AWS EC2 Deployment

#### 1. Launch EC2 Instance
- AMI: Ubuntu 20.04 LTS
- Instance Type: t3.medium (2 vCPU, 4 GB RAM)
- Storage: 50 GB gp2

#### 2. SSH into Instance
```bash
ssh -i key.pem ubuntu@instance-ip
```

#### 3. Install Dependencies
```bash
sudo apt update
sudo apt install -y python3-pip python3-venv git

# Clone or upload project
git clone <repository-url>
cd shipping_intelligence_complete_final
```

#### 4. Set Up Virtual Environment
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

#### 5. Run with Gunicorn
```bash
gunicorn --workers 4 --bind 0.0.0.0:5000 wsgi:app
```

#### 6. Configure Security Group
- Allow inbound: Port 5000 (API), Port 8080 (Dashboard)
- Allow inbound: Port 22 (SSH)

### Heroku Deployment

#### 1. Create Procfile
```
web: gunicorn wsgi:app --log-file -
```

#### 2. Create runtime.txt
```
python-3.9.0
```

#### 3. Deploy
```bash
# Login to Heroku
heroku login

# Create app
heroku create shipping-intelligence

# Set config
heroku config:set FLASK_ENV=production

# Deploy
git push heroku main

# View logs
heroku logs --tail
```

### Google Cloud Run

#### 1. Create app.yaml
```yaml
runtime: python39
env: standard
entrypoint: gunicorn --bind :$PORT wsgi:app

env_variables:
  FLASK_ENV: production
```

#### 2. Deploy
```bash
gcloud app deploy
```

---

## Reverse Proxy Configuration

### Nginx Configuration

Create `/etc/nginx/sites-available/shipping`:

```nginx
upstream shipping_api {
    server 127.0.0.1:5000;
}

upstream shipping_dashboard {
    server 127.0.0.1:8080;
}

server {
    listen 80;
    server_name yourdomain.com;

    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    # API proxy
    location /api/ {
        proxy_pass http://shipping_api;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Dashboard proxy
    location / {
        proxy_pass http://shipping_dashboard;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable the site:
```bash
sudo ln -s /etc/nginx/sites-available/shipping /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Apache Configuration

Create `/etc/apache2/sites-available/shipping.conf`:

```apache
<VirtualHost *:80>
    ServerName yourdomain.com
    Redirect permanent / https://yourdomain.com/
</VirtualHost>

<VirtualHost *:443>
    ServerName yourdomain.com
    
    SSLEngine on
    SSLCertificateFile /path/to/cert.pem
    SSLCertificateKeyFile /path/to/key.pem

    # API proxy
    <Location /api/>
        ProxyPass http://localhost:5000/api/
        ProxyPassReverse http://localhost:5000/api/
    </Location>

    # Dashboard proxy
    <Location />
        ProxyPass http://localhost:8080/
        ProxyPassReverse http://localhost:8080/
    </Location>
</VirtualHost>
```

---

## Monitoring & Logging

### Application Logging

Create `logs/` directory:
```bash
mkdir -p logs
```

Configure logging in `code/server.py`:
```python
import logging
from logging.handlers import RotatingFileHandler

# Create logger
logger = logging.getLogger(__name__)
handler = RotatingFileHandler('logs/shipping.log', maxBytes=10485760, backupCount=10)
formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
handler.setFormatter(formatter)
logger.addHandler(handler)
```

### Health Checks

Automated monitoring:
```bash
# Monitor API health
watch -n 5 'curl -s http://localhost:5000/api/health'

# Monitor predictions
watch -n 10 'curl -s http://localhost:5000/api/model/info | jq .'
```

### System Monitoring

```bash
# Monitor resource usage
top -p $(pgrep -f 'python3 RUN.py')

# Monitor network connections
netstat -an | grep -E '5000|8080'

# Monitor disk usage
du -sh shipping_intelligence_complete_final/
```

---

## Performance Optimization

### Configuration Tuning

```python
# Increase worker processes
# For 4 CPU cores: 2-4 workers
gunicorn --workers 4 --bind 0.0.0.0:5000 wsgi:app

# Increase timeout for long predictions
gunicorn --timeout 120 --bind 0.0.0.0:5000 wsgi:app

# Enable connection pooling
# (database connection optimization)
```

### Caching Strategy

```python
from flask_caching import Cache

cache = Cache(app, config={'CACHE_TYPE': 'simple'})

@app.route('/api/model/info')
@cache.cached(timeout=300)  # Cache for 5 minutes
def model_info():
    # ... endpoint code
```

### Load Balancing

For multiple instances:
```nginx
upstream shipping_backend {
    server 192.168.1.10:5000;
    server 192.168.1.11:5000;
    server 192.168.1.12:5000;
}

server {
    location /api/ {
        proxy_pass http://shipping_backend;
        # Round-robin load balancing (default)
    }
}
```

---

## Security Best Practices

### 1. Environment Variables
```bash
# Never commit secrets to git
export SECRET_KEY=$(python -c 'import secrets; print(secrets.token_hex(32))')
export API_KEY=$(python -c 'import secrets; print(secrets.token_hex(16))')
```

### 2. HTTPS/TLS
```bash
# Use Let's Encrypt for free SSL certificates
sudo apt install certbot python3-certbot-nginx
sudo certbot certonly --nginx -d yourdomain.com
```

### 3. Firewall Rules
```bash
# Allow only necessary ports
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### 4. API Authentication
```python
# Add API key validation
from functools import wraps

def require_api_key(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        api_key = request.headers.get('X-API-Key')
        if not api_key or api_key != os.environ.get('API_KEY'):
            return {'error': 'Invalid API key'}, 401
        return f(*args, **kwargs)
    return decorated_function

@app.route('/api/predict', methods=['POST'])
@require_api_key
def predict():
    # ... endpoint code
```

---

## Disaster Recovery

### Backup Strategy

```bash
# Daily backups of model and data
0 0 * * * tar -czf /backups/shipping_$(date +\%Y\%m\%d).tar.gz /app/models /app/data

# Cloud backup (AWS S3)
aws s3 sync /app/models s3://shipping-backups/models/
aws s3 sync /app/data s3://shipping-backups/data/
```

### Recovery Procedure

```bash
# 1. Restore from backup
tar -xzf /backups/shipping_20261209.tar.gz -C /app/

# 2. Verify model integrity
python3 -c "import pickle; pickle.load(open('models/delivery_model.pkl', 'rb'))"

# 3. Restart application
systemctl restart shipping-intelligence
```

---

## Troubleshooting

### Port Already in Use
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9
```

### Model Loading Failed
```bash
# Verify model file
file models/delivery_model.pkl

# Test model loading
python3 code/model_training.py --verify
```

### High Memory Usage
```bash
# Reduce worker processes
# Increase swap space
# Monitor with: free -h
```

---

## Support & Documentation

- **API_REFERENCE.md** - API endpoints
- **README.md** - Project overview
- **docs/ALGORITHMS.md** - Algorithm details

---

**Version**: 1.0.0  
**Last Updated**: 2026-12-09
