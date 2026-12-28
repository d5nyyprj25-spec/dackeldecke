# Dackeldecke

Ein Gute-Besserung-Kästchen: Unter einer Patchworkdecke stecken 18 Überraschungen: Minispiele, Quizze und ein Dackel zum Anziehen, Streicheln und Füttern. Sechs sind sofort offen, danach kommt alle anderthalb Stunden eine dazu.

- `index.html`: die ganze Seite
- `sw.js`: lässt sie auch ohne Internet starten
- `worker.js`: Cloudflare-Worker `dackeldecke` mit D1-Datenbank `dackeldecke` (Bindung `DB`), speichert den Spielstand. Nach Änderungen muss er bei Cloudflare neu bereitgestellt werden.

Der Spielstand hängt an einem zufälligen Code hinter dem `#` in der Adresse. Wer denselben Link auf einem anderen Gerät öffnet, spielt dort weiter. Ohne Code legt die Seite einen neuen an. `#vorschau` zeigt alles offen und speichert nichts.

Schriften: Fredoka und Nunito, SIL Open Font License 1.1 (`fonts-LICENSE.txt`).
