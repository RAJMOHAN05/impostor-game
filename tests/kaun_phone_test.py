"""Plays one round of Kaun Imposter? on a running emulator. Usage: kaun_phone_test.py kaun.apk"""
import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET

APP = "com.rajmohan.kaunimposter"
os.makedirs("screens", exist_ok=True)


def adb(*args):
    return subprocess.run(["adb", *args], capture_output=True, timeout=300).stdout


def nodes():
    adb("shell", "rm", "-f", "/sdcard/ui.xml")
    adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
    try:
        root = ET.fromstring(adb("exec-out", "cat", "/sdcard/ui.xml"))
    except ET.ParseError:
        return []
    out = []
    for n in root.iter("node"):
        text = (n.get("text") or n.get("content-desc") or "").strip()
        if text:
            out.append((text, [int(x) for x in re.findall(r"\d+", n.get("bounds"))]))
    return out


def shot(name):
    with open(f"screens/{name}.png", "wb") as f:
        f.write(adb("exec-out", "screencap", "-p"))


def fail(why):
    shot("failed")
    sys.exit(why)


def find(pattern, tries=40):
    seen = []
    for _ in range(tries):
        seen = nodes()
        for text, box in seen:
            if text == "Wait":  # "System UI isn't responding" on a slow emulator
                click(box)
            if re.search(pattern, text, re.I):
                return box
        time.sleep(1)
    fail(f"Not on the screen: {pattern}\nSeen: {[t for t, _ in seen]}")


def click(b):
    adb("shell", "input", "tap", str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
    time.sleep(1.5)


def see(r, g, b):
    """The place on the screen that has this color. Old WebViews report wrong places for text after scrolling."""
    raw = adb("exec-out", "screencap")
    w, h = int.from_bytes(raw[:4], "little"), int.from_bytes(raw[4:8], "little")
    px = raw[len(raw) - w * h * 4:]
    hits = [(i // 4 % w, i // 4 // w) for i in range(0, len(px), 4)
            if abs(px[i] - r) < 8 and abs(px[i + 1] - g) < 8 and abs(px[i + 2] - b) < 8]
    if len(hits) < 50:
        fail(f"The color {r},{g},{b} is not on the screen")
    x, y = (sorted(v)[len(v) // 2] for v in zip(*hits))
    print("Seen at", x, y, flush=True)
    return [x, y, x, y]


SECRET = r"you are the imposter"
print(adb("install", "-r", sys.argv[1]).decode())
adb("logcat", "-c")
# The emulator's own launcher can be slow and cover the game with a message. Crashes of the game are read from the log below.
adb("shell", "settings", "put", "global", "hide_error_dialogs", "1")
adb("shell", "am", "start", "-W", "-n", f"{APP}/.MainActivity")
find("players player 1")
shot("1-home")
click(find("^start game$"))

imposters, words = 0, set()
for player in (1, 2, 3):
    x1, y1, x2, y2 = find("hold to reveal")
    before = {t for t, _ in nodes()}
    x, y = str((x1 + x2) // 2), str((y1 + y2) // 2 - 150)
    hold = subprocess.Popen(["adb", "shell", "input", "swipe", x, y, x, y, "12000"])
    time.sleep(2)
    shot(f"2-player{player}-holding")
    held = {t for t, _ in nodes()}
    if hold.poll() is not None:
        fail("The screen was read too late, the finger was already up")
    new = {t for t in held - before if not re.search(r"next player|start game|^player \d", t, re.I)}
    print("player", player, "sees", new, flush=True)
    if not new:
        fail("Holding the card shows nothing")
    if any(re.search(SECRET, t, re.I) for t in new):
        imposters += 1
    else:
        words |= new
    hold.wait()
    time.sleep(1.5)
    shot(f"3-player{player}-released")
    left = {t for t, _ in nodes()} & new
    if left:
        fail(f"Still on the screen after letting go: {left}")
    click(find("^(next player|start game)$"))
if imposters != 1 or len(words) != 1:
    fail(f"Expected one imposter and one word, got {imposters} and {words}")

find("starts the conversation")
shot("4-talk")
click(find("^reveal imposter & word$"))
click(find("^yes$"))
find(re.escape(next(iter(words))))
shot("5-answer")
click(find("^new game$"))
find("players player 1")
for _ in range(3):
    adb("shell", "input", "swipe", "300", "900", "300", "300", "300")
time.sleep(1.5)
shot("6-credit")
print("The screen reader puts the badge at", find("@rajmohan_ev07"), flush=True)
click(see(225, 48, 108))  # the pink middle of the badge
time.sleep(3)
shot("7-instagram")
opened = [l for l in adb("logcat", "-d").decode(errors="replace").splitlines() if "START u0" in l and "act=android.intent.action.VIEW" in l and "instagram.com" in l]
print("The badge opened:", opened, flush=True)
if not opened:
    fail("The Instagram badge opened nothing")
adb("shell", "input", "keyevent", "4")
time.sleep(2)
crash = [l for l in adb("logcat", "-d").decode(errors="replace").splitlines() if "FATAL EXCEPTION" in l or ("chromium" in l and "Uncaught" in l)]
if crash:
    fail("\n".join(crash))
print("The round worked: one imposter, one word, and nothing stays visible after letting go.")
