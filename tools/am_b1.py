# -*- coding: utf-8 -*-
"""Accident management town pages, batch 1: the towns within ten minutes.

Written, not generated. The five nearest towns share a proximity and nothing else: Hackbridge
has a level crossing, Wallington has a parade parked on both sides, Carshalton has the pinch by
the ponds, Beddington has lorries on a residential-width lane, Rose Hill has a roundabout taken
off a 40. Each page is built round its own one, because that is what a local recognises.

Shared and deliberately so: the regulated-partner paragraph and the "what we are not" line.
Those must not drift between pages, and they are short, with the detail on the national page.
"""

AM, AM_NAME = 'accident-management', 'Accident management'

def _common_who():
    return ('<p>We take the details once and hand the claim to our regulated claims partner. '
            '<b>They are the regulated firm</b> &mdash; the claim, the funding behind it, and '
            'anything needing a regulated answer come from them, not from us.</p>'
            '<p>We do the car: recover it, strip it, estimate it, repair and paint it in '
            'Hackbridge, and give it back to you.</p>'
            '<p><b>We are on no insurer&rsquo;s approved-repairer panel and we are not BS10125 '
            'accredited. We are not a claims management company and we do not advise you on your '
            'policy.</b> The <a href="/accident-management">accident management page</a> sets the '
            'arrangement out in full.</p>')

def _common_car(extra=''):
    return ('<p>On a non-fault claim a replacement may be arranged through our partner, who decides '
            'what you are entitled to on the facts. Nobody here can promise you a car before that '
            'is assessed.</p>'
            '<p>Separately from any claim, we keep a small courtesy fleet of our own at '
            '<b>&pound;40 a day</b>.</p>' + extra)

