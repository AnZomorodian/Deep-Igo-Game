# Docker Setup for Deep Igo Game

This project includes Docker support for easy deployment and development.

## Prerequisites

- Docker (version 20.10 or higher)
- Docker Compose (version 2.0 or higher)

## Quick Start

1. **Configure environment variables**
   
   Copy the `.env.example` file to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and set your `GEMINI_API_KEY`:
   ```
   GEMINI_API_KEY=your_actual_api_key_here
   APP_URL=http://localhost:3000
   NODE_ENV=production
   ```

2. **Build and run with Docker Compose**
   
   ```bash
   docker-compose up --build
   ```
   
   The application will be available at `http://localhost:3000`

3. **Run in detached mode (background)**
   
   ```bash
   docker-compose up -d
   ```

## Docker Commands

### Build the image
```bash
docker-compose build
```

### Start the container
```bash
docker-compose up
```

### Stop the container
```bash
docker-compose down
```

### View logs
```bash
docker-compose logs -f
```

### Restart the container
```bash
docker-compose restart
```

### Remove containers and volumes
```bash
docker-compose down -v
```

## Using Docker without Docker Compose

### Build the image
```bash
docker build -t deep-igo-game .
```

### Run the container
```bash
docker run -d \
  -p 3000:3000 \
  -e GEMINI_API_KEY=your_api_key \
  -e APP_URL=http://localhost:3000 \
  -v $(pwd)/data:/app/data \
  -v $(pwd)/database.sqlite:/app/database.sqlite \
  --name deep-igo-game \
  deep-igo-game
```

## Data Persistence

The SQLite database is persisted using Docker volumes:
- `./database.sqlite` is mounted to `/app/database.sqlite` in the container
- Additional data can be stored in `./data` directory

## Troubleshooting

### Port already in use
If port 3000 is already in use, modify the port mapping in `docker-compose.yml`:
```yaml
ports:
  - "8080:3000"  # Use port 8080 instead
```

### Database permission issues
Ensure the database file has proper permissions:
```bash
chmod 666 database.sqlite
```

### View container logs
```bash
docker-compose logs -f app
```

### Access container shell
```bash
docker-compose exec app sh
```

## Production Deployment

For production deployment:

1. Set `NODE_ENV=production` in your `.env` file
2. Use a reverse proxy (nginx, traefik) for SSL/TLS
3. Consider using Docker secrets for sensitive data
4. Set up proper backup for the SQLite database
5. Configure resource limits in `docker-compose.yml`

Example with resource limits:
```yaml
services:
  app:
    # ... other config
    deploy:
      resources:
        limits:
          cpus: '1'
          memory: 512M
        reservations:
          cpus: '0.5'
          memory: 256M
```
