# Lock row for the existing canonical calendar rollover

Migration 20270101000001 (canonical_content_calendar_rollover_v1, #6784) has been applied in production and independently read back. Append its exact identity and advance the capture time, preserving all 969 existing entries. No SQL or runtime change. Original source #6784; parent #4198; lock repair obligation engineering|migration-lock|canonical-content-calendar-rollover|20270101-v1. Dependency: #6785 required preflight.
