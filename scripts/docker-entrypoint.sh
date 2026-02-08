#!/bin/bash
# NutriCrece - Docker Entrypoint Script
# Ejecuta migraciones y seeders antes de iniciar la aplicacion

set -e

echo "=========================================="
echo "  NutriCrece API - Iniciando..."
echo "=========================================="

# Esperar a que la base de datos este lista
echo "[1/4] Esperando conexion con PostgreSQL..."
while ! pg_isready -h ${DB_HOST:-db} -p ${DB_PORT:-5432} -U ${DB_USER:-postgres} -q; do
    echo "  PostgreSQL no esta listo, esperando 2 segundos..."
    sleep 2
done
echo "  PostgreSQL esta listo!"

# Esperar a que Redis este listo
echo "[2/4] Esperando conexion con Redis..."
while ! redis-cli -h ${REDIS_HOST:-redis} -p ${REDIS_PORT:-6379} ping > /dev/null 2>&1; do
    echo "  Redis no esta listo, esperando 2 segundos..."
    sleep 2
done
echo "  Redis esta listo!"

# Ejecutar migraciones de Alembic
echo "[3/4] Ejecutando migraciones de base de datos..."
cd /app
alembic upgrade head
echo "  Migraciones completadas!"

# Ejecutar seeders (opcional, solo si es la primera vez)
if [ "$RUN_SEEDS" = "true" ]; then
    echo "[4/4] Ejecutando seeders iniciales..."
    python -m app.seeds.run
    echo "  Seeders completados!"
else
    echo "[4/4] Saltando seeders (RUN_SEEDS != true)"
fi

echo "=========================================="
echo "  NutriCrece API - Iniciando servidor..."
echo "=========================================="

# Ejecutar el comando pasado (uvicorn por defecto)
exec "$@"
