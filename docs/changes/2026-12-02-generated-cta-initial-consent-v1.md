# Check consent before emitting a commercial website event

The original generated website tracker now checks the current analytics choice before sending its CTA, scan-start and form-intent events. A first focus before consent does not consume the form-start marker. The existing critical event retry still checks current consent and uses the same event ID. The original page and engagement measurements retain their existing handling.
