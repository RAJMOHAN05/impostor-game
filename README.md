# Impostor

An offline Android party game for 3 to 10 players on one phone. Everyone gets the same secret word, but the impostor gets a different one. Give clues, talk, vote and find the impostor.

**Download:** [Impostor.apk](https://github.com/RAJMOHAN05/impostor-game/raw/main/download/Impostor.apk) (Android 8 or newer)

- 20 categories, 600 word pairs, no pair repeats until all are played
- Add your own words
- No ads, no account, no internet permission

## Code

| Path | What it is |
| --- | --- |
| `app/src/main/assets/words.js` | Word pairs, one pair per line |
| `app/src/main/assets/game.js` | Game rules |
| `app/src/main/assets/ui.js`, `style.css` | Screens |
| `app/src/main/java/.../MainActivity.java` | Android shell |

Open `app/src/main/assets/index.html` in a browser to try it without Android. Run the rule tests with `node --test tests/*.test.js`. Build with `./gradlew assembleRelease`; GitHub Actions also plays a round on Android emulators.

`download/Impostor.apk` is the signed app. Its signing key is not in this repository. Updates must be signed with the same key, and `versionCode` in `app/build.gradle` must go up.

Fonts: Lilita One and Nunito, SIL Open Font License (see `app/src/main/assets/fonts`).
