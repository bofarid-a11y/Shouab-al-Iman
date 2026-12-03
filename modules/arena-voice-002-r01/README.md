# ARENA-VOICE-002-R01 — lokale luistertest

**CANDIDATE — NOT APPROVED — NOT LOCKED.** Dit is een afzonderlijke kandidaat op de bestaande ontwikkelbranch; niet gepubliceerd op de hoofdwebsite en niet samengevoegd met main. Gebaseerd op de R01-webbundel, met lokale selectie van de bestaande acht WAV-derivaten. Lesmodules zijn niet gewijzigd voor deze opdracht.

## Privacy en audio

De website bevat geen opname of uploadfunctie. De beoordelaar kiest acht lokale bestanden uit de R01-bundel. Ze worden alleen in het geheugen van de browser gelezen, lokaal met SHA-256 gecontroleerd tegen de R01-manifestwaarden en als `blob:`-URL gespeeld. De pagina blokkeert netwerkverbindingen met CSP (`connect-src 'none'`). Herlaad je de pagina, dan moet je bestanden opnieuw selecteren. De oorspronkelijke bronopnamen zijn niet automatisch gelijk aan de derivaten; alleen de acht onveranderde derivaten in de bundel met de juiste namen en SHA-256 worden geaccepteerd. De herkomst en publicatierechten van de fragmenten zijn nog niet beoordeeld. Gebruik geen persoonlijke stemopnamen.

De lokale bestandskeuze toont namen en kan de bron verraden. Laat zo mogelijk iemand anders de selectie doen; de blindering is praktisch, niet cryptografisch. Beoordelingen en de willekeurige volgorde staan in localStorage. JSON/CSV-export gebeurt op het apparaat; bronkoppeling is een aparte expliciet bevestigde export. Vul geen persoonsgegevens in. Bij lokaal geblokkeerde opslag wordt gewaarschuwd; exporteer voor het sluiten. Bij openbare of gedeelde apparaten moeten bestanden en lokale beoordelingen na afloop handmatig worden verwijderd. Beschikbaarheid van export hangt af van browserinstellingen.

## Status en controles

De tests `tests/voice002-local.test.cjs` simuleren bestandscontrole met de acht lokale R01-derivaten, navigatie, het beluisterd-event, bewaren en exportacties. De echte audio, iOS-audiobediening en daadwerkelijk downloaden zijn niet getest door die tests. Laat voor samenvoeging op een fysieke iPhone/Safari de selectie vanuit Bestanden, alle acht fragmenten, volgorde, vier beoordelingen, herladen, opslag geweigerd, JSON/CSV/key-export en wissen testen. Leg testresultaten en toestemming van de projectleider vast. Een tijdelijke Arena-preview is geen definitieve openbare website en kan om toegang vragen of verlopen. Voeg audio pas toe aan een publieke omgeving nadat alle rechten en eventuele beperkingen per fragment zijn vastgesteld.

## Routering kandidaat

De bestaande verbindingstest `rif-lab-test.html` verwijst in deze kandidaat door naar `modules/arena-voice-002-r01/` en bevat een handmatige terugval-link. De Nederlandse en Arabische homepages krijgen een afzonderlijke Tarifit-toegang buiten de taalkeuze voor de lessen. De hoofdstijlen, groepselectie, NL/AR-lesinhoud en beoordelingslogica blijven behouden. De aanpassingen zijn in PR #18 voorbereid; zij zijn niet live zolang deze niet is samengevoegd.

Routing en lokale bestandsselectie zijn met DOM-simulaties gecontroleerd; een poging om een echte headless Chromium-test uit te voeren strandde op ontbrekende systeembibliotheken. Er is **geen** Safari- of fysieke iPhone-test uitgevoerd en er is voor deze kandidaat **geen live-HTTPS-inhoud gecontroleerd**. De oude live pagina is alleen een verbindingstest, niet de kandidaat-luistermodule. De projectleider moet de volgorde van productiepublicatie en iPhone-test expliciet bepalen: de eerder gevraagde goedkeuring en volledige tests vóór samenvoegen zijn nog niet vervuld.
