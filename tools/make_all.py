import json, re, subprocess, sys
SRC = "/mnt/user-data/uploads/0426d5f8-f70e-46c8-bd02-c78176dc9fbe/119-Top-50-Traps_video.mp4"
T = json.load(open("transcript.json"))
WORDS = [w for s in T for w in s["words"]]
FIX = {"tachypnic": "tachypneic", "PACO2": "PaCO2", "PGP": "P-gp", "Clonus": "clonus", "xanthopsia": "xanthopsia"}
SHORTS = [
 ("01-trap-definition", 35.6, 69.9, r"What a Step 1 trap\nREALLY is"),
 ("02-sequence-errors", 397.5, 447.7, r"Hyperkalemia & cocaine:\nwhat comes FIRST?"),
 ("03-lookalikes-normals", 696.4, 749.6, r"The 2 blind spots\nbehind most misses"),
 ("04-task-sequence-mechanism", 749.7, 798.7, r"3 more traps that\ncost you points"),
 ("05-missed-question-flow", 840.0, 878.4, r"Missed a question?\nAsk yourself THIS"),
 ("06-five-lab-flips", 936.0, 986.9, r"5 lab flips\nStep 1 loves"),
 ("07-q-parvovirus-sickle", 993.2, 1069.6, r"Sickle cell, rash,\nretics near zero?"),
 ("08-q-gout-septic", 1072.5, 1142.6, r"Gout crystals found.\nSafe to send home?"),
 ("09-q-digoxin-clarithro", 1146.8, 1227.2, r"Digoxin + clarithromycin:\nthe famous-enzyme trap"),
]
def ts(t):
    h=int(t//3600); m=int(t%3600//60); s=t%60
    return f"{h}:{m:02d}:{s:05.2f}"
def ass_for(start, end):
    ws = [w for w in WORDS if w["s"] >= start - 0.05 and w["e"] <= end + 0.3]
    chunks, cur = [], []
    for w in ws:
        txt = w["w"].strip()
        for k, v in FIX.items(): txt = re.sub(rf"\b{re.escape(k)}\b", v, txt)
        if cur and (len(" ".join(c[0] for c in cur) + " " + txt) > 22 or w["s"] - cur[-1][2] > 0.6 or cur[-1][0][-1] in ".,?!:"):
            chunks.append(cur); cur = []
        cur.append((txt, w["s"], w["e"]))
    if cur: chunks.append(cur)
    head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter,74,&H00FFFFFF,&H00FFFFFF,&H003E3D0F,&H80000000,-1,0,0,0,100,100,0,0,1,6,0,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = []
    for i, c in enumerate(chunks):
        a = c[0][1] - start
        b = (chunks[i+1][0][1] - start) if i + 1 < len(chunks) and chunks[i+1][0][1] - c[-1][2] < 0.8 else c[-1][2] - start + 0.25
        text = " ".join(x[0] for x in c).rstrip(",")
        lines.append(f"Dialogue: 0,{ts(max(a,0))},{ts(min(b, end-start))},Cap,,0,0,0,,{{\\pos(540,1460)\\c&HC7D17F&}}{text}")
    return head + "\n".join(lines) + "\n"
only = sys.argv[1:]
for name, s, e, title in SHORTS:
    if only and name not in only: continue
    open(f"out/{name}.ass", "w").write(ass_for(s, e))
    subprocess.run(["./make_short.sh", SRC, str(s), str(e), title, f"out/{name}.mp4", f"out/{name}.ass"], check=True)
