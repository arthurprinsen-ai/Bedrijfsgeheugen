# Foresight tests use a fixed date

The fixture ends on 2026-09-01. Tests that read the real clock failed from 2026-11-30, when the data became older than 90 days. They now pass a fixed date, and one test covers the staleness rule. Product code is unchanged.
