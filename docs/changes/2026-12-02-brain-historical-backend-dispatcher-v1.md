# Historische backendverificatie behoudt de oorspronkelijke kandidaat

Bij een al gemergde PR mag de bestaande alleen-lezen BRAIN-workflow een ontbrekende backend-testdispatcher laden uit de exacte commit van de beschermde workflow. De kandidaat blijft uitgecheckt op zijn oorspronkelijke commit. De dispatcher gebruikt de testbestanden en migratiecontrole uit die kandidaat. Gewone PR’s blijven hun eigen dispatcher gebruiken en missen die een bestand, dan faalt de run.

De eerdere herverificatie van #6260 stopte voordat de backendregressies draaiden. Met de actuele dispatcher slaagden lokaal 62 historische migratiecontroles en drie indextests op de oorspronkelijke kandidaat. De volledige beschermde herverificatie en afsluiting vereisen nog GitHub-uitvoering.
