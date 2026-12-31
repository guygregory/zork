"""Offline, resumable ElevenLabs v3 sound generation with a project credit cap.

Verify the existing v2 library by default. New v3 cues require a key and a verified maximum
credits/second for this account. Never retry a paid request automatically.
"""
import hashlib, json, os, sys, urllib.request, uuid, math, pathlib
from decimal import Decimal

MODEL = "eleven_text_to_sound_v3"
LIMIT = 80000
caps = {"ambient":10000, "object":8000, "creature":7000, "world":5000}
root = pathlib.Path(__file__).resolve().parents[1]
library = root / "public/sfx"
ledger = root / "audio.jsonl"
effects = [
 ("meadow", "ambient", 16, "Soft breeze over tall meadow grass, distant woodland songbird, quiet idyllic countryside"),
 ("woods", "ambient", 15, "Whispering oak leaves brushing in wind, rustling foliage and a distant solitary woodpecker"),
 ("home", "ambient", 13, "Silent abandoned old wooden cottage, tiny intermittent timber creaks, outside breeze muffled"),
 ("cave", "ambient", 18, "Very quiet subterranean air and distant isolated water droplets, deep limestone cave"),
 ("mine", "ambient", 13, "Quiet air moving inside a deep abandoned mine shaft, faint creak of timber under load"),
 ("river", "world", 11, "Steady rush of a turbulent cold river flowing over rocks"),
 ("falls", "world", 14, "Thundering large waterfall heard from a distance, wind through mist"),
 ("machine", "world", 7, "Low pulsing rumble of huge hydraulic turbines in an underground dam"),
 ("mailbox", "object", 1.5, "Small metal rural mailbox lid opening, hinge squeaks then a soft metal clack"),
 ("paper", "object", 1, "Single crisp fold of a paper leaflet being picked up"),
 ("take", "object", .75, "Single soft leather satchel and fabric movement"),
 ("case", "object", 1.7, "A hand puts a valuable metal object on a wooden display shelf"),
 ("window", "object", 2, "Sticking old wood sash window opening with a scrape and muted wooden knock"),
 ("rug", "object", 2, "Thick heavy carpet dragging over dusty wooden floor boards"),
 ("hatch", "object", 2, "Heavy wooden cellar trap door swings up with a groaning hinge"),
 ("lantern", "object", .7, "Tiny brass lantern switch clicked once"),
 ("door", "object", 1.8, "Heavy wooden door opens on an old hinge"),
 ("sword", "object", 1, "A steel sword cuts through the air and rings against iron"),
 ("step-grass", "object", .65, "Single bootstep in dry meadow grass"),
 ("step-wood", "object", .65, "Single bootstep on an old floorboard"),
 ("step-rock", "object", .65, "Single bootstep on loose underground stone"),
 ("troll", "creature", 2, "Deep hostile roar from an enormous brutish cave troll"),
 ("thief", "creature", 2, "Stealthy shuffling leather boots and the faint clink of coins"),
 ("cyclops", "creature", 3, "Breathing of a giant one eyed monster deep in a cave"),
 ("grue", "creature", 3, "Disturbing guttural clicking and breath right behind you in complete darkness"),
 ("bell", "world", 5, "One ceremonial brass bell struck once, long natural decay"),
 ("water", "world", 3, "A small inflatable boat splashes into a river"),
 ("valve", "world", 4, "Old valve turning with a metallic groan followed by a floodgate releasing"),
 ("mirror", "world", 3, "Violent earthquake rumble and shimmering glass vibrating"),
 ("bird", "creature", 2, "A single tiny canary chirping naturally outside"),
]
def read():
    return [json.loads(line) for line in ledger.read_text().splitlines() if line]
def append(entry):
    with ledger.open("a") as f:
        f.write(json.dumps(entry)+"\n")
        f.flush()
        os.fsync(f.fileno())
