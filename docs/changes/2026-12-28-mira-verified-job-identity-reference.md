# Mira: a verified video can be stored

On 28 December a take passed every face and motion check for the first time under the current route. Storing it failed with HTTP 500: the database guard raised `INSTAGRAM_CANONICAL_MIRA_REFERENCE_REQUIRED`, because the router never wrote `identity_reference_id`. No earlier take had come this far, so the gap stayed hidden.

Change: the router writes the canonical master as `identity_reference_id` on a verified job. A manifest that names another identity is refused before any check. The database guard is unchanged.
