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
 ("collapse", "world", 3.2, "Thundering limestone wall collapse, one deep crack followed by falling rocks and gravel clattering to rest on flagstones inside a cave"),
 ("fall", "creature", 1.36, "A huge heavy body in leather armour hitting a stone floor hard, dull thud and quick metallic jingle of buckles in a cave"),
 ("glass", "world", 1.84, "Large glass mirror shattering with a loud crack, tinkling shards hitting stone floor in a vaulted chamber"),
 ("key", "object", 0.8, "Iron key turning in a stiff rusty padlock, two small metallic clicks and a satisfying heavy click, close mic"),
 ("leaves", "object", 1.2, "Single quick sweep through a pile of dry autumn leaves, crisp crackle and soft rustle as they settle"),
 ("match", "object", 0.92, "One wooden match striking sharply on a matchbox and flaring into flame with a soft hiss, close mic"),
 ("press", "world", 2.32, "Heavy industrial compression press whirring, a deep metal crunch then hydraulic pressure hissing out"),
 ("prism", "world", 2.04, "Faint glass resonating into a sweeping crystalline shimmer, a single airy magical pulse dispersing into water droplets"),
 ("relay", "object", 0.96, "A heavy Bakelite push button snapping down, followed by an electric relay clacking into place in a utility room"),
 ("rope", "object", 1.12, "Hemp rope being pulled tight around wood with a quick coarse scrape and a taut low creak, close mic"),
 ("sack", "object", 0.84, "A crumpled brown paper lunch bag being unfolded, close, brief papery crackle and rustle"),
 ("shovel", "object", 1.12, "One iron shovel digging into loose sand, gritty sharp scoop and a soft scatter of grains, close mic"),
 ("stride", "creature", 0.8, "One gigantic heavy leather boot stomping on a stone floor, deep thump with loose gravel crunch, short cavern echo"),
 ("windlass", "world", 1.88, "Rusty hand winch turning quickly, chain rattling over a pulley, solid metal clunk at the stop in an empty mine shaft"),
 ("wings", "creature", 1.06, "A single small finch takes off right next to the microphone. A fast short flutter of very light dry feathered wing beats fading away, clean isolated wildlife recording, no bird calls, no background, no voices or music"),
 ("spring", "object", 1.38, "Close-up watchmaker foley. A tiny clockwork bird is wound by hand. Two rapid turns of a little brass ratchet, a short spring whirr running down and stopping. Small precise clicks, no tune, no chirps, no ambience or music"),
 ("bauble", "object", 1.16, "A small hollow polished brass ornament hits the ground with a fine metallic ping, then a couple of softer little bounces and a brief rustle in dry grass. Close-up prop foley, isolated, no other sounds or music"),
 ("hollow", "ambient", 16, "Deep limestone cavern, quiet spacious room tone. A steady soft draft of air rolls through a vaulted stone passage. Dark, diffuse, distant, nearly still. Natural field recording, no distinct events, no water sounds, no music or voices."),
 ("flame", "ambient", 8.24, "Resinous wooden torch burning steadily nearby, small flame softly hissing with delicate intermittent crackles of pitch. Close natural recording, quiet and dry. No background, music or speech."),
 ("drip", "world", 0.76, "One small clear drop of water falling into a shallow puddle on a stone floor. A delicate sharp tick and tiny splash at the start, dry close microphone. Natural foley, no echo, music or voices."),
 ("step-puddle", "step", 0.72, "A single careful leather boot footstep in a very shallow puddle over stone. One weighty contact, soft wet slap, tiny spray of droplets. Close dry realistic foley, no music or voices."),
 ("step-sand", "step", 0.72, "One boot sinks into fine dry beach sand. A short soft thump with a granular sliding crunch under the sole. One footfall only. Isolated foley with no wind, waves or music."),
 ("step-leaf", "step", 0.72, "A single careful boot footstep on a carpet of fallen oak leaves. Soft earthy impact, fine papery rustle and the crisp crackle of dry leaves. Close natural foley, no other sound or music."),
 ("step-grit", "step", 0.72, "A single sturdy boot stepping onto small loose stones in a gravel path. A soft low thud with a dry brief crunch of grit. One close footfall, no voices, music or background."),
 ("step-tile", "step", 0.64, "One firm footstep of a worn leather boot on a smooth hard limestone tile. One warm heel knock and a subtle scuff as the sole settles. Dry close recording, no echo, music or voices."),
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
            variants = clip.get("alternates", [])
            records = selected.get("alternates", [])
            if len(variants) != len(records):
                sys.exit(f"Missing alternate for {name}.")
            for variant,record in zip(variants,records):
                path=library/variant["file"]
                if record.get("sha256") != hashlib.sha256(path.read_bytes()).hexdigest():
                    sys.exit(f"Unexpected alternate for {name}.")
            continue
        if any(e.get("file") == name and e.get("model", "").startswith("eleven_text_to_sound_") for e in active):
            sys.exit(f"Found a previous charge for {name}. Restore the manifest before requesting more clips.")
        credit=math.ceil(rate*Decimal(str(duration)))
        # Footsteps share the existing object-effects allocation.
        def allocation(category):
            return "object" if category=="step" else category
        subtotal=sum(upper_bound(x) for x in active if allocation(x.get("category"))==allocation(group))
        print(name, duration, "seconds",credit or "unpriced")
        if not execute: continue
        if reserved+credit>LIMIT or subtotal+credit>caps[allocation(group)]:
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
    count=sum(1+len(x.get("alternates",[])) for x in available.values())
    print(f"Verified {count} clips for {len(available)} cues. Planned cues: {len(effects)}")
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
