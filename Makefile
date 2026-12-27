# Jalan pintas ke folder scripts/. Contoh: make mulai ADMIN=ani
.PHONY: mulai contoh kembangkan periksa uji cadangkan henti

mulai:
	./scripts/mulai.sh $(ADMIN)

contoh:
	./scripts/mulai.sh --contoh

kembangkan periksa cadangkan:
	./scripts/$@.sh

uji:
	./scripts/uji-alur.sh

# Datanya tetap ada. Untuk menghapusnya juga: docker compose down --volumes
henti:
	docker compose down