def run():
    execute="--generate" in sys.argv
    key=os.environ.get("ELEVENLABS_API_KEY")
    rate=Decimal(os.environ.get("VERIFIED_V3_MAX_CREDITS_PER_SECOND","0"))
    if execute and (not key or not rate.is_finite() or rate<=0):
        sys.exit("Set ELEVENLABS_API_KEY and a verified v3 maximum rate before requesting audio.")
    entries=read()
    completed={x["id"] for x in entries if x.get("status")=="complete"}
    active=[x for x in entries if x.get("status")!="reserved" or x["id"] not in completed]
    if any(x.get("status")=="reserved" for x in active):
        sys.exit("Unreconciled request in audio.jsonl. Check billing before further generation.")
    spent=sum(x["credits"] for x in active)
    # Account for fractional pricing as well as the per-generation integer
    # charges when deciding whether a new request is safe.
    def upper_bound(record):
        if record.get("takes"):
            return sum(max(t["credits"], math.ceil(t["priceCredits"])) for t in record["takes"])
        return record["credits"]
    reserved = sum(map(upper_bound, active))
    if reserved > LIMIT:
        sys.exit("Credit limit exceeded.")
    if execute:
        library.mkdir(exist_ok=True)
    index=root/"src/sfx.json"
    available=json.loads(index.read_text())
    for name,group,duration,prompt in effects:
        if name in available:
            clip = available[name]
            path = library / clip["file"]
            if not path.is_file() or not path.stat().st_size:
                sys.exit(f"Missing published clip {path}. Restore the file from Git.")
            selected = next((e for e in reversed(active) if e.get("file") == name and e.get("model", "").startswith("eleven_text_to_sound_")), None)
            if not selected or selected.get("status") != "complete":
                sys.exit(f"Missing generation record for {name}.")
            if selected.get("sha256") != hashlib.sha256(path.read_bytes()).hexdigest():
                sys.exit(f"Unexpected file contents for {name}.")
            continue
        if any(e.get("file") == name and e.get("model", "").startswith("eleven_text_to_sound_") for e in active):
            sys.exit(f"Found a previous charge for {name}. Restore the manifest before requesting more clips.")
        credit=math.ceil(rate*Decimal(str(duration)))
        subtotal=sum(upper_bound(x) for x in active if x.get("category")==group)
        print(name, duration, "seconds",credit or "unpriced")
        if not execute: continue
        if reserved+credit>LIMIT or subtotal+credit>caps[group]:
            sys.exit("Request exceeds credit allowance.")
        entry=dict(id=str(uuid.uuid4()), file=name,category=group,model=MODEL,duration=duration,prompt=prompt,credits=credit,status="reserved")
        append(entry)
        data=json.dumps(dict(text=prompt+". Natural isolated sound, no music or speech.",model_id=MODEL,duration_seconds=duration,loop=group=="ambient" or name in ["river","falls","machine"])).encode()
        req=urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation",data,{"xi-api-key":key,"Content-Type":"application/json"})
        with urllib.request.urlopen(req,timeout=150) as res:
            buf=res.read()
            (library/(name+".mp3")).write_bytes(buf)
            actual=math.ceil(Decimal(res.headers["character-cost"]))
        entry.update(status="complete",credits=actual,sha256=hashlib.sha256(buf).hexdigest(),
                     loop=group=="ambient" or name in ["river","falls","machine"])
        append(entry)
        active.append(entry)
        spent+=actual
        reserved += actual
        # Review and mix new takes before release. Keep unreviewed audio low.
        available[name]=dict(file=name+".mp3", gainDb=-15, offset=0, loop=entry["loop"])
        index.write_text(json.dumps(available,indent=2)+"\n")
        if actual>credit: sys.exit("Rate changed, further generation stopped.")
    print(f"Verified {len(available)} published clips. Planned cues: {len(effects)}")
    print("Reported credits:",spent,"Remaining:",LIMIT-spent)
    print("Conservative total including rounded-up take prices:", reserved)
if __name__=='__main__':
    if '--generate' in sys.argv:
        import fcntl
        with ledger.open('r') as lock:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            run()
    else:
        run()
