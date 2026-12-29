.DEFAULT_GOAL := help
.PHONY: help dev build test e2e abnahme schau lint format balance schwierigkeit grafik handy

BLENDER := grafik/blender.sh
ORDNER ?= test-results/schau

help: ## Alle Befehle anzeigen
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-14s\033[0m %s\n", $$1, $$2}'

dev: ## Entwicklungsserver starten
	npm run dev

build: ## Spiel nach dist/ bauen
	npm run build

test: ## Schnelle Tests (Regeln, Daten, Werkzeuge)
	npm test

e2e: ## Bauen und im Browser prüfen (Chromium ohne ganze Läufe, WebKit das Wichtigste; BLECH_ALLES=1 beides ganz, ARGS="start.spec.ts", BLECH_PORT=…, BLECH_URL=…)
	npm run e2e -- $(ARGS)

abnahme: ## Alles streng: Lint, Tests, Bau, Browser, Veröffentlichung
	npm run lint
	npm test
	env -u BLECH_URL BLECH_STRENG=1 BLECH_ALLES=1 npm run e2e
	BLECH_STRENG=1 node tools/pages-check.mjs dist

schau: ## Bildschirmfotos in allen Prüfgrössen (FILTER="titel 390", ORDNER=…, BLECH_BROWSER=webkit)
	node tools/schau.mjs $(ORDNER) $(FILTER)

lint: ## Typen, ESLint und Formatierung prüfen
	npm run lint

format: ## Code formatieren
	npm run format

balance: ## Viele Läufe mit dem Suchbot auswerten (ARGS=…)
	@test -f tools/balance.mjs || { echo "tools/balance.mjs gibt es noch nicht"; exit 1; }
	node tools/balance.mjs $(ARGS)

schwierigkeit: ## Alle Gegnergruppen messen und src/daten/varianten.ts neu schreiben (rund 15 min; ARGS=…)
	node tools/schwierigkeit.mjs $(ARGS)

grafik: ## Bilder neu rendern (dauert; TEILE="hunde maschinen orte titel icons")
	for teil in $(or $(TEILE),hunde maschinen orte titel icons); do $(BLENDER) grafik/deck.py $$teil || exit 1; done

handy: ## Spiel bauen und im WLAN zeigen (Adresse «Network» am Handy öffnen)
	npm run build
	npm run preview -- --host
