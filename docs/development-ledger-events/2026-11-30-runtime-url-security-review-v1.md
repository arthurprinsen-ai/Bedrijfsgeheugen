# Runtime URL, authentication classification and script integrity review

Obligation delivery|security|runtime-url-review|20261130-v1; related #4661 and #4198. Independent SARIF review of run 46321699234 found 63 JavaScript results. Prior candidate hardens direct LinkedIn URL authority and OIDC error classification. This extension adds SHA-384 Subresource Integrity and anonymous CORS to the two reported cdnjs scripts on pages/scan.html (html2pdf 0.10.2 and qrcodejs 1.0.0). Existing URLs, versions and loading order are retained. Exact bytes matched a second distribution source and official cdnjs SHA-512 metadata; CORS headers allow anonymous integrity requests (log_uJ12va7902Wu, log_pApSe9ejxnx1). Modified bytes failed hash comparison. Chart.js was outside these two findings and its alternate distribution bytes differed; it is not claimed remediated.

23 isolated regressions passed (log_pApSe9ejxnx1), including prior 20 runtime tests and three SRI tests. Prior JS/type-stripped syntax checks passed. No Deno runtime, browser rendering/PDF/QR smoke test, fresh CodeQL, full overlap review or native CI has been completed. No production authorization, merge or deployment claimed. Main is still unprotected per independent readback.

Evidence: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/46321699234
