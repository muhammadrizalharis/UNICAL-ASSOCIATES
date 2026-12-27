#!/usr/bin/env bash
# Bangun dan jalankan UNICAL ASSOCIATES dengan Docker.
#   ./scripts/mulai.sh                  jalankan saja
#   ./scripts/mulai.sh NAMA_PENGGUNA    lalu buat admin dengan nama itu; kata sandinya ditanyakan
#   ./scripts/mulai.sh --contoh         lalu isi dengan jurnal, artikel, naskah, dan akun contoh
set -euo pipefail
cd "$(dirname "$0")/.."

gagal() {
  echo "$1" >&2
  exit 1
}

case "${1:-}" in
  --contoh) ;;
  -*) gagal "Pilihan tidak dikenal: $1. Pakai NAMA_PENGGUNA atau --contoh." ;;
esac
command -v docker >/dev/null || gagal "Docker belum terpasang."
docker compose version >/dev/null 2>&1 || gagal "Docker Compose belum terpasang."

docker compose up --build --detach --wait --wait-timeout 60 || gagal "Aplikasi belum siap. Lihat: docker compose logs"
echo "Siap di http://localhost:${PORT:-8000}"

case "${1:-}" in
  "") echo "Buat admin: ./scripts/mulai.sh NAMA_PENGGUNA" ;;
  --contoh) docker compose exec unical node server/src/demo.ts ;;
  *) docker compose exec unical node server/src/cli.ts buat-admin "$1" ;;
esac
