"""Updates version 1 to the new APK on a running emulator and plays one round by tapping the screen.

Usage: phone_test.py old.apk new.apk
"""
import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET

APP = "com.rajmohan.impostor"
os.makedirs("screens", exist_ok=True)
count = 0
last_tap = None


def adb(*args, **kw):
    return subprocess.run(["adb", *args], capture_output=True, timeout=120, **kw).stdout


def nodes():
    adb("shell", "rm", "-f", "/sdcard/ui.xml")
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


def find(pattern, tries=60):
    global last_tap
    seen = []
    for n in range(tries):
        seen = nodes()
        for text, box in seen:
            if re.search(pattern, text):
                return text, box
        # A slow emulator can show "System UI isn't responding" over the game.
        for text, box in seen:
            if text == "Wait":
                click(box)
        # An overloaded emulator can drop a touch. A person would tap again, so do
        # that once, and print Android's input log to show what happened to the first.
        if n == 20 and last_tap in seen:
            print("no change, tapping again:", last_tap[0], flush=True)
            log = adb("logcat", "-d").decode(errors="replace").splitlines()
            print("\n".join([l for l in log if re.search("InputDispatcher|ANR in|not responding", l)][-15:]), flush=True)
            click(last_tap[1])
            last_tap = None
        time.sleep(1)
    shot("failed")
    sys.exit(f"Not on the screen: {pattern}\nSeen: {[t for t, _ in seen]}")


def click(box):
    adb("shell", "input", "tap", str((box[0] + box[2]) // 2), str((box[1] + box[3]) // 2))


def tap(pattern):
    global last_tap
    text, box = find(pattern)
    click(box)
    last_tap = (text, box)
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


def install(path):
    print(subprocess.run(["adb", "install", "-r", path], capture_output=True, text=True, check=True).stdout, flush=True)


# Version 1: type a name, then update without removing the app.
install(sys.argv[1])
launch()
tap("^(Edit )?Player 1$")
find("Remove Player 1")
adb("shell", "input", "keyevent", "KEYCODE_DEL")
adb("shell", "input", "text", "Zoya")
adb("shell", "input", "keyevent", "KEYCODE_ENTER")
find("^(Edit )?Zoya$")
adb("shell", "am", "force-stop", APP)

install(sys.argv[2])
info = adb("shell", "dumpsys", "package", APP)
assert b"android.permission.INTERNET" not in info, "must stay offline"
print(re.search(rb"versionName=\S+", info).group().decode())
adb("logcat", "-c")
start = time.time()
launch()
find("^Start the train$")
print(f"ready after {time.time() - start:.0f} s", flush=True)
find("Zoya")  # the name typed in version 1 is still there
shot("setup")

tap("See all 20")
find("^Done: Food$")
adb("shell", "input", "keyevent", "KEYCODE_BACK")
tap("^Start the train$")
for turn in range(4):
    find("For .* only")
    tap("^Open the door$")
    find("this is your word")
    if turn == 0:
        time.sleep(3)
        shot("word")
        adb("shell", "input", "keyevent", "KEYCODE_BACK")
        find("Leave this game")
        shot("leave")
        tap("(?i)^Keep playing$")
    tap("^(Next: |Everyone is ready)")
find("starts$")
shot("talk")
tap("^Vote now$")
for voter in range(4):
    find("who is the impostor")
    tap("^Player 2$" if voter != 1 else "^Zoya$")
    tap("^Vote for ")
find("^Scoreboard$")
shot("reveal")
text, _ = find("was the impostor!")
print(text)
tap("^Scoreboard$")
find("Round 1 of 5 done")
shot("scores")
adb("shell", "input", "keyevent", "KEYCODE_BACK")
tap("(?i)^Leave$")
find("^Start the train$")
adb("shell", "input", "keyevent", "KEYCODE_BACK")
# The page answers the back button, which takes a while when it has only just loaded.
for _ in range(60):
    if APP.encode() not in adb("shell", "dumpsys window | grep mCurrentFocus"):
        break
    time.sleep(1)
else:
    sys.exit("back on the first screen must close the app")
log = adb("logcat", "-d", "-s", "chromium:*", "AndroidRuntime:E").decode(errors="replace")
print("\n".join(l for l in log.splitlines() if "CONSOLE" in l)[:3000])
# Android prints "Process: <app>" under a crash. The uiautomator tool used by this
# test can crash by itself on exit, which is not a fault of the game.
page_errors = [l for l in log.splitlines() if "CONSOLE" in l and "Uncaught" in l]
assert f"Process: {APP}" not in log and not page_errors, log
print("Update and round without problems")
