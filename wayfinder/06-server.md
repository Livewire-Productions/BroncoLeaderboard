---
id: 6
title: Build the local server that stores and ranks Entries
labels: [wayfinder:task]
parent: map
status: open
assignee:
blocked_by: []
---

## Question

Build a local Node server with no framework that:
- Serves the pages and assets to the local network.
- Keeps Entries in a JSON file that survives a restart or power cut.
- Ranks Entries: longest Ride first, earlier Ride first on a tie.
- Accepts a finished Entry from the Plinth idempotently, so a retried save never creates a duplicate.
- Pushes changes to every open Leaderboard.

This is done when a scripted check can post Entries (including a repeated post) and read back the top 10 in the right order, with the Position of an Entry outside the top 10.
