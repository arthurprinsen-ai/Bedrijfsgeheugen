# Alleen mails voorbereiden die verstuurd mogen worden — 27 december 2026

Parent #4198. Fingerprint `powerhouse|commercial-email|prepared-for-recipient-the-sender-must-refuse|20261227-v1`.

**Gemeten in productie:** sinds 23 november zijn 171 mails voorbereid. De verzender weigerde ze allemaal, omdat er per ontvanger geen vastgelegde toestemming is. Van de 605 contacten met een mailadres heeft er geen een die toestemming.

**Oorzaak:** de toestemmingsregel is in november beoordeeld (#6141). De verzender en de tekstschrijver volgen hem. De databasekant bleef een document en is nooit uitgerold.

**Herstel:** de twee voorbereidende functies gebruiken nu dezelfde regel als de verzender. De statusregel noemt de echte reden en het aantal toegestane ontvangers.

**Ongewijzigd:** de regel zelf, de verzender, afmeldingen, contactdruk en alle bestaande rijen. Er wordt geen toestemming vastgelegd of afgeleid. De status blijft een waarschuwing; een lege wachtrij wordt niet groen.

**Weer aan:** zodra bij een contact geldige toestemming is vastgelegd, wordt dat contact vanzelf weer meegenomen.

**Bewijs vooraf:** PostgreSQL 16 met functies die exact gelijk zijn aan productie. Vergelijking met de verzendregel op 195 gevallen: nergens soepeler, op 2 gevallen strenger (het getal 1 als datum).

**Niet meegenomen:** de overige onderdelen van het document uit #6141.

**Terugdraaien:** beschermde revert plus een migratie met de vorige functieteksten.
