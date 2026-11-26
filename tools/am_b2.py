# -*- coding: utf-8 -*-
"""Accident management town pages, batch 2: the town centres.

Sutton is car parks. Mitcham is the Common crossings and the tram. Morden is the gyratory.
Cheam is a village with angled parking. Worcester Park is far enough out that collection is
the point. Each page is built on its own thing.

Longer than batch 1 on purpose: the shared regulatory block is a fixed number of words, so the
more real local content a page carries, the smaller a share of it that block is.
"""
from am_b1 import _common_who, _common_car, AM, AM_NAME

PAGES = [

# -------------------------------------------------------------------------------- Sutton ----
{
 'slug': 'accident-management-sutton',
 'title': 'Sutton Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Sutton',
 'desc': 'Non-fault accident claims for Sutton SM1 drivers, including car park damage and hit and '
         'runs with no note. Ten minutes to our own Hackbridge bodyshop.',
 'lead': 'Sutton produces more car park damage than any other town we cover, and car park damage '
         'is the hardest sort to claim for. Here is how to make it stick.',
 'label': 'Accident management &middot; Sutton SM1',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'Multi-storeys, and the note nobody left',
   'html':
   '<p>Sutton has a large pedestrianised centre ringed by multi-storey parking, which means most '
   'of a day&rsquo;s driving in Sutton happens at walking pace in a confined space. That is not '
   'where serious accidents happen. It is exactly where expensive panel damage happens.</p>'
   '<p>The pattern is relentless: a scrape down a door from a car reversing out of the opposite '
   'bay, a dented rear quarter from someone turning too tight in a ramp, a cracked bumper corner '
   'from a pillar. And frequently, no note.</p>'
   '<p>The one-way system around the centre and Angel Hill generate the moving-traffic claims '
   '&mdash; lane changes made late because the exit was not where the driver expected.</p>'},
  {'h2': 'Car parks are private land, and that changes things',
   'html':
   '<p>It does not stop you claiming. It changes what proves the claim.</p>'
   '<ul><li><b>The time matters more than anything.</b> Note when you parked and when you came '
   'back. CCTV is pulled by timestamp, and most systems overwrite within days, so a request made '
   'next week is frequently a request for footage that no longer exists.</li>'
   '<li><b>Ask the car park operator the same day.</b> Not the shop &mdash; the operator. Get a '
   'name and a reference.</li>'
   '<li><b>Photograph the bay, not just the damage.</b> The bay number, the level, the pillar '
   'markings. That is how footage gets found.</li>'
   '<li><b>Your ticket is evidence.</b> It carries entry and exit times. Keep it.</li></ul>'
   '<p>If nobody left a note and nothing is traceable, it becomes a decision about your excess '
   'rather than a claim. We will give you the repair figure in writing so you can make that '
   'decision with a number rather than a guess, and looking costs nothing.</p>'},
  {'h2': 'Is it worth claiming at all?',
   'html':
   '<p>For a lot of Sutton car park damage, honestly, no. A scraped door on a car with a '
   '&pound;500 excess is a repair you pay for, not a claim you make &mdash; and a claim you make '
   'for less than your excess costs you the no-claims and gets you nothing.</p>'
   '<p>Where it is worth claiming: the other driver is known and admits it, the damage runs across '
   'several panels, or something structural has moved. Our pages on '
   '<a href="/should-i-claim-or-pay-myself">claiming versus paying yourself</a> and '
   '<a href="/is-it-worth-claiming-on-insurance">is it worth claiming</a> go through it '
   'properly.</p>'},
  {'h2': 'Getting it to us',
   'html':
   '<p>Carshalton Road east out of Sutton, then Hackbridge Road into London Road. About three '
   'miles, ten minutes outside peak. We are at Soho Mills on the left.</p>'
   '<p>If it will not drive, tell us where it is &mdash; including which level of which car park '
   '&mdash; and we will recover it. Low multi-storeys need the right vehicle, so the detail '
   'helps.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('Someone hit my car in a Sutton multi-storey and left no note. Can I do anything?',
   'Possibly. Note the exact times you parked and returned, photograph the bay and level, and ask '
   'the car park operator for CCTV the same day — most systems overwrite within days. Keep your '
   'ticket, because it carries your entry and exit times.'),
  ('Is a car park claim harder because it is private land?',
   'It changes how liability is argued rather than whether you can claim. Evidence matters more, '
   'and the useful evidence is timestamps and camera footage.'),
  ('Should I claim for a scraped door?',
   'Often not. If the repair is near your excess you are better paying it, because a claim costs '
   'you the no-claims as well. Get the repair figure first, then decide.'),
  ('Can you recover from a multi-storey?',
   'Yes, but tell us which car park and which level when you ring, because height restrictions '
   'decide which vehicle we send.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-sutton">accident repairs in Sutton</a> &middot; '
            '<a href="/car-park-damage-no-note-left">car park damage, no note left</a> &middot; '
            '<a href="/sutton">everything we do for Sutton drivers</a></p>',
},

# ------------------------------------------------------------------------------- Mitcham ----
{
 'slug': 'accident-management-mitcham',
 'title': 'Mitcham Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Mitcham',
 'desc': 'Non-fault accident claims for Mitcham CR4 drivers. The Common crossings, the tram, and '
         'a bodyshop eight minutes down the Carshalton Road.',
 'lead': 'Mitcham is the road we drive to get almost everywhere, so we know the Common crossings '
         'better than we would like to.',
 'label': 'Accident management &middot; Mitcham CR4',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'The Common crossings',
   'html':
   '<p>The roads across Mitcham Common are the fastest open stretches in our patch, and the '
   'junctions off them are frequently unsignalled. That combination &mdash; a driver carrying '
   'speed, and another driver judging a gap across it &mdash; produces the heaviest impacts we '
   'see from Mitcham.</p>'
   '<p>Unlike the car park damage from Sutton or the parked-car damage from Wallington, this is '
   'where structural work comes from: front ends, suspension pushed out of line, and cars that '
   'cannot be driven away.</p>'
   '<p>The other Mitcham sources are Fair Green and the London Road shops, which are the opposite '
   '&mdash; dense, slow, and full of pulling-out-of-a-side-road claims.</p>'},
  {'h2': 'Trams run through Mitcham too',
   'html':
   '<p>Croydon gets the attention for trams, but Tramlink runs through Mitcham as well, and the '
   'same issue applies: rails sit flush in the road, the tram has priority, and it cannot swerve. '
   'Drivers who are not local misjudge the crossings.</p>'
   '<p>If a tram is involved, photograph the position of your car relative to the rails before '
   'anything moves. That single detail is what the whole thing turns on, and once the car is '
   'towed clear it is unrecoverable.</p>'},
  {'h2': 'If the car will not drive',
   'html':
   '<p>Mitcham is the most likely of our areas to produce a car that cannot be driven, so this '
   'matters here more than most.</p>'
   '<p>Tell us where it is and we recover it ourselves, straight to our workshop &mdash; two and '
   'a half miles, eight minutes down the Carshalton Road. It does not go to a holding compound '
   'first, which on a non-drivable car is the difference of a day or two at the start of the job '
   'when you are already without a car.</p>'
   '<p>If a wheel is pointing the wrong way, anything is leaking, or an airbag has gone off, do '
   'not attempt to drive it however short the distance looks.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
  {'h2': 'Getting here from Mitcham',
   'html':
   '<p>Carshalton Road south across the Common and straight into Hackbridge. Two and a half miles, '
   'about eight minutes. We are on London Road at Soho Mills.</p>'
   '<p>Monday to Friday 8am to 8pm, Saturday 8am to 5pm.</p>'},
 ],
 'faq': [
  ('My car is not drivable after a crash on the Common. What now?',
   'Ring us with the location. We recover it ourselves and it comes straight to our workshop, not '
   'to a compound. Do not try to move it if a wheel is out of line or anything is leaking.'),
  ('A tram was involved. Who is at fault?',
   'That is for the insurers and the tram operator to determine on the facts, not for us. '
   'Photograph where your car sat relative to the rails before it is moved — that is the detail '
   'everything turns on.'),
  ('How fast can you get to me in Mitcham?',
   'Usually quickly. We are eight minutes away and the Carshalton Road is the route we use daily.'),
  ('Is the damage from a Common junction usually serious?',
   'More often than elsewhere in our patch, yes. Speeds are higher, so it is more likely to be '
   'structural rather than cosmetic, which is why it gets stripped and measured rather than '
   'quoted off a photograph.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-mitcham">accident repairs in Mitcham</a> &middot; '
            '<a href="/vehicle-recovery-mitcham">vehicle recovery in Mitcham</a> &middot; '
            '<a href="/mitcham">everything we do for Mitcham drivers</a></p>',
},

# -------------------------------------------------------------------------------- Morden ----
{
 'slug': 'accident-management-morden',
 'title': 'Morden Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Morden',
 'desc': 'Non-fault accident claims for Morden SM4 drivers. The station gyratory, bus damage, and '
         'our own bodyshop twelve minutes away in Hackbridge.',
 'lead': 'The gyratory outside the station is the busiest piece of road we deal with, and it '
         'generates a very particular kind of claim.',
 'label': 'Accident management &middot; Morden SM4',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'The gyratory',
   'html':
   '<p>Morden station is the end of the Northern line, which means the gyratory around it is a '
   'bus interchange as well as a road. Buses pulling in and out of stands, cars looking for the '
   'exit they want, taxis stopping where they should not, and people crossing between all of '
   'it.</p>'
   '<p>Two kinds of claim come out of it:</p>'
   '<ul><li><b>Bus-related damage.</b> A bus pulling out from a stand across a lane, or a mirror '
   'strike as one passes. Buses carry multiple cameras and the operators keep footage, which makes '
   'these claims much more winnable than people expect &mdash; but only if you report it quickly, '
   'because footage retention is measured in days.</li>'
   '<li><b>Lane-change damage</b> from drivers realising late which arm they need.</li></ul>'
   '<p>Morden Road heading south and the roads towards Morden Hall Park are quieter and produce '
   'the ordinary parked-car and pulling-out claims.</p>'},
  {'h2': 'If a bus was involved',
   'html':
   '<p>Worth its own section because people assume it is hopeless and it is not.</p>'
   '<ol><li><b>Get the fleet number</b>, which is on the front and the side, as well as the route '
   'number and the registration. The fleet number is how the operator finds the vehicle.</li>'
   '<li><b>Note the time to the minute and the stop.</b> Operators locate footage by vehicle, '
   'route and time.</li>'
   '<li><b>Report it the same day.</b> Camera footage is retained for a limited period and then '
   'it is gone. This is the single thing that decides whether these claims succeed.</li>'
   '<li>The driver will report it too. Your account being on record early matters.</li></ol>'
   '<p>Our regulated claims partner handles the claim itself; this is simply what to collect.</p>'},
  {'h2': 'Getting it to us',
   'html':
   '<p>Morden Road south, then Carshalton Road through Rose Hill and into Hackbridge. Around three '
   'and a half miles, twelve minutes.</p>'
   '<p>If it is not drivable, we will come and get it. Tell us if it is on the gyratory itself, '
   'because that changes how we approach it.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('A bus hit my car at Morden. Is it worth pursuing?',
   'Usually yes. Buses carry multiple cameras and operators retain footage, so these claims are '
   'more winnable than people expect — but retention is measured in days, so report it the same '
   'day and get the fleet number, route and time.'),
  ('Where is the fleet number on a bus?',
   'On the front and usually on the side, separate from the registration. It is what the operator '
   'uses to identify the vehicle and find the footage.'),
  ('The gyratory is always blocked. Where should I stop?',
   'Clear the gyratory first if the car will move, then exchange details in a side road. Take one '
   'photograph of the cars in position before you move if it is safe to do so.'),
  ('How long does the drive to you take?',
   'About twelve minutes, three and a half miles down Morden Road and Carshalton Road.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-morden">accident repairs in Morden</a> &middot; '
            '<a href="/morden">everything we do for Morden drivers</a> &middot; '
            '<a href="/non-fault-accident-what-to-do">what to do after a non-fault accident</a></p>',
},

# --------------------------------------------------------------------------------- Cheam ----
{
 'slug': 'accident-management-cheam',
 'title': 'Cheam Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Cheam',
 'desc': 'Non-fault accident claims for Cheam SM3 drivers. Village parking damage, the crossroads, '
         'and a bodyshop twelve minutes away in Hackbridge.',
 'lead': 'Cheam damage is almost entirely low speed and almost entirely in the village. That makes '
         'it cheap to repair and surprisingly awkward to claim for.',
 'label': 'Accident management &middot; Cheam SM3',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'The village, and the angled parking',
   'html':
   '<p>Cheam village is a short parade with parking close to the carriageway and a crossroads in '
   'the middle of it. Nothing on it happens at speed. What happens instead is a steady stream of '
   'manoeuvring damage: cars reversing out of spaces into traffic, drivers pulling in and clipping '
   'the car in front, doors into passing vehicles.</p>'
   '<p>Cheam Road either side of the village is where the moving-traffic claims come from, '
   'particularly at the junctions, where a driver waiting to turn right is sitting in traffic that '
   'is moving faster than the village suggests.</p>'},
  {'h2': 'Why low-speed claims are awkward',
   'html':
   '<p>The damage is small, which sounds like good news. The problem is that small damage produces '
   'two confident drivers, no independent witness, and a repair bill that sits close to a typical '
   'excess &mdash; so the claim is barely worth making and the argument is barely worth having.</p>'
   '<p>Three things make a Cheam claim stick:</p>'
   '<ul><li><b>A photograph before anything moves.</b> In a manoeuvring claim, the position of the '
   'two cars <i>is</i> the evidence.</li>'
   '<li><b>The shops.</b> The village parade has cameras, and several of them point at the '
   'parking. Ask the same day.</li>'
   '<li><b>A written repair figure.</b> If the damage is a few hundred pounds and your excess is '
   'similar, you are deciding whether to claim at all. Get the number first.</li></ul>'
   '<p>We will give you that figure for nothing. More in '
   '<a href="/should-i-claim-or-pay-myself">should I claim or pay myself</a>.</p>'},
  {'h2': 'Low speed does not always mean cheap',
   'html':
   '<p>One thing worth knowing before you decide it is trivial. Modern bumpers carry parking '
   'sensors, and increasingly cameras and radar. A slow knock that cracks a bumper corner can take '
   'a sensor with it, and a bumper that has moved can need the sensors recalibrated.</p>'
   '<p>That is the difference between a bumper repair and a bumper repair plus electronics, and it '
   'is why we tell you what your particular car needs before we start rather than at the end. '
   'There is more on it in '
   '<a href="/parking-sensors-and-cameras-after-a-bumper-repair">sensors and cameras after a '
   'bumper repair</a>.</p>'},
  {'h2': 'Getting it to us',
   'html':
   '<p>Cheam Road east through Sutton, then Carshalton Road and into Hackbridge. Three and a half '
   'miles, about twelve minutes.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('Someone reversed into me in the village. How do I prove it?',
   'A photograph of both cars before either moves, because in a manoeuvring claim the positions '
   'are the evidence. Then ask the nearby shops for camera footage the same day.'),
  ('The damage looks minor. Is it worth claiming?',
   'Often not, if the repair is near your excess. Get a written repair figure first and decide '
   'with a number. We will give you one for nothing.'),
  ('Why would a small bumper knock cost more than I expect?',
   'Because of what is behind it. Parking sensors, and on newer cars cameras or radar, can be '
   'damaged or need recalibrating. We check what your car has and tell you up front.'),
  ('Do you collect from Cheam?',
   'Yes. It is about twelve minutes, and if the car is drivable you are welcome to bring it in.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-cheam">accident repairs in Cheam</a> &middot; '
            '<a href="/bumper-repair">bumper repair</a> &middot; '
            '<a href="/cheam">everything we do for Cheam drivers</a></p>',
},

# ------------------------------------------------------------------------ Worcester Park ----
{
 'slug': 'accident-management-worcester-park',
 'title': 'Worcester Park Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Worcester Park',
 'desc': 'Non-fault accident claims for Worcester Park KT4 drivers. We collect, handle the claim '
         'through our regulated partner, and repair in our own Hackbridge bodyshop.',
 'lead': 'Worcester Park is the far edge of what we cover, which changes the practical answer: '
         'most KT4 jobs start with us coming to you rather than you driving to us.',
 'label': 'Accident management &middot; Worcester Park KT4',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'Central Road, and the school run',
   'html':
   '<p>Worcester Park&rsquo;s damage is concentrated on Central Road and the roads feeding the '
   'station. Parking on both sides, a single running lane for much of it, and at school times a '
   'volume of traffic the road was never laid out for.</p>'
   '<p>What that produces: mirror strikes, scraped wings from squeezing past, and reversing damage '
   'from drivers turning round in the road because there is nowhere to go. Low speed, repeatedly, '
   'and almost always on one side of the car.</p>'
   '<p>Stonecot Hill and the approach towards Sutton are where the faster claims come from, and '
   'they look quite different &mdash; front and rear impacts rather than scrapes down the '
   'side.</p>'},
  {'h2': 'Being further out: collection is the point',
   'html':
   '<p>Six miles and about twenty minutes separate us, which is far enough that driving a damaged '
   'car here is not always sensible and arranging a day around it is a nuisance.</p>'
   '<p>So for Worcester Park we lead with collection. We come to you, take the car, and bring it '
   'back when it is done. On a non-fault claim handled through our partner, that movement is '
   'ordinarily part of the arrangement rather than something extra you are finding.</p>'
   '<p>If you would rather drive it in, that is fine too &mdash; Central Road to Stonecot Hill, '
   'then London Road south through Sutton and on into Hackbridge.</p>'},
  {'h2': 'Judging whether it is safe to drive',
   'html':
   '<p>Twenty minutes is long enough for a marginal car to become a worse one, so the threshold '
   'here is lower than it would be from Carshalton. Do not drive it if:</p>'
   '<ul><li>anything is leaking, however slowly;</li>'
   '<li>a light is out and you would be driving at dusk or after;</li>'
   '<li>a bumper, arch liner or trim is touching a tyre;</li>'
   '<li>the steering does not feel centred, or the car pulls;</li>'
   '<li>a door, bonnet or boot will not latch properly.</li></ul>'
   '<p>Any of those and ring us instead. Recovering a car costs far less than the damage done '
   'driving one that should not have been driven.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
  {'h2': 'Where we are',
   'html':
   '<p><b>Unit 1 Soho Mills, London Road, Hackbridge SM6 7HN.</b> About six miles from Worcester '
   'Park, twenty minutes outside peak.</p>'
   '<p>Open Monday to Friday 8am to 8pm and Saturday 8am to 5pm, which for a KT4 customer usually '
   'means a collection can be fitted round a working day.</p>'},
 ],
 'faq': [
  ('Will you come out to Worcester Park?',
   'Yes, and for KT4 that is usually the sensible route. We collect, repair in Hackbridge, and '
   'bring it back.'),
  ('Is it too far for you to recover a non-drivable car?',
   'No. Six miles is well within what we cover, and we recover from Worcester Park regularly.'),
  ('Should I risk driving it in?',
   'Only if nothing is leaking, nothing is touching a tyre, all the lights work and the steering '
   'feels right. Twenty minutes is long enough to turn a marginal car into a worse one.'),
  ('Does collection cost extra?',
   'On a non-fault claim handled through our partner the movement is ordinarily part of the '
   'arrangement. If you are paying privately, ask when you ring and we will tell you straight.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-worcester-park">accident repairs in Worcester Park</a> &middot; '
            '<a href="/vehicle-recovery-worcester-park">vehicle recovery in Worcester Park</a> &middot; '
            '<a href="/worcester-park">everything we do for Worcester Park drivers</a></p>',
},
]
