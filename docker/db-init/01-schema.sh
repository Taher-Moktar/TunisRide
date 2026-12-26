#!/bin/bash
# Exécuté une seule fois par MariaDB, à la création du volume de données
set -e
mysql -uroot -p"$MARIADB_ROOT_PASSWORD" < /schema/database.sql
for f in 003 004 005 006 007 008; do
  mysql -uroot -p"$MARIADB_ROOT_PASSWORD" tunisride < /schema/migrations/${f}_*.sql
done
