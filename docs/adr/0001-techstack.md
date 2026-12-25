# ADR 0001: Techstack
Status: angenommen

**Entscheidung:** TypeScript und Vite ohne Laufzeit-Abhängigkeiten. Die Oberfläche ist HTML und CSS, die Regeln sind eine reine Simulation mit JSON-Zustand. Bilder entstehen vorab mit Blender-Skripten, veröffentlicht wird auf GitHub Pages ohne Server.

**Alternativen**
- *Phaser wie in ronja-jr und ronja-td:* bringt für ein rundenbasiertes Kartenspiel wenig, kostet Ladezeit und macht scharfen Text, umbrechende Karten und Bedienhilfen schwerer.
- *React oder Svelte:* bequemer bei vielen Schirmen, aber eine zusätzliche Abhängigkeit. Animationen und Ziehen von Karten müsste man trotzdem selbst steuern.
- *Gemeinsames Repo mit ronja-td:* Grafik wäre nur einmal vorhanden, aber jede Änderung könnte ein fertiges Spiel treffen.

**Folgen:** Übernommene Skripte in `grafik/` sind Kopien und dürfen sich auseinanderentwickeln. Für Bildwechsel und Animationen braucht es eine kleine eigene Schicht in `src/ui/`.
