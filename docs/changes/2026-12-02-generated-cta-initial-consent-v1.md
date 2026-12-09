# Check consent before emitting a commercial website event

The original generated website tracker now checks the current analytics choice before sending its CTA, scan-start and form-intent events. A first focus before consent does not consume the form-start marker. The existing critical event retry still checks current consent and uses the same event ID. The original page and engagement measurements retain their existing handling.

The sitewide tablet gate also reported layout shifts on existing blog articles. The hero intro now uses a root-relative width matching its current Instrument Sans measure. This removes the width change caused by swapping a font-dependent width while preserving content and the existing visibility threshold.
