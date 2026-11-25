---
id: 12
title: Theme the staff page
labels: [wayfinder:task]
parent: map
status: closed
assignee: Max
blocked_by: [7, 10]
---

## Question

Dress the staff page from [Build the staff page](07-staff-page.md) in the approved look. The user asked for this on 25 Nov.

## Resolution

[public/staff.html](../public/staff.html) uses the same theme (`theme.css`, `art/`), but stays a normal scrolling page laid out for phones. It doesn't use the kiosk artboard.

### Layout
- **Header:** the parchment background, with "BUCKIN' BRONCO" in Sancreek and a ruled "STAFF" subtitle.
- **PIN entry:** a cream box and a plank UNLOCK button.
- **Entries:** each one is a plank showing its sheriff star (styled as on the Leaderboard), the name with its time underneath, and an ink DELETE button. Names wrap rather than truncate, so staff can always read the whole name.
- **RESET BOARD:** an ink button.

The logic is unchanged: PIN, confirm before delete or reset, and a backup before reset.

### Proof
In headless Edge at 390×844 (phone size), the page unlocked with the PIN and listed 7 Entries, all with full names.
