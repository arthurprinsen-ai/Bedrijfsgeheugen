# English demo link and duplicate blog title, 16 December 2026

- On English pages the language runtime rewrote `/portaal/demo` to `/en/portaal/demo`, which returns 404. The signed-in app paths under `/portaal/` are now left as they are; `/portaal-demo` still gets its English twin.
- Two blog pages shared the title "Kennis borgen mkb: voorkom kennisverlies bij vertrek". One now uses its own H1 as title.
- The runtime asset version is rotated to `cms-i18n-20261216-1`.

Found by the post-merge production readback, which was already failing on this link before 16 December's SEO change.
