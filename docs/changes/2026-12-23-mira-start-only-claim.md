# Mira-reel: claim zonder eindbeeld

**Wat:** `assessMiraProviderBeforeSpend` geeft ook voor Veo 3.1 image2video met alleen een startbeeld de claimcode. Een ander eindbeeld dan het startbeeld blijft geweigerd.

**Waarom:** de goedgekeurde start-only route kreeg 422 bij `claim_generation`; de reel van 23 december bleef `WAITING_ASSET`.

**Ongewijzigd:** gezichtsgrens 0,90, plafond 300 credits, een claim en een generatie per dag, alle verifiers.

**Open:** live bewijs na uitrol van de router en de eerste natuurlijke claim.
