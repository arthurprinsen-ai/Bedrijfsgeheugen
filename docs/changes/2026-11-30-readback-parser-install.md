# Live readback installs its parser dependency

Since #6243 the SEO readback imports `parse5`. The live readback and SEO order engine workflows now install dependencies after Node setup. No check was removed or relaxed.
