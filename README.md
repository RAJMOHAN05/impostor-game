# Impostor

An offline 3D party game for Android, for 3 to 8 players on one phone. Every player has a coach in the train. The door opens and torch light shows a secret word; the impostor gets a different one. Give clues, talk for two minutes and vote. The coach with the most votes leaves the train.

**Download the newest version:** [Impostor.apk](https://github.com/RAJMOHAN05/impostor-game/releases/latest/download/Impostor.apk) (Android 8 or newer)

- 20 categories, 2,565 word pairs, and a played pair does not come back until the chosen categories are used up
- 5 rounds: 10 points for voting for the impostor, 20 points for an impostor who escapes
- No ads, no account, no internet permission

## Code

| Path | What it is |
| --- | --- |
| `app/src/main/assets/words.js` | Word pairs |
| `app/src/main/assets/game.js` | Game rules and screens |
| `app/src/main/assets/world.js` | 3D world and phone speed levels |
| `app/src/main/assets/models`, `tex` | Blender models and photo surfaces |
| `app/src/main/java/.../MainActivity.java` | Android shell |

Open `app/src/main/assets/index.html` in a browser to try it without Android. Run `node --test tests/*.test.js` for the quick checks and `./gradlew assembleRelease` for a build. GitHub Actions also updates version 1 to the new version and plays a round on Android emulators.

`download/Impostor.apk` is the signed app. Its signing key is not in this repository. Updates must be signed with the same key, and `versionCode` and `versionName` in `app/build.gradle` must go up.

Surfaces and sky: Poly Haven (CC0). 3D engine: three.js (MIT). Fonts: Lilita One and Nunito, SIL Open Font License (see `app/src/main/assets/fonts`).
