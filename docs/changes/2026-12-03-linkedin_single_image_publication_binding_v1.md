# LinkedIn-publicatiemachtiging voor één beeld

De bestaande eenmalige machtiging koppelt de LinkedIn-beelddigest aan kalenderdag, kanaal, definitieve tekst, afbeeldings-ID en de onafhankelijke goedkeuring van exact hetzelfde bestand. De database vergelijkt de opgeslagen combinatie bij uitgifte én bij gebruik. Alleen JPEG en PNG met een LinkedIn-afbeeldings-ID zijn opgenomen. Tekst en Instagram blijven hun bestaande route gebruiken.

De migratie bevat positieve en negatieve PostgreSQL-controles. Deze wijziging bevat geen upload of externe publicatie. Voor automatische beeldposts moet de bestaande redactie het geverifieerde manifest aanleveren en moet de oorspronkelijke uitgever de afbeelding bij de post voegen en het ID na publicatie vergelijken.
