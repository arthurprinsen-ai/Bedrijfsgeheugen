# Blog table of contents no longer jumps while loading

The layout used `.wrap:has(>section)`. That only matches after the section has been parsed, so long pages first drew a sidebar and then moved it to a bar.

The rule now applies from the first paint. The generator only emits the table of contents ahead of a section, so the finished page looks the same.

The existing layout-shift test asserted the old selector text and now asserts the new one; its mobile and ordering checks are unchanged.
