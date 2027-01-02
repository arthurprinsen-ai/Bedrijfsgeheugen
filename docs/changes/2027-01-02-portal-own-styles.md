# Portal loads its own styles

- **What:** two stylesheets use a relative address instead of `https://www.bedrijfsgeheugen.nl`.
- **Why:** a preview or candidate showed the live styles, and the page hung when that address was slow. The browser check in #6842 timed out on it.
- **For customers:** no visible change on the live site; previews now show their own version.
