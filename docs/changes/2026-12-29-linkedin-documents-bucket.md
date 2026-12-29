# LinkedIn company carousel: a place for the PDF

On 29 December the company post was not published. The approved copy gets a PDF, but bucket `media` refuses `application/pdf`. The upload error was ignored, so only `LINKEDIN_DOCUMENT_ASSET_STORE_FAILED` was visible. No PDF had ever been stored.

Change:

1. New bucket `linkedin-documents`: public to read, PDF only, 8 MB. Only the service role writes.
2. The upload reports the reason of a refusal. An existing file passes only with identical bytes.
3. A paragraph that is only a link closes the previous page on one line, instead of filling a page with a broken address. All approved copy stays in the document.

Not changed: approval, independent review, publish right and read-back. Open: later steps of the document route have not run in production before.
