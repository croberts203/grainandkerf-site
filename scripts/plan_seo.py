"""Search titles for every plan page, plus "Before you build" guides on the most searched plans.
Safe to run again after plan pages are republished: python3 scripts/plan_seo.py
Titles: people search "<thing> plans", and Google cuts titles near 60 characters."""
import re, glob, html, datetime
TODAY = datetime.date.today().isoformat()

def T(head, rows, cap=''):
    return ('<div style="overflow-x:auto"><table>' + (f'<caption style="text-align:left;font-weight:600;padding:8px 10px">{cap}</caption>' if cap else '')
            + '<thead><tr>' + ''.join(f'<th>{x}</th>' for x in head) + '</tr></thead><tbody>'
            + ''.join('<tr>' + ''.join(f'<td>{x}</td>' for x in r) + '</tr>' for r in rows) + '</tbody></table></div>')
def P(*a): return ''.join(f'<p>{x}</p>' for x in a)
def UL(*a): return '<ul>' + ''.join(f'<li>{x}</li>' for x in a) + '</ul>'
def H(t): return f'<h3 style="font-size:22px;margin:24px 0 8px">{t}</h3>'

def soil(L, W, D=11):  # inside of the bed: 1 1/2" boards on all four sides
    cf = (L - 3) * (W - 3) * D / 1728
    return cf
def bedrow(L, W):
    cf = soil(L, W); import math
    return (f'{L//12} × {W//12} ft', f'4 at {L}"', f'4 at {W-3}"', f'{cf:.0f} cu ft', f'{math.ceil(cf/1.5)} bags')

