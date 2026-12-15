# Oorspronkelijke providerinventaris: lockvoorwaarde voor afhankelijke SQL

Datum: 7 december 2026. Status: kandidaat voor de bestaande beschermde bronroute. Owner: original Supabase migration inventory owner.

Na [beschermde PR #6324](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6324), merge `190f4bbd42634a074a6dca08733299672e52260c`, is de werkelijk toegepaste identiteit `20261207110000:linkedin_personal_brief_policy_alignment` onafhankelijk bevestigd. De native inventaris van `2026-12-07T11:58:00.841056Z` bevat 910 paren met MD5 `de3c418a707c8b3f17c81519f25f9ffb`. De aanvullende readback van `2026-12-07T12:05:22.956151Z` behoudt het prefix van 909 paren, MD5 `f854412414f0ab4edf77132ef0f14b7a`.

Deze vierbestandswijziging bewaart alle historische rijen en bestaande metadata en neemt uitsluitend de reeds toegepaste identiteit op. De nog niet toegepaste auditmigratie blijft uitgesloten. De oorspronkelijke migratiepoort vereist voor een gewone nieuwe-SQL-kandidaat nog steeds een identieke head- en baselock. Deze correctie wordt daarom eerst als oorspronkelijke beschermde lockopvolging aangeboden; [afhankelijke PR #6380](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6380) behoudt zijn eigen bron-, preview-, autorisatie-, release- en productiecontrole.

De bestaande 17 integriteitscases en de historische replay door de oorspronkelijke learningcompiler toetsen de echte broninventaris. De lokale volledige replay is niet uitgevoerd wegens een I/O-fout bij de oorspronkelijke openbare bronoverdracht; native uitvoering op de exacte kandidaat blijft verplicht vóór promotie. Dit inventarisbewijs levert geen nieuwe runtime-uitkomst of technische auditreceipt op. De bestaande beschermde en terminale controles bepalen de uiteindelijke afleverstatus.

[Wijzigingsdocument](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/blob/main/docs/changes/2026-12-07-provider-910-migration-lock.md) · [Herstelopdracht #4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) · [ONE BRAIN #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
