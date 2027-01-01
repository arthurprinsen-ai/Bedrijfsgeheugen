# SEO wait test accepts a daily source that runs later

Follow-up on #6788. The technical audit, keyword source and page measurement must each have a good row in the last two days, instead of today. A source that fails for three days still makes the loop RED. Only this one read changes; access and all other rules stay the same.