G = {
'adirondack-chair': ('Adirondack Chair Plans: Free Cut List and Cutting Plan', 'Adirondack chair', H('Which wood to use') + T(['Wood', 'Good for', 'Watch out for'], [
 ('Western red cedar', 'Light, easy to cut, lasts outdoors unfinished', 'Soft: drill pilot holes near the ends'),
 ('Cypress', 'Weathers well, common in the Southeast', 'Can be sappy, so let it dry first'),
 ('White oak', 'Very strong and long lasting', 'Heavy, and hard on screws without pilot holes'),
 ('Pine, painted', 'The cheapest way to build one', 'Prime and paint every face and end, or it rots')])
 + H('Screws matter more than you think') + P('Use stainless steel or coated exterior screws. Plain steel reacts with cedar and oak and leaves black streaks within a season. Drill a pilot hole and countersink every one, and keep heads just below the surface so nobody sits on one.')
 + H('Mistakes that spoil the chair') + UL('<b>Slats with no gap.</b> Water sits between them and rots the edges. Use a 1/2" spacer block, not your eye.', '<b>A mismatched pair of stringers.</b> Clamp the two together and cut or sand them as one, or the chair rocks.', '<b>Sharp front edge.</b> Round over the first seat slat well. It’s the part your legs rest on.', '<b>Flat-cut arms on a soft lawn.</b> Check the finished chair on a flat floor before you glue the arm joints, so any twist gets fixed there.')
 + H('Common questions') + P('<b>How long do they last?</b> Cedar left outside usually gives many years if the feet can dry. Stand it on a patio or on pads, not in wet grass.', '<b>Can I build a pair?</b> Yes, and it’s faster per chair. Make paper templates of the stringer and arm once, then cut all the parts for both. Add the <a href="/plans/adirondack-footrest/">matching footrest</a> from the offcuts.')),

'raised-bed': ('Raised Garden Bed Plans: Free Cut List and Soil Chart', 'raised bed', H('Sizes, cut list and how much soil to buy') + T(['Bed size', 'Long side boards', 'End boards', 'Soil when full', '1.5 cu ft bags'], [bedrow(48, 36), bedrow(72, 36), bedrow(96, 36), bedrow(96, 48)]) + P('Every size uses two rows of 2×6 and four 11" corner posts. On the 8 ft beds, add a fifth and sixth post at the middle of the long sides, because wet soil pushes long boards outward.', 'Four feet is as wide as most people can reach into from both sides. If the bed sits against a fence, keep it to about 30".')
 + H('Is 11 inches deep enough?') + P('For lettuce, beans, peppers and herbs, yes. For tomatoes and carrots, loosen the ground under the bed with a fork before you fill it so roots can keep going. On concrete, build it three boards high.')
 + H('Cedar or treated lumber?') + P('We used cedar because it resists rot without added chemicals. Pressure-treated lumber sold for home use today no longer uses the old arsenic-based treatment and lasts longer, but many gardeners still prefer untreated wood around food. If you use treated boards, choose ones rated for ground contact.')
 + H('Mistakes to avoid') + UL('<b>Building on a slope.</b> Dig the high side in until the frame sits level, or water runs to one end.', '<b>Filling with plain topsoil.</b> It packs hard. Mix it with compost.', '<b>Regular screws.</b> Use exterior or stainless ones, two at every board end.')
 + P('Need something off the ground? See the <a href="/plans/elevated-planter/">elevated planter</a>.')),

'cornhole-boards': ('Cornhole Board Plans: Regulation Size and Free Cut List', 'cornhole boards', H('Regulation cornhole dimensions') + T(['Measurement', 'Regulation'], [('Board', '48" × 24"'), ('Hole', '6" across'), ('Hole center', '9" from the top edge, 12" from each side'), ('Height at the back', '12"'), ('Distance between boards', '27 ft, front edge to front edge'), ('Bags', '6" × 6", about 1 lb each, eight in two colors')])
 + H('A smaller set for tailgates') + P('Cut the tops to 36" × 24" and the side rails to 36". Keep the end rails, the hole and the legs the same. Two boards then stack in most car trunks. For kids, put the boards 10 to 15 ft apart.')
 + H('Getting a clean 6 inch hole') + P('Draw the circle, drill a 3/8" starter hole just inside the line, and cut slowly with a fine jigsaw blade. Then sand to the line. Round over the top edge of the hole so bags drop instead of catching. A router on a <a href="/plans/circle-jig/">circle jig</a> gives a cleaner edge than a jigsaw.')
 + H('Making the bags slide right') + UL('Sand the top to 150 grit, wipe it clean, and use thin coats of water-based polyurethane.', 'Sand lightly with 220 grit between coats. Three to five coats is plenty.', 'Too slick? Scuff the last coat with a fine pad. Too slow? Add another coat.')
 + H('Common questions') + P('<b>How much plywood do I need?</b> One 4×8 sheet makes four tops, which is two full sets. Split the sheet with a friend.', '<b>Do I need 3/4" plywood?</b> 1/2" is lighter and works if you add a cross brace under the middle, but bags bounce more on it.')),

'picnic-table': ('Picnic Table Plans, 6 ft: Free Cut List for 2x4 and 2x6', 'picnic table', H('How many people it seats') + P('Allow about 24" of bench for each adult. A 6 ft table seats three on a side, six in all.', '<b>Want 8 ft?</b> Don’t just use longer boards. Add a third leg frame in the middle, because 2×6 seats sag and bounce over a long span. That size seats eight.')
 + H('Which lumber') + T(['Lumber', 'Why pick it', 'Watch out for'], [('Pressure-treated pine', 'Lowest cost, best against rot', 'Often sold wet. Let it dry a few weeks before you stain it'), ('Cedar', 'Light, no splinters, looks good bare', 'Costs more and dents easily'), ('Douglas fir', 'Strong and easy to find', 'Needs a sealer, renewed every year or two')])
 + H('Bolts, not just screws') + P('The leg joints carry the load each time someone sits down on one side. That’s why this plan uses 3/8" galvanized carriage bolts there. Screws alone loosen over a summer. Retighten the bolts after the first month as the wood dries.')
 + H('Mistakes to avoid') + UL('<b>Leaving out the stretcher.</b> It stops the table from racking end to end.', '<b>No gap between top boards.</b> Leave 1/4" so rain drains and crumbs fall through.', '<b>Feet on bare soil.</b> End grain soaks up water. Seal the leg bottoms with extra coats and stand them on pavers.', '<b>Letting kids stand on one bench.</b> Any table with attached benches can tip if all the weight is on one side.')),

'crosscut-sled': ('Table Saw Crosscut Sled Plans: Free, With Five-Cut Method', 'crosscut sled', H('How to square the fence with the five-cut method') + '<ol><li>Leave the front fence held by one screw at one end and a clamp at the other.</li><li>Take a scrap panel about 12" to 16" square. Cut a thin strip off one side.</li><li>Turn the panel so the side you just cut sits against the fence, and cut again. Do that for all four sides.</li><li>Make a fifth cut on the first side, about 1" wide, and keep that strip.</li><li>Measure the strip’s width at both ends with calipers. Call them A (the end nearest you) and B.</li></ol>' + P('The error is (A − B) ÷ 4 over the length of the strip. For example, if A is 1.012", B is 1.000" and the strip is 15" long, the fence is out 0.003" in 15". Move the clamped end by that rate over your fence length, then test again. Getting within a few thousandths across the fence is better than most furniture needs.')
 + H('What size work it takes') + P('With a 24" deep base and the two fences on it, there’s about 21" between the fences. That covers most table legs, drawer parts and shelves. For wide plywood, use the <a href="/plans/panel-sled/">panel sled</a> instead.')
 + H('Mistakes to avoid') + UL('<b>Runners that swell.</b> Hard maple moves with the seasons. Fit them on a humid day if you can, and wax them.', '<b>Screws through the kerf line.</b> Mark the blade path before you drive anything into the fences.', '<b>Raising the blade too high.</b> Set it just above the work. A deep kerf weakens the sled.', '<b>Hands behind the front fence.</b> The blade comes out there. That’s what the guard block is for, so never leave it off.')
 + P('Never use the rip fence as a stop with the sled. The offcut can jam and kick back. Clamp a stop block to the sled’s fence instead.')),

'miter-saw-station': ('Miter Saw Station Plans: Free Cut List, 6 ft Wide', 'miter saw station', H('Fitting it to your saw') + P('Two measurements decide everything: how wide your saw’s base is, and how high its table sits above the bench. Take both from your own saw before you cut any plywood.') + T(['Measure', 'What it sets'], [('Saw base width + 1"', 'The gap between the cabinets'), ('Base to saw table', 'How far the platform sits below the wings'), ('Handle swing, both ways', 'How far fences must stay clear of the saw'), ('Rails at the back (sliding saws)', 'How far the station stands off the wall')])
 + H('Will it work with a sliding saw?') + P('Yes, but check the depth. Many sliding saws need more than the 24" of these cabinets once the rails are pushed back. Pull the station forward off the wall, or move the saw forward on the platform.')
 + H('Fitting a small garage') + UL('Build one cabinet and put a folding support on the other side.', 'Make the wings 16" wide and use the wall studs to hold a longer shelf at the same height.', 'Put it on locking casters, and lower the cabinet sides by the caster height so the top stays at 36".')
 + H('Mistakes to avoid') + UL('<b>Wings a hair too high.</b> A board that rests on the wing and not on the saw table can pinch the blade. If you have to miss, set the wings slightly low.', '<b>Fences right up to the blade.</b> Leave room for bevel cuts and the guard.', '<b>No plan for dust.</b> Miter saws throw most of it behind them. A simple three-sided hood with a shop-vac port catches much of what the bag misses.')
 + P('Add a <a href="/plans/flip-stop/">flip stop</a> to the fence and you can cut twenty matching parts without measuring again.')),

'floating-shelves': ('Floating Shelf Plans: Free Cut List and Hidden Brackets', 'floating shelves', H('How much weight they hold') + P('The bracket and the studs decide that, not the wood. Look up the rating of the bracket you buy, make sure its screws go into studs, and stay well under the number for books or dishes. Drywall anchors aren’t a safe swap on a shelf this heavy: each walnut shelf weighs about 6 lb before you put anything on it.', 'Studs are usually 16" apart, so a 24" shelf can catch two of them if you position it right. Find the studs first, then decide where the shelf goes.')
 + H('Choosing the wood') + T(['Wood', 'Look', 'Cost'], [('Walnut', 'Dark, warm', 'Highest'), ('White oak', 'Light, clear grain', 'High'), ('Maple', 'Pale and even', 'Middle'), ('Poplar, painted', 'Smooth painted finish', 'Low'), ('Construction 2×10, dried', 'Rustic', 'Lowest')])
 + H('Drilling the rod holes straight') + P('This is the step that goes wrong. If a hole wanders, the shelf tips. Clamp the shelf on edge, use a doweling jig or a drill press, and drill in stages, clearing chips as you go. Test the fit on the bracket before you finish the wood.')
 + H('Common questions') + P('<b>Can I make them longer?</b> Yes. Add a rod for every stud, and check the <a href="/shelf-sag/">shelf sag calculator</a> for the span between brackets.', '<b>Can I make them deeper?</b> Up to about 10". Beyond that the load pulls hard on the top screws, so choose a bracket made for that depth.', '<b>Why finish the back and underside?</b> Bare faces take on moisture faster than sealed ones, and the shelf cups.')),

'farmhouse-bench': ('Farmhouse Bench Plans: Free Cut List, 48 in Oak Bench', 'farmhouse bench', H('Sizing it to your table') + P('A bench seat is normally 18" high, which suits a 30" table. For length, measure between the table legs and take off a few inches so the bench slides under. Allow about 20" to 24" a person: this 48" bench seats two adults, or three kids.') + T(['Bench length', 'Long aprons and center stretcher', 'Seats'], [('36"', '23"', '1 to 2'), ('48"', '35"', '2'), ('60"', '47"', '2 to 3'), ('72"', '59"', '3')]) + P('Only the top, long aprons and center stretcher change. The rest of the cut list stays the same.')
 + H('A cheaper version') + P('White oak is most of the cost here. Poplar works well if you plan to paint it. Construction 2×12 also works for the top if you let it dry indoors for a couple of weeks and flatten it. Use the same leg and apron sizes.')
 + H('Mistakes to avoid') + UL('<b>Screwing the top straight down.</b> Solid wood moves across its width through the year. Rigid screws make it split. Use the figure-8 fasteners.', '<b>Leaving out the lower stretchers.</b> People lean back and rock on a bench. The H stretcher keeps the joints tight.', '<b>Uneven legs.</b> If it rocks, set it on a flat surface, shim it level, scribe around each foot and trim to the lines.')
 + P('New to edge gluing? Read <a href="/blog/">our shop articles</a> before you glue up the top.')),

'router-sled': ('Router Sled Plans: Flatten Slabs and Cutting Boards, Free', 'router sled', H('Settings that work') + T(['Setting', 'Start here', 'Why'], [('Bit', '1 1/4" to 2" spoilboard surfacing bit', 'Wider bits leave fewer ridges'), ('Speed', 'Slow, and never above the bit maker’s limit', 'Large bits move fast at the edge'), ('Depth', '1/16" or less in hardwood', 'Deeper passes tear out and strain the router'), ('Overlap', 'Half the bit width', 'Hides small errors in how square the bit sits')])
 + H('Flattening end grain without blowing out the edge') + P('End-grain boards chip where the bit leaves the wood. Clamp or tape scrap strips tight against all four sides, or run a chamfer round the edge first. Take lighter passes than you would on face grain.')
 + H('Getting a slab that doesn’t rock') + P('Put shims under the high corners until it sits still, then fix it with double-sided tape or hot glue. Flatten the top, flip it, and the second side needs no shims. If the slab moves at all during a pass, stop and fix it before you go on.')
 + H('Mistakes to avoid') + UL('<b>A carriage that sags.</b> The router’s weight bends thin runners and leaves a shallow dish. If yours flexes, add a taller plywood strip on edge to each runner.', '<b>Rails out of line.</b> Lay a straightedge across both rails before every job.', '<b>No dust plan.</b> This makes a great deal of fine dust. Wear a respirator, not a paper mask, and run a vacuum.')
 + P('Wider slabs only need longer rails and runners. Keep about 6" more rail than slab at each end so the bit clears the wood.')),

'2x4-bench': ('2x4 Workbench Plans: Free Cut List, 5 ft Bench', '2×4 workbench', H('How high should a workbench be?') + T(['Main job', 'Bench height', 'Cut the legs to'], [('Hand planing', '32"', '30 1/2"'), ('General work, most people', '34"', '32 1/2"'), ('Taller than about 6 ft, or power tools', '36"', '34 1/2"'), ('Drilling and detail work', '38" to 40"', '36 1/2" to 38 1/2"')]) + P('Legs are 1 1/2" shorter than the bench because the double plywood top sits on them. A good test: stand with your arms at your sides. For planing, the top should meet your wrist crease or a little below. If the bench will also support long boards off your table saw, make it 1/8" lower than the saw.')
 + H('Other sizes') + P('For a 4 ft bench, cut the long rails, top and shelf to 48". For 8 ft, cut them to 96", add a third pair of legs in the middle and one more cross rail, and expect to use a third sheet of plywood.')
 + H('Mistakes to avoid') + UL('<b>Crooked 2×4s.</b> Sight down each board at the store and leave the twisted ones behind.', '<b>Screwing without glue.</b> Glue the leg joints and the bench won’t loosen when you plane on it.', '<b>Gluing down the top sheet for good.</b> Screw it only at the edges if you want to flip or replace it when it gets beat up.', '<b>No overhang.</b> Want clamps or a vise? Let the top hang over 2" to 3" at the front.')
 + H('What to add next') + P('A <a href="/plans/bench-hook/">bench hook</a>, a vise at the front left (front right if you’re left-handed), and an <a href="/plans/assembly-table/">assembly top with dog holes</a> that sits on this bench.')),

'platform-bed': ('Queen Platform Bed Plans: Free Cut List, No Box Spring', 'platform bed', H('Changing it to another mattress size') + T(['Mattress', 'Size', 'End rails', 'Side rails, beam, ledgers', 'Slats'], [('Twin', '38" × 75"', '41 1/2"', '75 1/2"', '38 1/4"'), ('Full', '54" × 75"', '57 1/2"', '75 1/2"', '54 1/4"'), ('<b>Queen (this plan)</b>', '60" × 80"', '63 1/2"', '80 1/2"', '60 1/4"'), ('King', '76" × 80"', '79 1/2"', '80 1/2"', '76 1/4"')]) + P('Measure your own mattress first, since they vary by an inch or so. For a king, use two center beams instead of one so no slat spans more than about 26".')
 + H('Slat spacing') + P('Fourteen slats leave gaps of about 2 3/8". Many foam mattress warranties ask for gaps under 3" or so and a center support. Check yours before you change the count.')
 + H('Keeping it quiet') + UL('Most squeaks are wood rubbing on wood. Screw every slat down at both ends and at the beam.', 'Put felt or cork tape on top of the ledgers and beam.', 'Use structural screws or lag screws at the corners, and retighten them after a month.')
 + H('Getting it through the door') + P('Assembled, it’s bigger than most doorways. Build it in the bedroom, or bolt the end rails on so they come off. Don’t glue the corners.')
 + H('Finishing touches') + P('Pine dents, so ease the edges with a 1/4" round-over. For a headboard, see the <a href="/plans/headboard/">headboard plan</a>, and use the space underneath for an <a href="/plans/underbed-drawer/">under-bed drawer</a>.')),
}

