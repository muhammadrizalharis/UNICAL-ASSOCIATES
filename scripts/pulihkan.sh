#!/usr/bin/env bash
# Ganti basis data dengan sebuah cadangan. Data sekarang dicadangkan lebih dulu.
# Pakai: ./scripts/pulihkan.sh cadangan/unical-....db
set -euo pipefail
berkas="$(realpath "${1:?Tulis berkas cadangannya}")"
cd "$(dirname "$0")/.."

read -rp "Semua data sekarang akan diganti dengan $berkas. Lanjutkan? (ya/tidak) " jawab
[ "$jawab" = ya ] || exit 1

./scripts/cadangkan.sh
docker compose stop unical
# Aplikasi tetap dinyalakan lagi walau cadangannya ternyata rusak. Data lama hanya diganti bila cadangannya utuh.
trap 'docker compose start unical' EXIT
docker compose run --rm --no-deps -T unical node server/src/cli.ts pulihkan <"$berkas"
echo "Selesai. Semua orang perlu masuk lagi bila sesinya tidak ada di cadangan."
