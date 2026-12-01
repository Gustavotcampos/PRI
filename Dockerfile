FROM dunglas/frankenphp:1-php8.4-alpine

RUN install-php-extensions pdo_pgsql

WORKDIR /app

COPY . /app

# Inicia o servidor PHP integrado
CMD ["sh", "-c", "php -S 0.0.0.0:${PORT:-10000} -t /app"]