FIX = {'raised-bed': [('Holds about 16 cubic feet of soil', 'Holds about 14 cubic feet of soil')]}
KEEP = {'window-box', 'end-grain-board', 'edge-grain-board'}
SMALL = {'a', 'and', 'of', 'with', 'for', 'the', 'on', 'in', 'to', 'or', 'an', 'x'}

def cap(s):
    w = s.split(' ')
    return ' '.join(x if (x.lower() in SMALL and i) or not x[:1].isalpha() or x != x.lower() and x[1:] != x[1:].lower() else x[:1].upper() + x[1:] for i, x in enumerate(w))
def title(n):
    if ' with ' not in n and ' for ' not in n: n = re.sub(r"(?<=[a-z][a-rt-z])s(?=\s*(\(|$))", '', n)  # "Bookends" -> "Bookend plans"
    n = us(n)
    n = cap(re.sub(r'\s*\([^)]*\)', '', n).replace('×', 'x').strip())
    for t in (f'Free {n} Plans With Cut List | Grain & Kerf', f'Free {n} Plans With Cut List', f'{n} Plans: Free Cut List', f'{n} Plans, Free'):
        if len(t) <= 60: return t
    return f'{n} Plans, Free'

US = {'centre': 'center', 'centres': 'centers', 'centred': 'centered', 'centrepiece': 'centerpiece', 'colour': 'color', 'colours': 'colors', 'coloured': 'colored',
      'organiser': 'organizer', 'organisers': 'organizers', 'jewellery': 'jewelry', 'galvanised': 'galvanized', 'levelling': 'leveling', 'grey': 'gray', 'mould': 'mold', 'moulding': 'molding', 'optimised': 'optimized', 'labelled': 'labeled', 'metre': 'meter', 'aluminium': 'aluminum'}
