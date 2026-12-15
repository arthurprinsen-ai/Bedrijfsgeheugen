# De Social Learning-agent bewaart de meting bij een wachtende post

De geplande verwerking op 5 december om 09.01 uur schreef drie LinkedIn-evaluaties weg. De daaropvolgende opslag van de les faalde omdat de poststatus `pending_measurement` geen toegestane leerstatus is. Supabase weigerde de writes met SQLSTATE 23514.

Bekende wachtstatussen beginnen voortaan in het bestaande kandidaatstadium. Dezelfde toets bepaalt of een les verder mag. Andere poststatussen leveren een waarneming op, maar krijgen zonder erkende leerstatus geen les of effectclaim. De bestaande meetbevestiging kan in dezelfde uurlijkse agent verder.

[Incident #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
