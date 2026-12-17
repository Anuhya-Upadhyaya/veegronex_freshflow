
FROM postgres:16-alpine

ENV POSTGRES_DB=freshflow

EXPOSE 5432

COPY init.sql /docker-entrypoint-initdb.d/init.sql