def us(t):
    return re.sub(r'\b(' + '|'.join(US) + r')\b', lambda m: (lambda r: r.capitalize() if m[0][0].isupper() else r)(US[m[0].lower()]), t, flags=re.I)
def us_page(h):  # US spelling in visible text and descriptions only, never in links, ids or scripts
    parts = re.split(r'(?s)(<script\b(?! type="application/ld).*?</script>|<style\b.*?</style>|<[^>]*>)', h)
    out = []
    for x in parts:
        if x.startswith('<'):
            if x.startswith('<meta') and 'content=' in x and 'http' not in x: x = us(x)
            out.append(x)
        else: out.append(re.sub(r'https?://\S+|/[\w/.-]+|[^h/]+|.', lambda m: m[0] if m[0].startswith(('http', '/')) else us(m[0]), x) if '://' in x else us(x))
    return ''.join(out)

done = []; titles = {}
if __name__ == '__main__':
    for f in sorted(glob.glob('plans/*/index.html')):
        s = f.split('/')[1]; h = o = open(f, encoding='utf-8').read()
        n = html.unescape(re.search(r'<h1>(.*?)</h1>', h)[1])
        for a, b in FIX.get(s, []): h = h.replace(a, b)
        old = re.search(r'<title>([^<]*)</title>', h)[1]
        if s not in KEEP:
            t = html.escape(G[s][0] if s in G else title(n), quote=False)
            h = h.replace(f'<title>{old}</title>', f'<title>{t}</title>', 1)
            h = re.sub(r'(property="og:title" content=")[^"]*', lambda m: m[1] + html.escape(html.unescape(t)), h, count=1)
            titles[s] = html.unescape(t)
        if s in G:
            sec = f'<!-- guide:start --><section id="before"><h2>Before you build: {G[s][1]} tips</h2>{G[s][2]}</section><!-- guide:end -->\n'
            h = re.sub(r'(?s)<!-- guide:start -->.*?<!-- guide:end -->\n?', '', h)
            assert h.count('<div class="share"') == 1, s
            h = h.replace('<div class="share"', sec + '<div class="share"', 1)
        h = us_page(h)
        if h != o: open(f, 'w', encoding='utf-8').write(h); done.append(s)
    m = open('sitemap.xml').read()
    for s in done:
        m = re.sub(rf'(<loc>https://grainandkerf\.com/plans/{re.escape(s)}/</loc><lastmod>)[^<]*', rf'\g<1>{TODAY}', m)
    open('sitemap.xml', 'w').write(m)
    print(len(done), 'pages changed; longest title', max(map(len, titles.values())), '; duplicates', len(titles) - len(set(titles.values())))
    import sys
    if '-v' in sys.argv: print('\n'.join(titles.values()))
