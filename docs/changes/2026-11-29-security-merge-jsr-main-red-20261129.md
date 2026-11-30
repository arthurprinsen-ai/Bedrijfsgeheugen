# Remove type-only jsr imports from four edge functions

**Observed:** after #6089-#6091 the backend lane failed on `no supabase edge function imports jsr: at build time` (run 46309507711), which blocked every promotion.

**Fix:** the type-only `jsr:@supabase/functions-js/edge-runtime.d.ts` import is removed from the four functions. Authorization logic is unchanged.

**Not proven:** a successful promotion after merge.
