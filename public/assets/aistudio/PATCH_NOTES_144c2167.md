# Capstan Transfer-Recovery Patch

This overlay contains the modified `src/game/physics.ts` and `src/game/physics.test.ts` from the extracted game copy.

## What changed

A connected relay now has a transfer-recovery zone when the barge is below that relay's configured `activeProgressMin`. While the player is hauling, this recovery mode pulls at 60% of the usual mode haul speed; regular speed resumes automatically once the barge re-enters the normal operating range. The reduced speed remains forward-positive against the Level 2 maximum configured surge for MOSS, MIST, and AMBER. A disconnected relay still cannot recover the barge. Normal active-zone limits and behavior remain unchanged.

## Apply

Unzip this package over the game project root, preserving the included `src/game/` paths. Review the two files if the project has changed since the source archive used for this patch.

## Verification

The extracted project test suite passed: 14 tests, including recovery tests for all three pigment modes and a disconnected-relay negative case. A clean lint/build check could not be completed in this environment because the installed dependencies were missing required platform-specific TypeScript and Vite/Rolldown packages; this patch should not be interpreted as a verified clean production build.