PAGES = [

# ---------------------------------------------------------------------------- Hackbridge ----
{
 'slug': 'accident-management-hackbridge',
 'title': 'Hackbridge Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Hackbridge',
 'desc': 'Non-fault accident claims for Hackbridge SM6 drivers, from the bodyshop on London Road. '
         'Recovery, a regulated claims partner, and the repair done in the village.',
 'lead': 'We are on London Road, in the village. If something has happened to your car in '
         'Hackbridge, it has very likely happened within half a mile of our gate.',
 'label': 'Accident management &middot; Hackbridge SM6',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'The level crossing is the one',
   'html':
   '<p>Almost every Hackbridge claim we handle involves the queue at the level crossing on London '
   'Road. The barriers come down, traffic stops in a place where nobody expects to stop, and the '
   'car at the back of the queue gets hit by someone who was reading the road ahead rather than '
   'the brake lights in front.</p>'
   '<p>They are textbook rear-end claims and liability is rarely in doubt, which is the good news. '
   'The damage is usually a rear bumper, a boot lid and sometimes a rear panel, and the cars '
   'involved are usually drivable.</p>'
   '<p>The other local one is the Mill Green and Hackbridge Road side roads, where cars pull out '
   'towards London Road into traffic that is moving faster than it looks.</p>'},
  {'h2': 'Being a hundred yards away changes things',
   'html':
   '<p>Most of the advice on these pages is about getting a car to a workshop. In Hackbridge that '
   'part is trivial, and it changes what you should do.</p>'
   '<ul><li>If it is drivable, bring it straight here and we will look at it while you wait. You '
   'do not need an appointment to have a look taken at it.</li>'
   '<li>If it is not, you can walk down and we will come and get it. We have recovered cars from '
   'the crossing queue and had them in the workshop inside half an hour.</li>'
   '<li>If you are not sure whether it is safe to drive &mdash; a light out, a bumper rubbing a '
   'tyre, a boot that will not shut &mdash; do not risk it. Ring us and we will come and look at '
   'it where it is.</li></ul>'},
  {'h2': 'At the scene, before you move it',
   'html':
   '<p>Being near us does not make the claim easier. The same three things decide it:</p>'
   '<ol><li>A wide photograph showing both cars where they stopped, with the crossing or the '
   'junction in shot.</li>'
   '<li>Registration, name and insurer of the other driver.</li>'
   '<li>Anyone who saw it. At the crossing there is usually a queue of people who did.</li></ol>'
   '<p>Then move off the road. The crossing queue clears quickly once the barriers lift and you do '
   'not want to be standing in it.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car(
   '<p>Being local, plenty of Hackbridge customers simply walk home and come back. If you need '
   'something, say so when you drop it off rather than on the day.</p>')},
  {'h2': 'Finding us',
   'html':
   '<p><b>Unit 1 Soho Mills, London Road, Hackbridge SM6 7HN.</b> On London Road, on the left '
   'coming from Carshalton.</p>'
   '<p>Monday to Friday 8am to 8pm, Saturday 8am to 5pm.</p>'},
 ],
 'faq': [
  ('I was shunted in the level crossing queue. Is that straightforward?',
   'Usually. A rear-end shunt in stationary traffic is one of the clearer liability positions '
   'there is. Photograph the cars before they move and get the other driver’s insurer details.'),
  ('Can I just walk the car round to you?',
   'If it is drivable, yes, and you are welcome to come in without ringing first. If you are not '
   'sure it is safe to drive, leave it and call us instead.'),
  ('Do you recover from the village itself?',
   'Yes, and quickly, because we are in it. Tell us where it is and we will come to it.'),
  ('Are you an approved repairer for my insurer?',
   'No. We are on no insurer’s panel and we are not BS10125 accredited. That is separate from '
   'whether you are allowed to choose us, which you generally are.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-hackbridge">accident repairs in Hackbridge</a> &middot; '
            '<a href="/hackbridge">everything we do in Hackbridge</a> &middot; '
            '<a href="/non-fault-accident-what-to-do">what to do after a non-fault accident</a></p>',
},

# ---------------------------------------------------------------------------- Wallington ----
{
 'slug': 'accident-management-wallington',
 'title': 'Wallington Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Wallington',
 'desc': 'Non-fault accident claims for Wallington SM6 drivers. Recovery, a regulated claims '
         'partner, and the repair done in our own bodyshop six minutes up London Road.',
 'lead': 'We are the next place along. Six minutes up London Road, which for a Wallington driver '
         'means you can drop the car and walk back if you want to.',
 'label': 'Accident management &middot; Wallington SM6',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'Woodcote Road is where it happens',
   'html':
   '<p>Wallington damage is overwhelmingly low speed and overwhelmingly on Woodcote Road through '
   'the centre. Parking on both sides, a lane and a half of usable road between them, buses, and '
   'delivery vans on the double yellows.</p>'
   '<p>What that produces is a particular kind of claim: wing mirrors, door edges, front wings '
   'scraped along a parked car, and the one everybody has had &mdash; a door opened into traffic. '
   'Cheap damage individually, and genuinely annoying to settle, because there is frequently no '
   'independent witness and two completely confident accounts.</p>'
   '<p>The other one is the Stafford Road junction, where traffic from the Purley Way direction '
   'meets the town and the lane you need is not the lane you are in.</p>'},
  {'h2': 'The door-opening claim, specifically',
   'html':
   '<p>We see enough of these from Wallington to be worth a section. If a door is opened into you:</p>'
   '<ul><li>Do not move either vehicle until you have a photograph showing the open door and your '
   'car. Once that door is shut, the picture is gone and it becomes one word against another.</li>'
   '<li>Note which door and which side. It sounds obvious and it is the detail that gets muddled '
   'in the statement a fortnight later.</li>'
   '<li>Look for a shop camera. Woodcote Road is a parade of businesses and plenty of them point '
   'at the pavement.</li></ul>'
   '<p>The law is generally unsympathetic to the person opening the door, but only if you can show '
   'it was open.</p>'},
  {'h2': 'Getting it to us',
   'html':
   '<p>Woodcote Road to Stafford Road, then London Road north into Hackbridge. About a mile and a '
   'half, six minutes, and we are at Soho Mills on the left.</p>'
   '<p>If it will not drive, tell us where it is and we will recover it &mdash; at this distance '
   'that is usually the same day.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('Someone opened a door into my car on Woodcote Road. What now?',
   'Photograph it with the door still open, before anything moves. Get the registration and '
   'insurer, and look for a shop camera pointing at the pavement. The open door in a photograph is '
   'what settles it.'),
  ('My mirror was taken off by a passing car and they did not stop.',
   'That is a hit and run on a parked vehicle. Report it, check for cameras along the parade, and '
   'see our page on untraced drivers. Whether it is worth claiming depends on your excess, and we '
   'will give you the repair figure so you can judge.'),
  ('Can I drop the car and walk home?',
   'Plenty of Wallington customers do. We are about a mile and a half up London Road.'),
  ('Do I have to use my insurer’s repairer?',
   'Generally no. You are usually free to choose. We are not on any insurer’s panel and we are '
   'not BS10125 accredited.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-wallington">accident repairs in Wallington</a> &middot; '
            '<a href="/wallington">everything we do for Wallington drivers</a> &middot; '
            '<a href="/hit-and-run-untraced-driver-car-damage">hit and run, untraced driver</a></p>',
},

# ---------------------------------------------------------------------------- Carshalton ----
{
 'slug': 'accident-management-carshalton',
 'title': 'Carshalton Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Carshalton',
 'desc': 'Non-fault accident claims for Carshalton SM5 drivers. Five minutes from the ponds to our '
         'own bodyshop on London Road, Hackbridge.',
 'lead': 'Five minutes away, and most of what we repair from SM5 happens on the same half mile of '
         'road around the ponds.',
 'label': 'Accident management &middot; Carshalton SM5',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'The pinch by the ponds',
   'html':
   '<p>Carshalton has a problem most of our areas do not: it is an old village centre carrying '
   'modern traffic. The High Street by the ponds narrows, the parking is close to the running '
   'lane, and there are points where two cars genuinely cannot pass without one giving way.</p>'
   '<p>What that produces is nearside damage &mdash; wings, doors, mirrors &mdash; and a '
   'disagreement about who had the gap. There is rarely a hard shoulder to pull onto and rarely '
   'anywhere obvious to stop, which is why so many Carshalton incidents end with both cars moving '
   'off before anyone photographs anything.</p>'
   '<p>Westmead Road and the roads towards the Beeches are the other common one: narrow, residential, '
   'parked solid, and a lot of reversing.</p>'},
  {'h2': 'If there is nowhere to stop',
   'html':
   '<p>This is the practical Carshalton problem, so it is worth saying plainly.</p>'
   '<p>You are not obliged to conduct the entire exchange where it happened. If stopping is '
   'genuinely unsafe or is blocking the road, take <b>one photograph from where you are</b> '
   'showing both cars, then agree to move to the nearest safe spot &mdash; the car park by the '
   'ponds, or a side road &mdash; and do the details there.</p>'
   '<p>That single photograph from the original position is the thing worth the risk. Everything '
   'else can be done fifty yards away in safety.</p>'},
  {'h2': 'Getting it to us',
   'html':
   '<p>West Street to Carshalton Road, then Hackbridge Road into London Road. A mile and a half, '
   'about five minutes.</p>'
   '<p>If it will not drive, we will come and get it. From Carshalton that is usually within the '
   'hour during opening times.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('We both moved before taking photos. Have I lost the claim?',
   'No, but it is harder. Write down what you remember now, while it is fresh, including where '
   'each car was. Look for cameras nearby. The damage pattern on both cars also tells a story and '
   'an engineer can read it.'),
  ('There was nowhere safe to stop. What should I have done?',
   'One photograph from where you were showing both cars, then move somewhere safe and exchange '
   'details properly. Do not stand in a live lane for anything else.'),
  ('How quickly can you collect from Carshalton?',
   'Usually within the hour in opening times. We are about a mile and a half away.'),
  ('Will you repair it in Carshalton?',
   'No, in our own bodyshop in Hackbridge, five minutes away, by the people who stripped it.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-carshalton">accident repairs in Carshalton</a> &middot; '
            '<a href="/carshalton">everything we do for Carshalton drivers</a> &middot; '
            '<a href="/split-liability-explained">split liability explained</a></p>',
},

# ---------------------------------------------------------------------------- Beddington ----
{
 'slug': 'accident-management-beddington',
 'title': 'Beddington Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Beddington',
 'desc': 'Non-fault accident claims for Beddington SM6 drivers, including HGV and van damage from '
         'Beddington Lane. Six minutes to our Hackbridge bodyshop.',
 'lead': 'Beddington is the one area we cover where a good share of the damage is done by '
         'something much bigger than a car.',
 'label': 'Accident management &middot; Beddington SM6',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'Beddington Lane and the lorries',
   'html':
   '<p>Beddington Lane serves the industrial estates, which means articulated lorries and large '
   'vans on a road that was laid out for neither. Add the tram crossing and a stream of vans '
   'turning in and out of yards, and you get a type of damage we see less of anywhere else.</p>'
   '<p>Two patterns in particular:</p>'
   '<ul><li><b>Swing-out damage.</b> A long vehicle turning into a yard swings its trailer across '
   'the lane behind it. The car alongside gets caught down the side, and the lorry driver often '
   'does not feel it.</li>'
   '<li><b>Reversing damage.</b> Vans backing out of yards into the lane, usually onto a front '
   'wing or a door.</li></ul>'
   '<p>The useful thing about commercial-vehicle claims is that the vehicle is traceable and often '
   'carries cameras and a telematics record. The operator&rsquo;s name on the side is worth '
   'photographing even if you have the registration.</p>'},
  {'h2': 'Claiming against a commercial vehicle',
   'html':
   '<p>It runs differently from a claim against a private driver, and knowing that helps.</p>'
   '<ul><li>Photograph <b>the operator name and any fleet number</b> as well as the registration. '
   'Fleets are frequently insured under a policy in a different name from the one on the door.</li>'
   '<li>Note the yard it was going into or coming out of. On Beddington Lane that often identifies '
   'the operator on its own.</li>'
   '<li>Fleet insurers tend to be quicker and more professional than individuals, but they are '
   'also well resourced, so the quality of your evidence matters.</li></ul>'
   '<p>Our regulated claims partner handles the claim itself. We are telling you what to gather, '
   'not advising you on it.</p>'},
  {'h2': 'Getting it to us',
   'html':
   '<p>Croydon Road west into London Road. A mile and a half, six minutes, and we are at Soho Mills '
   'on the left.</p>'
   '<p>Lorry damage down the side of a car is frequently drivable and frequently worse than it '
   'looks, because the impact runs across several panels and into the door shuts. Bring it in and '
   'we will tell you what it actually is.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('A lorry caught my car on Beddington Lane and did not stop. Did they notice?',
   'Often genuinely not, with a trailer swing. The vehicle is traceable, so photograph the '
   'operator name and fleet number if you can, note the yard, and report it. Commercial vehicles '
   'usually carry cameras.'),
  ('Does damage down the side cost more than it looks?',
   'Usually. An impact that runs across several panels means more than one panel to blend, and '
   'anything that has moved a door shut is a bigger job than the paint suggests.'),
  ('Is a claim against a fleet harder?',
   'Different rather than harder. Fleet insurers are professional and reasonably quick, but they '
   'are well resourced, so good photographs matter.'),
  ('Can you collect from the industrial estates?',
   'Yes. We are six minutes away and recover from the estates regularly.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-beddington">accident repairs in Beddington</a> &middot; '
            '<a href="/beddington">everything we do for Beddington drivers</a> &middot; '
            '<a href="/fleet">fleet and commercial work</a></p>',
},

# ----------------------------------------------------------------------------- Rose Hill ----
{
 'slug': 'accident-management-rosehill',
 'title': 'Rose Hill Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Rose Hill',
 'desc': 'Non-fault accident claims for Rose Hill SM1 drivers. The roundabout, what it does to '
         'front corners, and a bodyshop nine minutes away in Hackbridge.',
 'lead': 'The roundabout is the reason most Rose Hill claims land on a front corner, and the '
         'reason most of them end up as an argument about lanes.',
 'label': 'Accident management &middot; Rose Hill SM1',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'The roundabout, and the lane argument',
   'html':
   '<p>Rose Hill roundabout takes traffic off the A217, which is a faster road than the roundabout '
   'is comfortable with. Cars arrive carrying speed, pick a lane late, and the exits come up '
   'quickly.</p>'
   '<p>The damage is nearly always a front corner or a nearside front door, and the dispute is '
   'nearly always the same one: who was in which lane. Roundabout claims are the most common '
   'source of split-liability decisions we see, because both drivers genuinely believe they were '
   'correctly positioned and frequently both are partly wrong.</p>'
   '<p>Wrythe Lane and Nightingale Road are the other local ones &mdash; residential, parked both '
   'sides, low speed, and a lot of reversing out of driveways.</p>'},
  {'h2': 'What to photograph on a roundabout',
   'html':
   '<p>Roundabout liability is decided by position, so position is what you photograph.</p>'
   '<ol><li><b>Both cars where they stopped, with the road markings visible.</b> The lane arrows '
   'painted on the approach are the single most useful thing in the frame.</li>'
   '<li>The approach you each came from. Stand back far enough to show which arm of the roundabout '
   'each car entered by.</li>'
   '<li>The damage on both vehicles. Which corner hit which tells an engineer the geometry of '
   'what happened.</li></ol>'
   '<p>If the cars have to be moved to clear the roundabout &mdash; and on this one they usually '
   'do &mdash; get that first photograph before you move, then do everything else in a side '
   'road.</p>'
   '<p>A split-liability finding is not a defeat. It means both insurers accept a share, and '
   'there is more on what that means for your excess and your no-claims in '
   '<a href="/split-liability-explained">split liability explained</a>.</p>'},
  {'h2': 'Getting it to us',
   'html':
   '<p>Wrythe Lane south-east onto Carshalton Road, then into Hackbridge. Around two and a half '
   'miles and nine minutes.</p>'
   '<p>Front-corner damage often takes a headlight and sometimes a radiator or a sensor with it. '
   'If anything is leaking or a light is out, do not drive it &mdash; call us.</p>'},
  {'h2': 'Who does what', 'html': _common_who()},
  {'h2': 'A car while yours is in', 'html': _common_car()},
 ],
 'faq': [
  ('We disagree about who was in which lane. What decides it?',
   'The road markings and the resting positions of the cars, which is why a photograph taken '
   'before anything moves is worth more than any amount of argument afterwards. Damage patterns '
   'also tell an engineer a great deal.'),
  ('What does split liability mean for me?',
   'Both insurers accept a share, often 50/50. It affects how your excess and your no-claims are '
   'treated, and our split liability page goes through it.'),
  ('My headlight is smashed. Can I drive it in?',
   'Not after dark, and not at all if anything is leaking or a wheel is catching. Ring us and we '
   'will recover it.'),
  ('Do you do the repair at Rose Hill?',
   'No. In our own bodyshop in Hackbridge, about nine minutes away.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-rosehill">accident repairs in Rose Hill</a> &middot; '
            '<a href="/rosehill">everything we do for Rose Hill drivers</a> &middot; '
            '<a href="/split-liability-explained">split liability explained</a></p>',
},
]
