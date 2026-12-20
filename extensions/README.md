# Original mechanics — portable reference implementation

This directory is a new, independently authored implementation of XYUniverse's
original mechanics design. It is **not** source recovered from a released game
APK, not a game engine, not a binary patch, and not linked to the Patcher APK.
The code is licensed GPL-3.0-only. No game artwork, level, audio, executable,
native offset, or proprietary game structure is embedded.

## Run
Use a C++17 compiler on Linux/macOS/WSL:
```sh
./extensions/test.sh
```
The script builds a temporary executable, runs checks, then deletes it. No
Android SDK or external dependencies are required.

## Implemented
- Six outward contact faces; host supplies a contact bit mask.
- Toggle: one state flip per new press. Hold: state follows contact.
  Once: latched after first press until level reset.
- Groups 1–10, OR/AND aggregation, no signal from an empty group.
- Actuator: six directions, 1–16 cells, 0.25–2.00x speed in quarter increments,
  six material identifiers, smooth non-overshooting travel toward either end
  with immediate change of travel direction on signal reversal.
- Button and Actuator configurations are plain copyable values. Runtime state
  is separate; copying configuration does not copy a pressed/latched state.
- A-bot: horizontal desired motion restricted to its starting axis, one
  180-degree reversal per blocked episode after a configurable delay.

## Deliberate provisional conventions — test against intended design
Coordinates use +Y Up and +Z Front; these are local reference coordinates,
not a statement about the original game. Group OR/AND policy is declared by
each Button; all Buttons of one group must agree, otherwise evaluation rejects
the configuration. Mixed AND/OR behavior was not specified sufficiently to
claim compatibility. Once starts off and stays latched until reset.
Actuator's base speed is supplied by the host; the controller takes only a
logical signal and calculates a position. No physical collision checks are
performed, and attached bodies are not moved by this library. A-bot's speed
and blocked-turn delay are host inputs, not guessed original constants;
if continuously blocked it reverses once and waits for a clear report.
The visual right-turn animation, stairs, death, pushing, sounds and robot limit
are outside this reference; they require an independently authorized host
interface and actual testing. The module does not implement a proposed
Invert option; opposing directions are represented explicitly.

## Integration status
No APK output changes. No existing game implementation reproduced. Actual
Button/Actuator configuration UI, copy/paste file serialization, editor guide
drawing, six-face contact detection, physics integration, and A-bot visual and
locomotion integration are not implemented here. The historical additional DEX
and native patch preferred editable sources remain missing. Do not label this
checkpoint as the complete corresponding source of Patcher 1.2.1 or Mekit 1.5.9.
