# -*- coding: utf-8 -*-
"""Page content. One dict per page, written by hand.

Rules held to while writing these:
  - KITH is on no insurer panel and no manufacturer scheme. Nothing here implies otherwise.
  - KITH does not do paintless dent removal and does not offer SMART repair. Both are described
    where a customer is comparing, never offered.
  - Bodywork warranty is 12 months. Courtesy car is available at £40 a day, never free.
  - Around 40% cheaper than a main dealer on bodywork labour. Not 60%.
  - Nothing here is legal or insurance advice, and the pages say so where it matters: the
    policy wording and the insurer's own decision govern, and a reader with a dispute needs
    the Financial Ombudsman, not a bodyshop.
  - Facts checked against the source, and the source named on the page: the DVLA V5C guidance
    and the DVSA MOT inspection manual, Appendix A.
"""

AM = 'car-insurance-claims'
AM_NAME = 'Insurance &amp; claims'
BW = 'bodywork'
BW_NAME = 'Bodywork'

PAGES = [

# ---------------------------------------------------------------- bodywork, factual ---------
{
 'slug': 'will-rust-fail-my-mot',
 'title': 'Will Rust Fail My MOT? The 30cm Rule Explained | KITH Cars',
 'h1': 'Will rust fail my MOT?',
 'desc': 'Where rust fails an MOT and where it only gets a mention, in plain English: '
         'prescribed areas, the 30cm rule and the finger-and-thumb test. Welding and rust repair in Hackbridge.',
 'lead': 'Not all of it. Rust on a wing or a door usually does not fail anything. Rust within '
         '30cm of where something important bolts on is a different matter, and that is the rule '
         'almost nobody knows.',
 'label': 'Bodywork &middot; MOT and corrosion',
 'parent': BW, 'parent_name': BW_NAME,
 'sections': [
  {'h2': 'The bit that decides it: prescribed areas',
   'html':
   '<p>The MOT does not fail a car for looking rusty. It fails a car for rust in a '
   '<b>prescribed area</b>, and the DVSA defines that in two parts:</p>'
   '<ul><li>load-bearing parts of the vehicle that testable items are mounted to, and</li>'
   '<li>any load-bearing or supporting structure or panelling <b>within 30cm</b> of one of '
   'those mounting points.</li></ul>'
   '<p>That 30cm is why a small hole can fail a car that looks fine. A seat belt anchors to '
   'the inner sill, so the inner sill is prescribed &mdash; and so is everything load-bearing '
   'within 30cm of that anchor, which pulls in the outer sill, the sill reinforcement and the '
   'nearby floor and pillar. Rust you cannot see from outside the car is what fails it.</p>'},
  {'h2': 'What actually counts as a failure',
   'html':
   '<p>Inside a prescribed area, it is a failure if the corrosion has either:</p>'
   '<ul><li>made a hole, or</li>'
   '<li>left the area not feeling firm under finger and thumb pressure.</li></ul>'
   '<p>That second one is the test being done when a tester presses a sill with their thumb. '
   'It is not a judgement about how it looks; it is whether the metal still has substance.</p>'
   '<p><b>Outside</b> a prescribed area, corrosion only fails if the strength or continuity of '
   'the overall structure is significantly reduced. In practice that is why a bubbling rear arch '
   'on an otherwise sound car usually passes.</p>'
   '<p>On highly stressed components, it fails for a hole, a split, or a serious reduction in '
   'the overall thickness of the material.</p>'},
  {'h2': 'What a tester is meant to tell you',
   'html':
   '<p>The manual is explicit that corrosion which is not bad enough to reject should still be '
   'reported to you. So a mention on the certificate is not the tester being awkward &mdash; it '
   'is them doing the job, and it is the cheapest warning you will get.</p>'
   '<p>Rust is the one kind of bodywork damage that only ever gets worse and only ever gets '
   'dearer. A bubbling arch caught this year is a cut-out and a patch. Left three years, it is '
   'the arch, the inner arch and often the sill, which is a different job and a different number.</p>'},
  {'h2': 'What we do about it',
   'html':
   '<p>Rust has to be cut out, not covered. We cut back to sound metal, let in new, seam-seal it, '
   'prime and paint it, and seal the underside. Filler over rust is a repair that comes back '
   'within a year, and we will tell you if that is what you have been quoted elsewhere.</p>'
   '<p>Structural welding near a prescribed area is a different job from a cosmetic arch repair, '
   'and the price reflects which one your car actually needs. We confirm that in writing once we '
   'have had it on a ramp, and you decide then.</p>'
   '<p>Source for the rules on this page: the '
   '<a href="https://www.gov.uk/guidance/mot-inspection-manual-for-private-passenger-and-light-commercial-vehicles/appendix-a-structural-integrity-and-corrosion" rel="nofollow noopener" target="_blank">'
   'DVSA MOT inspection manual, Appendix A: structural integrity and corrosion</a>, read 26 November 2026.</p>'},
 ],
 'faq': [
  ('Will surface rust on my wing fail the MOT?',
   'Almost never. A wing is not usually load-bearing and is not usually within 30cm of a mounting point for a testable item, so it falls outside the prescribed areas. Expect it to be mentioned rather than failed.'),
  ('My sill is bubbling. Is that a fail?',
   'It depends on whether it is holed or soft to finger and thumb pressure, and sills are frequently prescribed because seat belts and suspension mount near them. Bubbling is the paint lifting over rust underneath, so what you can see is usually smaller than what is there.'),
  ('Can you weld it so it passes, and how long does it take?',
   'We cut out the rot, let in fresh metal and seal it properly rather than plating over it. Time depends on what is behind the panel, which is why we look at it on a ramp before quoting a figure.'),
  ('Is a rust repair worth it on an older car?',
   'Sometimes not, and we will say so. If the structure has gone in several places at once, the honest answer can be that the car is near the end of its economic life, and we would rather tell you that than take the money.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/welding-rust-repair">welding and rust repair</a> &middot; '
            '<a href="/car-rust-repair">car rust repair</a> &middot; <a href="/mot-testing">MOT testing</a></p>',
},

{
 'slug': 'respray-car-different-colour-dvla',
 'title': 'Respraying Your Car a Different Colour: the DVLA Rules | KITH Cars',
 'h1': 'Changing your car&rsquo;s colour: what you must tell DVLA',
 'desc': 'Colour is on the DVLA list of changes you must report. How to update the V5C, where to send it, '
         'what it costs and how long it takes &mdash; plus what a colour change does to the car&rsquo;s value.',
 'lead': 'You can paint your car whatever colour you like. You do have to tell DVLA, it is free, '
         'and it takes about ten minutes with a pen.',
 'label': 'Bodywork &middot; Respray and the V5C',
 'parent': BW, 'parent_name': BW_NAME,
 'sections': [
  {'h2': 'Yes, you have to tell them',
   'html':
   '<p>Colour is the first item on DVLA&rsquo;s own list of changes you must update on your V5C. '
   'It sits alongside engine, cylinder capacity, fuel type and seating capacity &mdash; the things '
   'that change what the vehicle fundamentally is on the record.</p>'
   '<p>There is a practical reason beyond the paperwork. The colour on the V5C is what the police '
   'see on a roadside check and what an insurer sees on a claim. A black car on the record and a '
   'white one on the drive is an argument you do not want to be having at the worst moment.</p>'},
  {'h2': 'How to do it',
   'html':
   '<ol><li>Fill in <b>section 1</b> of a new-style log book, or <b>section 7</b> of an older one.</li>'
   '<li>If colour is not one of the printed fields on your version, write it in the vehicle details '
   'section and add a short letter saying what changed.</li>'
   '<li>Post the V5C to <b>DVLA, Swansea, SA99 1BA</b>. Check the postage &mdash; a V5C is bigger '
   'than a standard letter.</li></ol>'
   '<p>There is <b>no fee</b> to update your details. A new log book arrives in about two to four '
   'weeks. If nothing has come after six weeks, that is when you chase it; a replacement log book '
   'you ask for separately costs &pound;25, which is the one charge in this process.</p>'
   '<p>Source: <a href="https://www.gov.uk/change-vehicle-details-registration-certificate" rel="nofollow noopener" target="_blank">'
   'GOV.UK, change vehicle details on a V5C</a>, read 26 November 2026.</p>'},
  {'h2': 'Also tell your insurer',
   'html':
   '<p>DVLA is the legal bit. Your insurer is the expensive bit. A colour change is a vehicle '
   'modification as far as most policies are concerned, and not declaring a modification is how '
   'people find out what a voided policy feels like. It is a phone call, it is usually free, and '
   'it takes the risk away.</p>'
   '<p>We are not insurance advisers and your policy wording governs &mdash; but ring them before '
   'the car goes in, not after.</p>'},
  {'h2': 'What a colour change does to the car',
   'html':
   '<p>Worth knowing before you commit:</p>'
   '<ul><li>A full colour change means door shuts, under the bonnet, the boot aperture and the '
   'edges. Anything less and the original colour shows every time a door opens. That is most of '
   'the labour, and it is why a proper colour change is not a cheap job.</li>'
   '<li>It will show on a sale. A buyer opening the door and seeing a different colour behind it '
   'wants an explanation, and the V5C saying the right colour is that explanation.</li>'
   '<li>Going from a solid to a metallic, or into a three-stage pearl, changes the materials cost '
   'as well as the labour. We quote those separately so you can see which decision is costing what.</li></ul>'
   '<p>If what you actually want is the car looking right again rather than a different colour, a '
   'panel respray matched to your existing paint code is a fraction of the money.</p>'},
 ],
 'faq': [
  ('Is there a fee to change the colour on the V5C?',
   'No. Updating your vehicle details is free. The only charge in this area is £25 for a replacement log book if you need one.'),
  ('How long until the new log book arrives?',
   'Around two to four weeks by post. If six weeks pass with nothing, contact DVLA.'),
  ('Do I have to tell my insurer as well?',
   'Check your policy, but most treat a colour change as a modification you must declare. It is a free phone call and it protects your cover.'),
  ('Can you just paint the outside and leave the shuts?',
   'We can, and it costs less, but you will see the old colour every time you open a door or the boot. We will show you both prices and let you decide rather than deciding for you.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/car-respray">car respray</a> &middot; '
            '<a href="/paint-colour-matching-explained">paint colour matching</a> &middot; '
            '<a href="/metallic-pearl-and-three-stage-paint">metallic, pearl and three-stage paint</a></p>',
},

{
 'slug': 'when-can-i-wash-a-freshly-painted-car',
 'title': 'When Can I Wash a Freshly Painted Car? | KITH Cars',
 'h1': 'When can I wash and wax a freshly painted car?',
 'desc': 'Why new paint needs time before a wash, a wax or a pressure washer, what to avoid in the '
         'first month, and what will actually damage a fresh repair.',
 'lead': 'Wash it gently by hand after a couple of weeks. Keep wax, polish and the jet wash off it '
         'for longer than that. Fresh paint is hard to the touch long before it is finished curing.',
 'label': 'Bodywork &middot; After the repair',
 'parent': BW, 'parent_name': BW_NAME,
 'sections': [
  {'h2': 'Dry is not the same as cured',
   'html':
   '<p>Paint that has been baked is dry and safe to handle when you collect the car. Underneath, '
   'solvent is still working its way out of the film, and the lacquer keeps hardening for weeks '
   'afterwards. During that time it is softer than the paint around it and marks more easily.</p>'
   '<p>Nothing dramatic happens if you drive it. A car that has just been painted is perfectly '
   'fine in rain, on a motorway, parked outside. It is the aggressive stuff that causes the '
   'problems.</p>'},
  {'h2': 'The first month, in order',
   'html':
   '<ul><li><b>First two weeks:</b> rinse only if you need to. Plain water, a soft mitt, no '
   'pressure washer close in, no automatic car wash with brushes.</li>'
   '<li><b>Two weeks on:</b> a normal hand wash with a pH-neutral shampoo is fine. Still keep '
   'the pressure washer lance back from the edges of the repair.</li>'
   '<li><b>Wax, polish, sealant, ceramic:</b> leave it. These seal the surface, and fresh paint '
   'needs to breathe while the solvent leaves. Sealing it early is how you trap it and get a '
   'cloudy patch.</li></ul>'
   '<p>We will tell you the exact timing for your car when you collect it, because it depends on '
   'the paint system used and how long it was in the booth.</p>'},
  {'h2': 'The things that actually do damage',
   'html':
   '<p>Ranked by how often we see them come back:</p>'
   '<ul><li><b>Bird mess left on it.</b> Acidic, and on soft paint it etches in hours, not days. '
   'Lift it off with water and a soft cloth as soon as you see it &mdash; do not rub it dry.</li>'
   '<li><b>Tree sap and fuel spills.</b> Same problem. Rinse, do not scrub.</li>'
   '<li><b>Automatic car washes.</b> The brushes put fine scratches into any paint. On fresh '
   'paint they put them in deeper.</li>'
   '<li><b>A pressure washer at the edge of a repair.</b> Held close to a masked edge, it will '
   'find any weakness. Keep it back and keep it moving.</li>'
   '<li><b>Parking under a lime or a sycamore for a fortnight.</b> Avoidable, and the most common '
   'cause of a perfectly good repair looking spotted a month later.</li></ul>'},
  {'h2': 'If something does mark it',
   'html':
   '<p>Ring us before you attack it with polish. Most early marks on fresh paint can be taken out '
   'properly once the panel has cured, and the wrong product now can turn a small blemish into a '
   'patch that needs doing again.</p>'
   '<p>Our bodywork carries a <b>12-month workmanship warranty</b>. If the paint lifts, flakes or '
   'shades differently, that is our problem and it comes back to us. Bird etching on day three is '
   'not a workmanship fault, but we would still rather look at it than have you make it worse.</p>'},
 ],
 'faq': [
  ('Can I drive it straight away?',
   'Yes. The car is ready to use when you collect it. It is washing, waxing and pressure washing that need to wait, not driving.'),
  ('How long before I can wax or ceramic coat it?',
   'Longer than you would think, and the exact figure depends on the paint system. We will tell you when you collect the car. Sealing fresh paint early traps solvent and can cloud it.'),
  ('Is a jet wash really a problem?',
   'Not the machine itself, the distance. Held close to the edge of a fresh repair it can lift it. Keep it back and keep it moving and it is fine.'),
  ('What if a bird gets it the next day?',
   'Rinse it off with plenty of water and a soft cloth as soon as you can, and do not rub at it dry. If it has already marked, ring us rather than polishing it yourself.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/bodywork-repair-process">how a repair runs</a> &middot; '
            '<a href="/how-long-does-bodywork-take">how long bodywork takes</a> &middot; '
            '<a href="/paint-blending-explained">paint blending explained</a></p>',
},

{
 'slug': 'parking-sensors-and-cameras-after-a-bumper-repair',
 'title': 'Parking Sensors &amp; Cameras After a Bumper Repair | KITH Cars',
 'h1': 'What happens to parking sensors and cameras in a bumper repair',
 'desc': 'Why sensors come out before a bumper is painted, what paint thickness does to them, '
         'and when a camera or radar behind the bumper needs recalibrating afterwards.',
 'lead': 'Sensors come out, get painted separately or not at all, and go back in. Get that wrong and '
         'the car beeps at a clear road for the rest of its life.',
 'label': 'Bodywork &middot; Sensors and cameras',
 'parent': BW, 'parent_name': BW_NAME,
 'sections': [
  {'h2': 'Why sensors cannot just be painted over',
   'html':
   '<p>An ultrasonic parking sensor works by sending a pulse out through its own face and timing '
   'the echo. Paint on that face is extra mass the pulse has to travel through. A normal colour '
   'coat is designed for and allowed; a thick coat, or paint that has run and pooled at the edge, '
   'damps the sensor and changes what it reports.</p>'
   '<p>The symptom is not a dead sensor. It is a car that reads a kerb as closer than it is, or '
   'beeps at nothing on a clear road. People live with it for months and blame the car.</p>'
   '<p>So on a bumper with sensors we take them out, paint the bumper, and refit them &mdash; and '
   'where the sensor face is meant to stay unpainted or take a single light coat, that is what it '
   'gets.</p>'},
  {'h2': 'Cameras and radar are a different job',
   'html':
   '<p>A reversing camera, a front camera or a radar unit behind the grille or bumper is not '
   'something you simply unbolt and put back. If the bracket is disturbed, replaced or moved, the '
   'system needs recalibrating so the car knows where that sensor is pointing.</p>'
   '<p>That matters on anything running adaptive cruise, lane assist or autonomous emergency '
   'braking. A radar a degree out is a system aiming at the wrong lane, and you will not notice '
   'until it does something you did not expect.</p>'
   '<p>We tell you up front whether your car needs it, because it is a real line on the bill '
   'rather than something to discover at the end.</p>'},
  {'h2': 'What we check before you collect it',
   'html':
   '<ul><li>Every sensor refitted in its correct position and orientation &mdash; they are not '
   'always interchangeable across a bumper.</li>'
   '<li>The system switched on and walked round, so each sensor is picking up at the distance it '
   'should.</li>'
   '<li>No fault codes left standing from the disconnection.</li>'
   '<li>Where a camera or radar has been disturbed, recalibration done and confirmed.</li></ul>'},
  {'h2': 'If a cheaper quote does not mention any of this',
   'html':
   '<p>Ask. A bumper price that does not account for removing and refitting sensors, and for '
   'recalibration where the car needs it, is either a quote for a different job or a bill that '
   'will grow. We would rather show you the line now than add it later.</p>'
   '<p>This is also one of the real differences between a bodyshop and a mobile repair done on a '
   'driveway: a sensor refit and a recalibration are not driveway jobs.</p>'},
 ],
 'faq': [
  ('Will my parking sensors still work after a respray?',
   'They should, if they were removed for painting and refitted properly. Sensors painted in place with a full colour and lacquer coat are the ones that come back reading wrongly.'),
  ('Do the sensors get painted to match?',
   'Usually yes, to the extent the manufacturer allows, so they do not stand out. The face has to stay within what the sensor can transmit through, which is why they come off the car to be done.'),
  ('Does my car need recalibrating after a bumper repair?',
   'Only if a camera or radar was disturbed. Plenty of bumper jobs do not touch one. We check what your car has and tell you before we start.'),
  ('My sensors beep at nothing since a repair elsewhere. Can you fix it?',
   'Usually. Bring it in — most of the time it is a sensor that was painted in place or refitted in the wrong position, and both are correctable.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/bumper-repair">bumper repair</a> &middot; '
            '<a href="/adas-recalibration-after-bodywork">ADAS recalibration after bodywork</a> &middot; '
            '<a href="/front-bumper-repair-cost">front bumper repair cost</a></p>',
},

# ------------------------------------------------- accident management / claims --------------
{
 'slug': 'will-the-repair-show-on-an-hpi-check',
 'title': 'Will a Repair Show on an HPI Check? | KITH Cars',
 'h1': 'Will the repair show up on an HPI check?',
 'desc': 'What actually gets recorded against a car after accident damage, the difference between a '
         'claim and a write-off marker, and what a buyer can and cannot see.',
 'lead': 'A repair you pay for yourself does not go on any register. A write-off does, permanently. '
         'An insurance claim that is repaired sits somewhere in between, and that is the part people get wrong.',
 'label': 'Insurance &amp; claims &middot; Records and resale',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'The three different things people mean',
   'html':
   '<p>&ldquo;Will it show up?&rdquo; covers three separate questions with three different answers.</p>'
   '<ul><li><b>Did you pay for it yourself?</b> No insurer involved means no claim, and nothing '
   'to record. There is no national database of bodywork.</li>'
   '<li><b>Was it an insurance claim, repaired and returned to you?</b> Your insurer holds the '
   'claim on your own record, which affects your renewal and your no-claims. That is not the same '
   'as a marker against the vehicle.</li>'
   '<li><b>Was it written off and categorised?</b> That is a marker against the vehicle itself, it '
   'stays with the registration, and it shows on a check for the rest of the car&rsquo;s life.</li></ul>'},
  {'h2': 'What a write-off marker actually means for the car',
   'html':
   '<p>The categories are about the damage and whether the car can legally return to the road, not '
   'about how well it was fixed afterwards. A Cat N car can be perfectly repaired and still carry '
   'the marker; a car with no marker can have had a dreadful repair nobody ever recorded.</p>'
   '<p>That is why a marker knocks value off the car even when the work was done properly. You are '
   'not being charged for a bad repair, you are being charged for the paperwork a future buyer will '
   'also see.</p>'
   '<p>We have separate pages on <a href="/category-s-write-off">Cat S</a>, '
   '<a href="/category-n-write-off">Cat N</a> and '
   '<a href="/category-a-and-b-write-offs">Cat A and B</a> if that is where you are.</p>'},
  {'h2': 'What a buyer can see, and what they can spot anyway',
   'html':
   '<p>A check will show a write-off marker, outstanding finance, a stolen marker, plate and colour '
   'changes and mileage records. It will not show that you had a bumper painted.</p>'
   '<p>A person standing next to the car is a different matter. Anyone who knows what to look for '
   'will spot overspray on a rubber seal, a panel gap that is not even, a colour that is a shade '
   'out in daylight, or paint on a panel that is thicker than the one next to it. That is the real '
   'reason to have a repair done properly rather than cheaply &mdash; not the database.</p>'
   '<p>Our page on <a href="/how-to-tell-if-a-car-has-been-resprayed">how to tell if a car has been '
   'resprayed</a> is the same list a trade buyer uses.</p>'},
  {'h2': 'So should you claim or pay?',
   'html':
   '<p>If the damage is cosmetic and the repair costs anything near your excess, paying it yourself '
   'usually keeps your record clean and leaves nothing on the car. If the damage is structural, or '
   'the bill is far above the excess, a claim is the sensible route and the marker risk is a '
   'separate question your insurer decides, not you.</p>'
   '<p>We are not insurance advisers and we do not get paid either way &mdash; we will give you the '
   'repair figure in writing so you can compare it against your excess and decide with real numbers. '
   'There is more on <a href="/should-i-claim-or-pay-myself">claiming versus paying yourself</a>.</p>'},
 ],
 'faq': [
  ('I paid for a repair myself. Does that go on a database?',
   'No. With no insurer involved there is no claim and nothing to record. There is no national register of bodywork repairs.'),
  ('Does an insurance claim put a marker on my car?',
   'Not by itself. A repaired claim sits on your own insurance record, which affects your renewal. A marker against the vehicle comes from it being written off and categorised.'),
  ('Can a write-off marker ever be removed?',
   'No. It stays with the registration. Anyone telling you otherwise is not someone to buy a car from.'),
  ('Will a buyer be able to tell the panel was painted?',
   'A check will not show it. A knowledgeable person looking at the car might, which is an argument for having it done properly rather than for hiding it.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/car-write-off-categories-explained">write-off categories explained</a> &middot; '
            '<a href="/selling-a-cat-s-or-cat-n-car">selling a Cat S or Cat N car</a> &middot; '
            '<a href="/is-it-worth-repairing-before-selling">is it worth repairing before selling</a></p>',
},

{
 'slug': 'betterment-on-an-insurance-repair',
 'title': 'Betterment on an Insurance Repair: Why You Are Asked to Pay | KITH Cars',
 'h1': 'Betterment: why your insurer wants a contribution',
 'desc': 'What betterment means on a car repair, when an insurer can ask you to pay part of a new '
         'part, when it is worth challenging, and how to avoid the argument.',
 'lead': 'Betterment is the insurer saying the repair leaves you better off than before the accident, '
         'so you should pay part of it. On cars it is less common than people fear, and it is not always right.',
 'label': 'Insurance &amp; claims &middot; Settlements',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'The principle, and where it comes from',
   'html':
   '<p>Insurance is meant to put you back where you were, not somewhere better. If a worn part is '
   'replaced with a new one and the new one will last years longer, the argument goes that you have '
   'gained something the accident did not take from you &mdash; so you contribute.</p>'
   '<p>On a house, where a ten-year-old carpet becomes a new carpet, that is easy to see. On a car '
   'it is harder, because a wing is a wing: a new wing does not make the car worth more than it was '
   'the morning before someone hit it.</p>'},
  {'h2': 'Where it does and does not usually come up',
   'html':
   '<p>Commonly raised on:</p>'
   '<ul><li>Tyres &mdash; a part-worn tyre replaced with new.</li>'
   '<li>A battery, an exhaust or a clutch, where wear is measurable.</li>'
   '<li>Occasionally on paint, where a whole panel is resprayed on a car whose paint was already poor.</li></ul>'
   '<p>Rarely a factor on:</p>'
   '<ul><li>Panel repair and paint on a car in normal condition.</li>'
   '<li>Bumpers, lights and trim, which are not consumable in the same way.</li></ul>'
   '<p>Your policy wording governs, and policies differ. If betterment is raised, ask the insurer to '
   'point at the clause and explain the calculation.</p>'},
  {'h2': 'When it is worth pushing back',
   'html':
   '<p>A betterment deduction should be reasoned, not a round number. Fair questions to ask:</p>'
   '<ul><li>What is the actual remaining life you say the old part had, and how was that measured?</li>'
   '<li>Was a like-for-like used part available, which would remove the issue?</li>'
   '<li>Am I being asked to contribute on a part that is not a wear item?</li></ul>'
   '<p>If you cannot resolve it with the insurer, the <a href="https://www.financial-ombudsman.org.uk/" '
   'rel="nofollow noopener" target="_blank">Financial Ombudsman Service</a> is free to use and is the '
   'place that decides these. We are a bodyshop, not insurance or legal advisers, and we would be '
   'doing you no favours pretending otherwise.</p>'},
  {'h2': 'What we can do about it',
   'html':
   '<p>Most betterment arguments start with a vague estimate. What settles them is a written, '
   'itemised breakdown that shows exactly which parts are new, which are repaired and which are '
   'reused &mdash; because a lot of what gets argued over turns out to be a part we were repairing '
   'rather than replacing.</p>'
   '<p>We write our estimates that way as standard, and you are welcome to hand ours to your '
   'insurer. More on that in <a href="/supplementary-estimate-explained">supplementary estimates</a> '
   'and <a href="/second-hand-parts-on-an-insurance-repair">second-hand parts on an insurance repair</a>.</p>'},
 ],
 'faq': [
  ('Is betterment legal?',
   'The principle is long established in insurance, and whether it applies to your claim depends on your policy wording and the facts. That it was raised does not automatically mean it is correct here.'),
  ('Can I refuse to pay it?',
   'You can dispute it with the insurer and ask them to justify the figure. If you cannot agree, the Financial Ombudsman Service is free and is the body that decides.'),
  ('Does betterment apply to paint?',
   'Occasionally, where a panel on a car with already poor paint comes back better than the rest of the car. It is unusual on a normally maintained vehicle.'),
  ('Would using a used part avoid it?',
   'Sometimes, because a like-for-like used part does not leave you better off. Whether that is acceptable is your call and the insurer’s, and we will fit whichever is agreed.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/who-pays-my-excess">who pays my excess</a> &middot; '
            '<a href="/supplementary-estimate-explained">supplementary estimates</a> &middot; '
            '<a href="/bad-insurance-repair-what-are-my-rights">a bad insurance repair: your rights</a></p>',
},

{
 'slug': 'insurer-offered-cash-instead-of-repair',
 'title': 'Insurer Offered Cash Instead of a Repair: Should You Take It? | KITH Cars',
 'h1': 'They have offered me cash instead of repairing it',
 'desc': 'What a cash-in-lieu settlement really covers, the questions to ask before accepting, '
         'and what happens to your car and your claim if you take the money.',
 'lead': 'A cash settlement can be the right answer, and it can be an insurer closing a file cheaply. '
         'The difference is whether the figure covers what the repair actually costs.',
 'label': 'Insurance &amp; claims &middot; Settlements',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'What cash in lieu actually is',
   'html':
   '<p>Instead of arranging the repair, the insurer pays you a sum and closes the claim. It is a '
   'legitimate option and sometimes the sensible one &mdash; on an older car with cosmetic damage '
   'you can live with, taking the money and leaving the dent is a perfectly rational choice.</p>'
   '<p>What it is not is free money. The claim still happened, it still sits on your record, and '
   'your excess still comes out of it.</p>'},
  {'h2': 'The questions to ask before you accept',
   'html':
   '<ul><li><b>What is this figure based on?</b> Ask for the breakdown. Cash offers are often '
   'calculated at the insurer&rsquo;s own network labour rate, which is not what an independent '
   'shop charges, and sometimes assume used parts.</li>'
   '<li><b>Does it include VAT?</b> Offers are sometimes made net of VAT on the basis that you '
   'might not have the work done. If you are having it repaired, you will be paying VAT.</li>'
   '<li><b>What happens if more is found once it is apart?</b> Once you have accepted and the '
   'claim is closed, hidden damage is yours. This is the single biggest risk, and it is why a '
   'cash offer on a car with any impact behind the panel deserves caution.</li>'
   '<li><b>Does accepting affect anything else?</b> Ask whether it affects your no-claims, your '
   'courtesy car entitlement, or any outstanding injury element.</li></ul>'},
  {'h2': 'Get a real figure before you answer',
   'html':
   '<p>You cannot judge an offer without knowing what the job costs. Bring the car or send photos, '
   'and we will give you a written estimate for your panel &mdash; parts, labour, paint and VAT, at '
   'our rates, on your car.</p>'
   '<p>Then the decision is arithmetic rather than instinct. If the offer covers it, take it. If it '
   'is short, you have a written figure to go back with, and &ldquo;your offer is &pound;340 and the '
   'repair is &pound;520, here is the breakdown&rdquo; is a far better conversation than &ldquo;that '
   'feels low&rdquo;.</p>'
   '<p>Looking is free and you owe us nothing for it.</p>'},
  {'h2': 'If you take the money and want it done anyway',
   'html':
   '<p>Plenty of people do, and that is fine. Two things worth knowing: the claim is closed, so '
   'anything found behind the panel is on you; and if the car is on finance or lease, the finance '
   'company may have a say in whether you can settle in cash at all. There is more on that in '
   '<a href="/repairing-a-car-on-finance-or-lease">repairing a car on finance or lease</a>.</p>'
   '<p>If you go ahead with us, you get the figure in writing first, no deposit, and payment on '
   'collection, with a 12-month workmanship warranty on the bodywork.</p>'},
 ],
 'faq': [
  ('Is a cash settlement bad?',
   'Not inherently. It is bad if the figure is short of what the repair costs, and good if you would rather have the money than the repair. The only way to tell is to know what the job costs.'),
  ('Can I negotiate the amount?',
   'You can, and a written estimate from a bodyshop is the thing most likely to move it. A figure with a breakdown is harder to dismiss than an opinion.'),
  ('Do I still pay my excess?',
   'Usually it is deducted from the settlement. Ask the insurer to confirm how they have applied it.'),
  ('What if more damage is found later?',
   'Once you accept and the claim closes, it is normally yours. That risk is the main reason to be careful about cash offers where anything was hit hard enough to move a panel.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/write-off-valuation-too-low-what-to-do">write-off valuation too low</a> &middot; '
            '<a href="/third-party-capture-insurer-calling-you">third party capture</a> &middot; '
            '<a href="/why-do-bodyshop-quotes-differ-so-much">why bodyshop quotes differ</a></p>',
},

{
 'slug': 'repairing-a-car-on-finance-or-lease',
 'title': 'Accident Repair on a Car That Is on Finance or Lease | KITH Cars',
 'h1': 'Repairing a car that is on finance or lease',
 'desc': 'Who decides where a financed or leased car gets repaired, what the agreement usually '
         'requires, and how to avoid a damage charge at the end of a lease.',
 'lead': 'You still choose the repairer in most cases. What changes is who else has to be told, and '
         'what the agreement says about how the work is done.',
 'label': 'Insurance &amp; claims &middot; Finance and lease',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [
  {'h2': 'Who actually owns the car matters',
   'html':
   '<ul><li><b>PCP or HP:</b> the finance company owns the car until the final payment. You are '
   'the registered keeper, not the legal owner.</li>'
   '<li><b>Lease or contract hire:</b> the leasing company owns it and you hand it back.</li>'
   '<li><b>Personal loan:</b> you own the car outright. The loan has nothing to do with it and '
   'none of this applies.</li></ul>'
   '<p>That ownership is why the finance or lease company has an interest in how the car is '
   'repaired, and why a total loss settlement goes to them first.</p>'},
  {'h2': 'What the agreements usually require',
   'html':
   '<p>Read yours, because they differ, but most say something close to:</p>'
   '<ul><li>damage must be repaired to a professional standard;</li>'
   '<li>significant damage or a claim must be reported to them;</li>'
   '<li>repairs must not reduce the value of the vehicle.</li></ul>'
   '<p>What they generally do <b>not</b> say is that you must use a particular bodyshop. The right '
   'to choose your own repairer normally still applies &mdash; there is more on that in '
   '<a href="/right-to-choose-your-own-bodyshop">your right to choose your own bodyshop</a>.</p>'
   '<p>We are not legal or financial advisers and your agreement governs. If it is ambiguous, ask '
   'them in writing and keep the reply.</p>'},
  {'h2': 'Lease returns: where the money actually goes',
   'html':
   '<p>End-of-lease damage charges are assessed against the BVRLA fair wear and tear standard, and '
   'they are usually more than the repair would have cost. A scuffed bumper charged at handback is '
   'a number you have no control over; the same bumper repaired beforehand is a number you agreed '
   'in advance.</p>'
   '<p>The timing matters. Have it done with enough time that the paint has cured and the car is '
   'clean for inspection, not the week before. Our page on '
   '<a href="/lease-return-damage-charges">lease return damage charges</a> goes through what gets '
   'charged for and what does not.</p>'},
  {'h2': 'What we give you for the file',
   'html':
   '<p>Whether it is a finance company, a leasing company or an insurer asking, the thing that '
   'settles it is paperwork. You get a written estimate before the work and an itemised invoice '
   'after it, showing what was repaired, what was replaced and what was painted.</p>'
   '<p>Bodywork carries a <b>12-month workmanship warranty</b>, which is the thing a finance '
   'company actually wants to hear about a repair on an asset they own.</p>'},
 ],
 'faq': [
  ('Can the finance company make me use their repairer?',
   'Normally they can require a professional repair, not a particular firm. Check the wording of your agreement, and if it is unclear ask them in writing.'),
  ('Do I have to tell them about a small scuff?',
   'Most agreements ask you to report significant damage or an insurance claim. A kerbed bumper you are having repaired privately is usually not that, but the wording is what counts.'),
  ('Is it cheaper to repair before handing a lease car back?',
   'Almost always, because handback charges are assessed against a standard rather than against what the repair costs. Leave time for the paint to cure before the inspection.'),
  ('Who gets the money if it is written off?',
   'The finance or leasing company is paid first, because they own the car. Anything above the settlement figure comes to you, and if the settlement is less than what you owe, the shortfall is yours unless you hold GAP cover.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/lease-return-damage-charges">lease return damage charges</a> &middot; '
            '<a href="/right-to-choose-your-own-bodyshop">right to choose your own bodyshop</a> &middot; '
            '<a href="/is-my-car-worth-repairing-or-writing-off">repair or write off</a></p>',
},

]
