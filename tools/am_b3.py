# -*- coding: utf-8 -*-
"""Accident management town pages, batch 3: the A23 corridor and the far side.

Streatham is bus lanes and loading. Tooting is a hospital. Norbury is the A23 running straight
through it. Thornton Heath is the Lombard roundabout. Purley is a five-arm junction that
produces split liability. Coulsdon is the only place we cover where the speeds make damage
structural. Wimbledon is trams and, for two weeks a year, a traffic event.
"""
from am_b1 import _common_who, _common_car, AM, AM_NAME

PAGES = [

# ----------------------------------------------------------------------------- Streatham ----
{
 'slug': 'accident-management-streatham',
 'title': 'Streatham Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Streatham',
 'desc': 'Non-fault accident claims for Streatham SW16 drivers. Bus lane and loading damage on the '
         'High Road, collection to our Hackbridge bodyshop, and a regulated claims partner.',
 'lead': 'Streatham High Road is one of the longest shopping streets in the country and it is '
         'doing four jobs at once. Most SW16 damage happens on it.',
 'label': 'Accident management &middot; Streatham SW16',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'The High Road is doing too much',
   'html':
   '<p>At any point along it you have a bus lane, loading bays, side roads, pedestrian crossings, '
   'parked cars and through traffic sharing the same width. The result is a very particular damage '
   'profile, and we can usually guess a Streatham job before the car arrives.</p>'
   '<ul><li><b>Pulling out of a loading bay</b> into a lane that is moving. Front corner on one '
   'car, rear quarter on the other.</li>'
   '<li><b>Bus lane disputes.</b> Someone moves out of the bus lane without looking, or into it to '
   'get past a right-turner.</li>'
   '<li><b>Side road emergences.</b> Drivers nosing out past parked cars because they cannot see '
   'until they are already in the lane.</li></ul>'
   '<p>Leigham Court Road and Streatham Hill produce the faster claims, where the road opens up '
   'and the impacts get heavier.</p>'},
  {'h2': 'Bus lane cameras cut both ways',
   'html':
   '<p>Streatham is heavily camera-covered, and on a High Road claim that is usually the thing '
   'that settles it. Footage exists for most of the corridor.</p>'
   '<p>Worth being realistic though: the footage shows what happened, not what you would like to '
   'have happened. If you were in the bus lane when you should not have been, that will be visible '
   'too. It is still almost always better to have the footage looked at than not, because the '
   'alternative is two accounts and no evidence.</p>'
   '<p>Note the time to the minute and the nearest shop or crossing. That is how footage is '
   'located.</p>'},
  {'h2': 'Twenty minutes away, so we collect',
   'html':
   '<p>Streatham is five and a half miles from us and about twenty minutes down Mitcham Lane and '
   'across the Common. Far enough that most SW16 work starts with us collecting the car rather '
   'than you driving it in.</p>'
   '<p>If it is drivable and you would rather bring it, Mitcham Lane south, through Mitcham, then '
   'Carshalton Road into Hackbridge.</p>'
   '<p>If it is not, tell us where it is. On the High Road itself, tell us which end &mdash; it is '
   'a long road and the traffic decides our approach.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('There are cameras everywhere on the High Road. Will that help me?',
   'Usually, because footage beats two conflicting accounts. Be aware it shows everything, '
   'including your own positioning. Note the time to the minute and the nearest shop or crossing '
   'so it can be found.'),
  ('Someone pulled out of a loading bay into me. Is that clear-cut?',
   'Generally the emerging driver carries most of it, but the detail matters — how far out they '
   'were, and whether you had room to react. Photograph both cars before anything moves.'),
  ('Will you come to Streatham?',
   'Yes. It is about twenty minutes and most Streatham jobs start with a collection.'),
  ('Where does the repair happen?',
   'In our own bodyshop in Hackbridge, by the people who strip it. Not sub-contracted to a site '
   'you never see.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-streatham">accident repairs in Streatham</a> &middot; '
            '<a href="/streatham">everything we do for Streatham drivers</a> &middot; '
            '<a href="/split-liability-explained">split liability explained</a></p>',
},

# ------------------------------------------------------------------------------- Tooting ----
{
 'slug': 'accident-management-tooting',
 'title': 'Tooting Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Tooting',
 'desc': 'Non-fault accident claims for Tooting SW17 drivers. Hospital traffic on Blackshaw Road, '
         'the Broadway, and collection to our own Hackbridge bodyshop.',
 'lead': 'Tooting has a major hospital in the middle of it, and that shapes the traffic and the '
         'claims more than anything else about the place.',
 'label': 'Accident management &middot; Tooting SW17',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'Blackshaw Road and the hospital',
   'html':
   '<p>St George&rsquo;s sits on Blackshaw Road, and the roads around it carry ambulances, visitor '
   'parking, staff shift changes and a constant flow of people crossing between parked cars.</p>'
   '<p>What comes out of it:</p>'
   '<ul><li><b>Pulling-out damage</b> from the parking streets either side, where sightlines are '
   'blocked by parked cars.</li>'
   '<li><b>Damage from moving over for an emergency vehicle.</b> This one is worth knowing about. '
   'Making space for an ambulance is the right thing to do, but if you mount a kerb, cross a red '
   'light or clip a parked car doing it, those consequences are still yours. Move over where it '
   'is safe to, and do not take an instruction you have not been given.</li>'
   '<li><b>Low-speed Broadway damage</b> &mdash; buses, cycles, deliveries and 20mph traffic in a '
   'dense street.</li></ul>'},
  {'h2': 'Dense, slow, and still expensive',
   'html':
   '<p>Almost nothing in central Tooting happens above 20mph, which people assume means cheap '
   'damage. It frequently does not.</p>'
   '<p>A slow scrape that runs from a front wing through a door and into a rear door is three '
   'panels, and paint has to be blended into the panels either side of a repair for the colour to '
   'match, so the painted area is wider than the damaged area. That is the single most common '
   'surprise on a Tooting estimate, and it is why the figure looks high for damage you could cover '
   'with a hand.</p>'
   '<p>There is more on why in <a href="/paint-blending-explained">paint blending explained</a>.</p>'},
  {'h2': 'Getting the car to us',
   'html':
   '<p>Five miles, about eighteen minutes: Mitcham Road south through Mitcham, then Carshalton '
   'Road into Hackbridge.</p>'
   '<p>Most Tooting cars are drivable, because of the speeds. If yours is not, or if you are '
   'simply not going to get a run down to Hackbridge round work, we will collect it.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('I damaged my car making way for an ambulance. Where do I stand?',
   'Moving over is right, but if you mounted a kerb or crossed a light doing it, the consequences '
   'are generally still yours. Move over only where it is safe. If another vehicle hit you while '
   'you were doing it, that is an ordinary claim and the usual evidence applies.'),
  ('Why is a small scrape costing so much?',
   'Because of blending. Paint is carried into the panels either side of the repair so the colour '
   'matches, so the painted area is always wider than the damaged area. A scrape across three '
   'panels is a three-panel job.'),
  ('Do you collect from Tooting?',
   'Yes, and plenty of SW17 customers take that option rather than finding time to drive down.'),
  ('Is 20mph damage ever structural?',
   'Rarely, but a hard shunt can still move a door shut or a boot aperture. That is why we strip '
   'it before promising a figure rather than quoting off a photograph.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-tooting">accident repairs in Tooting</a> &middot; '
            '<a href="/tooting">everything we do for Tooting drivers</a> &middot; '
            '<a href="/paint-blending-explained">paint blending explained</a></p>',
},

# ------------------------------------------------------------------------------- Norbury ----
{
 'slug': 'accident-management-norbury',
 'title': 'Norbury Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Norbury',
 'desc': 'Non-fault accident claims for Norbury SW16 drivers. A23 rear-end shunts, the shopping '
         'stretch, and a regulated claims partner with repairs done in Hackbridge.',
 'lead': 'The A23 runs straight through the middle of Norbury, which is why so much of what we '
         'repair from SW16 is the back of the car.',
 'label': 'Accident management &middot; Norbury SW16',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'Rear-end shunts on the A23',
   'html':
   '<p>London Road through Norbury is a main arterial carrying stop-start traffic past a shopping '
   'parade with side roads, crossings and buses. Traffic accelerates and stops repeatedly, and '
   'that pattern produces one dominant claim: the rear-end shunt.</p>'
   '<p>The good news is that liability on a rear-end shunt in stopped traffic is about as clear as '
   'it gets. The driver behind is generally expected to have left room. These are among the '
   'simplest claims to settle, and most Norbury customers are surprised how straightforward it '
   'turns out to be.</p>'
   '<p>Two cautions. A shunt in a queue sometimes involves three or more cars, and who hit whom '
   'first matters enormously &mdash; get every registration, not just the car behind you. And '
   'rear-end damage frequently looks trivial and is not, because bumper bars and boot floors absorb '
   'impact behind a bumper skin that barely marks.</p>'},
  {'h2': 'Whiplash and the injury side',
   'html':
   '<p>Rear-end shunts are the claims most likely to involve an injury element, and that part is '
   'nothing to do with us. We repair cars.</p>'
   '<p>If you have been hurt, see a doctor, and let our regulated claims partner deal with the '
   'claim. Injury claims in England and Wales have their own rules and their own tariffs, and a '
   'bodyshop has no business advising you about them. We will not pretend otherwise, and you '
   'should be wary of anyone in this trade who does.</p>'},
  {'h2': 'Getting it to us',
   'html':
   '<p>London Road south to Thornton Heath Pond, then Mitcham Road across the Common to Carshalton '
   'Road. Five and a half miles, about eighteen minutes.</p>'
   '<p>If the boot will not shut or a rear light is out, it is not a car to drive at dusk. Tell us '
   'and we will collect it.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('I was shunted from behind on the A23. Is liability clear?',
   'Usually. The driver behind is generally expected to have left enough room. If more than two '
   'cars were involved, get every registration, because the order of impacts decides it.'),
  ('The bumper barely marked. Do I still need it looked at?',
   'Yes. Bumper skins are designed to spring back while the bar and the boot floor behind them '
   'take the impact. What you can see is frequently not what happened.'),
  ('What about whiplash?',
   'See a doctor, and leave the claim to our regulated claims partner. We repair cars and we do '
   'not advise on injury claims.'),
  ('Can you collect from Norbury?',
   'Yes, about eighteen minutes. If a rear light is out or the boot will not latch, let us collect '
   'rather than driving it.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-norbury">accident repairs in Norbury</a> &middot; '
            '<a href="/norbury">everything we do for Norbury drivers</a> &middot; '
            '<a href="/rear-bumper-repair-cost">rear bumper repair cost</a></p>',
},

# ------------------------------------------------------------------------ Thornton Heath ----
{
 'slug': 'accident-management-thornton-heath',
 'title': 'Thornton Heath Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Thornton Heath',
 'desc': 'Non-fault accident claims for Thornton Heath CR7 drivers. The Lombard roundabout, what '
         'to do if you are hit on it, and repairs in our own Hackbridge bodyshop.',
 'lead': 'If you are hit on the Lombard roundabout, the first decision is where to stop &mdash; '
         'and the answer is not on the roundabout.',
 'label': 'Accident management &middot; Thornton Heath CR7',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'The Lombard roundabout',
   'html':
   '<p>It carries traffic between the A23 and the roads west, it has buses pulling out of the '
   'nearside, and lane discipline on it is optimistic at best. More Thornton Heath claims come off '
   'that roundabout than off everything else in CR7 combined.</p>'
   '<p>The classic is a side-swipe between two cars on adjacent lanes, both certain they held their '
   'line. Front corners, nearside doors, mirrors. The second most common is a bus or a van pulling '
   'out from the nearside into a car coming round.</p>'
   '<p>Thornton Heath Pond and the Brigstock Road shops are the other local sources, and they are '
   'the ordinary dense-high-street claims.</p>'},
  {'h2': 'Get off the roundabout first',
   'html':
   '<p>This is the practical bit and it matters more here than anywhere else we cover.</p>'
   '<p>If the cars are drivable, <b>take one photograph from where you are</b> showing both '
   'vehicles and the lane markings, then move off the roundabout to a side road and do everything '
   'else there. Standing on the Lombard roundabout exchanging insurance details is genuinely '
   'dangerous and the traffic will not wait for you.</p>'
   '<p>That one photograph is what you are taking the few seconds for. On a roundabout claim, lane '
   'position decides liability, and once both cars have moved it becomes one account against '
   'another.</p>'
   '<p>If a car cannot be moved, hazards on, get out on the side away from traffic, and stand '
   'somewhere protected. Nothing in your car is worth standing in a live lane for.</p>'},
  {'h2': 'Expect a split-liability conversation',
   'html':
   '<p>Roundabout side-swipes produce more 50/50 outcomes than any other kind of claim, because '
   'frequently both drivers were partly out of position and neither can prove otherwise.</p>'
   '<p>That is not a disaster. It means both insurers accept a share, and '
   '<a href="/split-liability-explained">split liability explained</a> sets out what it does to '
   'your excess and your no-claims. It is also exactly why the photograph is worth taking: it is '
   'the one thing that turns a 50/50 into a decision.</p>'},
  {'h2': 'Getting it to us',
   'html':
   '<p>Thornton Road to the Lombard roundabout, then Mitcham Road and Croydon Road across Mitcham '
   'Common to Carshalton Road. Five miles, about fifteen minutes &mdash; longer at peak, because '
   'both the roundabout and the Pond queue.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('I have been hit on the Lombard roundabout. What do I do first?',
   'If the car moves, one photograph showing both cars and the lane markings, then get off the '
   'roundabout and exchange details in a side road. Do not stand on it.'),
  ('Both of us say we were in our lane. What happens?',
   'Without evidence it frequently ends 50/50. The lane markings in a photograph taken before '
   'anything moved are what turns it into a decision.'),
  ('Does a 50/50 outcome hurt me?',
   'It affects how your excess and your no-claims are treated. Our split liability page explains '
   'what it means in practice.'),
  ('How long is the drive to you?',
   'About fifteen minutes outside peak, five miles across Mitcham Common. Allow longer in the '
   'morning and late afternoon.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-thornton-heath">accident repairs in Thornton Heath</a> &middot; '
            '<a href="/thornton-heath">everything we do for Thornton Heath drivers</a> &middot; '
            '<a href="/split-liability-explained">split liability explained</a></p>',
},

# -------------------------------------------------------------------------------- Purley ----
{
 'slug': 'accident-management-purley',
 'title': 'Purley Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Purley',
 'desc': 'Non-fault accident claims for Purley CR8 drivers. Purley Cross, split liability, and '
         'repairs done in our own bodyshop fifteen minutes away.',
 'lead': 'Purley Cross produces more arguments about who had priority than any junction we deal '
         'with, and the reason is simple: too many arms, too close together.',
 'label': 'Accident management &middot; Purley CR8',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'Purley Cross',
   'html':
   '<p>Several major roads converge in a very small space, signals and lanes change what they mean '
   'depending on which approach you are on, and drivers who do not use it daily commit to the '
   'wrong lane and then correct.</p>'
   '<p>Correcting is what causes the damage. A car moving sideways across a lane because the '
   'driver has realised too late is the single most common Purley claim, and it almost always '
   'ends as a dispute rather than an admission, because the driver who moved rarely accepts that '
   'they did.</p>'
   '<p>Brighton Road either side and Foxley Lane are the other sources &mdash; faster roads, so '
   'heavier damage when it happens, but far less frequent.</p>'},
  {'h2': 'Why signals matter so much here',
   'html':
   '<p>On a signalled junction, the phase decides it. So if you can establish what your signal was '
   'showing, you have usually established liability.</p>'
   '<ul><li><b>A dashcam is worth more at Purley Cross than almost anywhere.</b> If you have one, '
   'save the file before it loops. Most overwrite within days and plenty of people lose the '
   'evidence by driving the car for a fortnight.</li>'
   '<li><b>Note which approach each car came from.</b> Not just the road name &mdash; which lane '
   'of it.</li>'
   '<li><b>Witnesses matter disproportionately here</b>, because an independent account of the '
   'signal phase can settle a claim that would otherwise go 50/50.</li></ul>'
   '<p>If you do have footage, our regulated claims partner will tell you what to do with it. Do '
   'not post it anywhere first.</p>'},
  {'h2': 'Getting it to us',
   'html':
   '<p>Purley to Hackbridge runs north-west through Wallington: Woodcote Road, then London Road. '
   'About five miles and fifteen minutes.</p>'
   '<p>Damage from a lane-change side-swipe is usually drivable. Damage from a Brighton Road '
   'impact frequently is not &mdash; ring us rather than risking it.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('I have dashcam footage of a crash at Purley Cross. What should I do with it?',
   'Save the file off the camera straight away, before it loops — most overwrite within days. Then '
   'let our regulated claims partner tell you how to submit it. Do not post it online.'),
  ('They changed lanes into me but deny it. How is that decided?',
   'Damage patterns, resting positions and any footage. A side-swipe leaves a direction on the '
   'panels that an engineer can read, so it is not simply your word against theirs.'),
  ('Why does Purley Cross cause so many claims?',
   'Several roads converge in a small space and the lanes mean different things on different '
   'approaches, so drivers commit late and then correct. The correction is what causes the '
   'contact.'),
  ('How far is the workshop?',
   'About five miles, fifteen minutes through Wallington. If the car is not safe to drive we will '
   'collect it.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-purley">accident repairs in Purley</a> &middot; '
            '<a href="/purley">everything we do for Purley drivers</a> &middot; '
            '<a href="/split-liability-explained">split liability explained</a></p>',
},

# ------------------------------------------------------------------------------ Coulsdon ----
{
 'slug': 'accident-management-coulsdon',
 'title': 'Coulsdon Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Coulsdon',
 'desc': 'Non-fault accident claims for Coulsdon CR5 drivers. Higher-speed damage on the Brighton '
         'Road, structural repair, and a regulated claims partner.',
 'lead': 'Coulsdon is the one place we cover where the damage is more likely to be structural than '
         'cosmetic, and that changes how the whole thing is handled.',
 'label': 'Accident management &middot; Coulsdon CR5',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'Faster roads, heavier damage',
   'html':
   '<p>Everywhere else we cover is town traffic. Coulsdon has genuinely fast stretches on the '
   'Brighton Road and the relief road, and that changes the physics.</p>'
   '<p>At 20mph you get a scraped panel. At 50 you get a car where the chassis legs have moved, '
   'the suspension geometry is out, and the airbags have deployed. Those are different jobs with '
   'different consequences.</p>'
   '<ul><li>The car is far more likely to be non-drivable.</li>'
   '<li>It is far more likely to be considered for a write-off.</li>'
   '<li>It needs measuring on a jig, not estimating off a photograph.</li>'
   '<li>An injury element is more likely, and that is our partner&rsquo;s territory, not ours.</li></ul>'},
  {'h2': 'If the airbags have gone off',
   'html':
   '<p>Treat the car as not drivable. Not because it necessarily cannot move, but because a car '
   'that has deployed airbags has had enough force through it to move things you cannot see, and '
   'the restraint system is now spent.</p>'
   '<p>What to expect: airbag modules, seat belt pretensioners and the control unit all need '
   'replacing, and that alone is frequently enough to put an older car past its value. That is '
   'not us being pessimistic &mdash; it is why deployment is so often the point at which a car '
   'becomes a total loss.</p>'
   '<p>If that is where you end up, <a href="/is-my-car-worth-repairing-or-writing-off">repair or '
   'write off</a> and <a href="/write-off-valuation-too-low-what-to-do">what to do if the '
   'valuation is too low</a> are the two pages to read, because the valuation is the part most '
   'worth arguing about.</p>'},
  {'h2': 'Structural work is measured, not guessed',
   'html':
   '<p>Where a car has taken a real impact, we strip it and measure it before anyone quotes '
   'anything. A structural repair that is signed off on a visual inspection is a repair that comes '
   'back, and on a car that is going to carry a family at speed on the Brighton Road, that is not '
   'a corner anybody should be cutting.</p>'
   '<p>It is also why the estimate comes after the strip rather than before. A number given before '
   'the car is apart is a guess, and the supplementary that follows is the thing people complain '
   'about. There is more in <a href="/what-happens-at-strip-down">what happens at strip down</a>.</p>'},
  {'h2': 'Getting it to us',
   'html':
   '<p>Six miles, about seventeen minutes north through Purley and Wallington.</p>'
   '<p>For Coulsdon we assume recovery rather than you driving it in, because of the kind of '
   'damage the roads here produce. Tell us where the car is and we will come to it.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('My airbags went off. Can I drive the car?',
   'Treat it as not drivable. The restraint system is spent and the forces involved move things '
   'you cannot see. Let us recover it.'),
  ('Does airbag deployment mean a write-off?',
   'Often on an older car, because the modules, pretensioners and control unit together can exceed '
   'its value. Your insurer decides, not us, and the valuation is the part worth scrutinising.'),
  ('Why can you not quote from photographs?',
   'On structural damage, photographs show the panels and not the geometry. We strip and measure, '
   'then give you a figure in writing. A number before the strip is a guess that turns into a '
   'supplementary later.'),
  ('Do you cover Coulsdon for recovery?',
   'Yes. It is about six miles, and for CR5 we generally assume collection rather than you driving '
   'a damaged car.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-coulsdon">accident repairs in Coulsdon</a> &middot; '
            '<a href="/what-happens-at-strip-down">what happens at strip down</a> &middot; '
            '<a href="/coulsdon">everything we do for Coulsdon drivers</a></p>',
},

# ----------------------------------------------------------------------------- Wimbledon ----
{
 'slug': 'accident-management-wimbledon',
 'title': 'Wimbledon Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Wimbledon',
 'desc': 'Non-fault accident claims for Wimbledon SW19 drivers. Tram crossings, event traffic, and '
         'collection to our own bodyshop in Hackbridge.',
 'lead': 'Wimbledon has tram crossings in live traffic and, for two weeks a year, more visiting '
         'drivers than residents. Both show up in the claims.',
 'label': 'Accident management &middot; Wimbledon SW19',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'Tram crossings and drivers who do not know them',
   'html':
   '<p>Tramlink runs through Merton Park and out towards Wimbledon, crossing roads at grade. The '
   'rails sit flush, the tram has priority, and it physically cannot steer around anything.</p>'
   '<p>Local drivers manage it. Visitors stop late, stop on the rails, or treat the crossing as a '
   'give way when it is not. The claims that result are rarely small, because a tram does not '
   'brake like a car.</p>'
   '<p>If a tram is involved: photograph where your car is sitting relative to the rails before '
   'anything is moved. Everything turns on that, it is decided by the insurers and the operator '
   'rather than by us, and the detail is unrecoverable once the car is towed clear.</p>'},
  {'h2': 'Two weeks a year the roads are different',
   'html':
   '<p>During the tennis fortnight the whole area fills with drivers who do not know the roads, '
   'parking restrictions change, and streets that are normally quiet are full. Our Wimbledon work '
   'reliably spikes.</p>'
   '<p>The damage is overwhelmingly manoeuvring and parking damage from unfamiliar drivers: '
   'reversing into bays, misjudging residential roads, and clipping parked cars. Which means a lot '
   'of SW19 residents come back to a damaged car and no note.</p>'
   '<p>If that is you, the evidence is the same as any car park claim &mdash; the time, the exact '
   'location, and any camera that covers it. Our page on '
   '<a href="/car-park-damage-no-note-left">car park damage with no note left</a> covers what is '
   'worth doing.</p>'},
  {'h2': 'Getting it to us',
   'html':
   '<p>Five and a half miles, about twenty minutes: Kingston Road down to Rose Hill, then '
   'Carshalton Road into Hackbridge.</p>'
   '<p>At that distance most Wimbledon jobs start with us collecting. If it is drivable and you '
   'would rather bring it in, the run down through Rose Hill is straightforward outside peak.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('A tram was involved in my accident. What should I do?',
   'Photograph your car’s position relative to the rails before anything moves. Liability is '
   'determined by the insurers and the tram operator on the facts; our part is the car.'),
  ('My car was damaged during the tennis and nobody left a note.',
   'Note the exact time and location, look for any camera covering the street, and report it. '
   'Whether it is worth claiming depends on your excess — get the repair figure first.'),
  ('Do you collect from Wimbledon?',
   'Yes, and most SW19 jobs start that way. It is about twenty minutes.'),
  ('Where is the repair done?',
   'In our own bodyshop in Hackbridge, by the people who stripped the car.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-wimbledon">accident repairs in Wimbledon</a> &middot; '
            '<a href="/wimbledon">everything we do for Wimbledon drivers</a> &middot; '
            '<a href="/car-park-damage-no-note-left">car park damage, no note left</a></p>',
},
]
