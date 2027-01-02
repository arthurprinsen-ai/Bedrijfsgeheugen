# Dependabot updates can reach main

Dependabot changes a version and nothing else. Admission asks every candidate for metadata and closure files, so these pull requests stayed red until a session completed them.

The existing recovery supervisor now completes the original pull request: it brings the branch to current main, adds the three closure files, writes the metadata from facts and starts the normal checks. Auto-merge waits for those checks. Admission itself did not change.

It only does this for npm updates with Dependabot's account id, commits that GitHub verified, exact versions and no major update. GitHub Actions updates, major updates, extra files and branches that someone else changed are left alone and named in the run. An update of an action runs with secrets and keeps its reviewer.

The locale test accepted one exact version of three packages. It now accepts exact versions of the same major that are not older than the reviewed one.

The weekblog writer starts its own required checks after it opens a candidate. Before, GitHub held them, and the open candidate stopped the next runs. The writer still does not merge.
