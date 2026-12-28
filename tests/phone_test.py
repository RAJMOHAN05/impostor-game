"""Installs the APK on a running emulator and plays one round by tapping the screen."""
import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET

APP = "com.rajmohan.impostor"
os.makedirs("screens", exist_ok=True)
count = 0


def adb(*args, **kw):
    return subprocess.run(["adb", *args], capture_output=True, timeout=120, **kw).stdout


def nodes():
    adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
    raw = adb("exec-out", "cat", "/sdcard/ui.xml")
    try:
        root = ET.fromstring(raw)
    except ET.ParseError:
        return []
    out = []
    for n in root.iter("node"):
        text = (n.get("text") or n.get("content-desc") or "").strip()
        box = list(map(int, re.findall(r"\d+", n.get("bounds", "")))) if n.get("bounds") else []
        if text and len(box) == 4:
            out.append((text, box))
    return out


def find(pattern, tries=20):
    seen = []
    for _ in range(tries):
        seen = nodes()
        for text, box in seen:
            if re.search(pattern, text):
                return text, box
        # A slow emulator can show "System UI isn't responding" over the game.
        for text, box in seen:
            if text == "Wait":
                click(box)
        time.sleep(1)
    shot("failed")
    sys.exit(f"Not on the screen: {pattern}\nSeen: {[t for t, _ in seen]}")


def click(box):
    adb("shell", "input", "tap", str((box[0] + box[2]) // 2), str((box[1] + box[3]) // 2))


def tap(pattern):
    text, box = find(pattern)
    click(box)
    print("tapped:", text, flush=True)
    time.sleep(1)


def shot(name):
    global count
    count += 1
    with open(f"screens/{count:02d}-{name}.png", "wb") as f:
        f.write(adb("exec-out", "screencap", "-p"))


def launch():
    adb("shell", "am", "start", "-W", "-n", f"{APP}/.MainActivity")


# The emulator's own launcher can hang and cover the game with a system dialog.
adb("shell", "settings", "put", "global", "hide_error_dialogs", "1")
print(subprocess.run(["adb", "install", "-r", sys.argv[1]], capture_output=True, text=True, check=True).stdout)
assert b"android.permission.INTERNET" not in adb("shell", "dumpsys", "package", APP), "must stay offline"
launch()
find("Lights off")
shot("home")

tap("^(Edit )?Player 1$")
find("Change player|Remove Player 1")
shot("keyboard")
adb("shell", "input", "keyevent", "KEYCODE_DEL")
adb("shell", "input", "text", "Aman")
adb("shell", "input", "keyevent", "KEYCODE_ENTER")
find("Aman")

tap("Lights off")
words = set()
for turn in range(4):
    find("Everyone else, close your eyes")
    tap("turn the torch on")
    lens, _ = find("turn the torch off")
    if turn == 0:
        shot("torch")
    words.add(lens)
    tap("^(Pass the phone|Everyone has seen)")
assert len(words) == 2, f"one player must get a different word: {words}"
find("starts$")
shot("clue")

# Closing the app in the middle of a round must not lose it.
adb("shell", "am", "force-stop", APP)
launch()
tap("Clues done")
find("Talk it out")
shot("talk")
tap("Vote now")
for voter in range(4):
    text, _ = find(f"Vote {voter + 1} of 4")
    tap("^Player 2$" if voter != 1 else "^Aman$")
find("All votes are in")
tap("Shine the torch")
text, _ = find("is caught|was the impostor")
if "caught" in text:
    tap("Show the words")
    tap("^No$")
    tap("See the result")
find("was the impostor")
shot("result")
adb("shell", "input", "keyevent", "KEYCODE_BACK")
find("Lights off")
find("Aman")
adb("shell", "input", "keyevent", "KEYCODE_BACK")
time.sleep(2)
assert APP.encode() not in adb("shell", "dumpsys window | grep mCurrentFocus"), "back on the first screen closes the app"
log = adb("logcat", "-d", "-s", "chromium:E", "AndroidRuntime:E").decode(errors="replace")
# Android prints "Process: <app>" under a crash. The uiautomator tool used by this
# test can crash by itself on exit, which is not a fault of the game.
assert f"Process: {APP}" not in log and "Uncaught" not in log, log
print("Round played without problems")
