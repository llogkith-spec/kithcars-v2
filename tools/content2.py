# -*- coding: utf-8 -*-
"""One accident-management town page, written rather than generated.

The first attempt at these was a generator with slots for the local facts. Eighteen pages came
out at 80% identical to each other, which is the same thin-content problem the site is trying
to get away from, so they were deleted rather than shipped.

This is what the alternative costs: a page per town, written, where the local material is most
of the page instead of a garnish on a shared spine. The regulatory wording is the only part
that has to be constant, and it is kept short with the detail on the national page.
"""

AM = 'accident-management'
AM_NAME = 'Accident management'

PAGES = [{
 'slug': 'accident-management-croydon',
 'title': 'Croydon Accident Management &amp; Non-Fault Claims | KITH Cars',
 'h1': 'Accident management in Croydon',
 'desc': 'Non-fault accident claims for Croydon CR0 drivers. We recover the car, hand the claim '
         'to our regulated partner, and repair it in our own Hackbridge bodyshop, 15 minutes away.',
 'lead': 'Croydon generates more third-party damage than anywhere else we cover, and most of it '
         'happens in four or five predictable places. If someone else put you here, this is what '
         'happens next.',
 'label': 'Accident management &middot; Croydon CR0',
 'parent': AM, 'parent_name': AM_NAME,
 'sections': [

 {'h2': 'Where Croydon damage actually happens',
  'html':
  '<p>After a few years of repairing cars from CR0 you start to see the same four or five places '
  'on the estimate sheets.</p>'
  '<p><b>The flyover and the Wellesley Road corridor.</b> Lane changes made late, on the approach '
  'to and off the slips. These are the ones where the other driver is adamant they were already '
  'in the lane, and where nobody stopped to look because stopping is difficult. Front corners and '
  'rear quarters, almost always.</p>'
  '<p><b>The Purley Way retail parks.</b> Our single biggest source of Croydon work, and almost '
  'none of it is moving-traffic damage. It is reversing out of a bay into someone crossing behind, '
  'trolley damage, and the note that was never left. A car park is private land, which changes how '
  'liability is argued but does not stop you claiming &mdash; it just makes the CCTV and the time '
  'stamp matter more than usual.</p>'
  '<p><b>Trams.</b> Croydon is the only part of our patch with a tram network running through '
  'live traffic, and drivers who are not local misjudge it. The rails sit flush, the tram has '
  'priority, and a car stopped across the rails at a junction is a problem that resolves quickly '
  'and expensively.</p>'
  '<p><b>Duppas Hill Road and the Croydon Road approach west.</b> This is the way most Croydon '
  'cars come to us, and it is also where a fair few of them pick up the damage in the first '
  'place: parked cars on one side, buses on the other, and a road that is not as wide as the '
  'traffic on it.</p>'},

 {'h2': 'What to do in the first ten minutes',
  'html':
  '<p>Liability on a Croydon claim is argued weeks later by people who were not there. What '
  'decides it is what you did in the first ten minutes.</p>'
  '<ol>'
  '<li><b>Photograph the cars where they stopped</b>, before anyone moves. One wide shot showing '
  'both vehicles and the road, then the damage close up. The wide shot is the one that wins '
  'arguments and the one everybody forgets.</li>'
  '<li><b>Registration, name and insurer</b> of the other driver. A phone number on its own is '
  'worth very little a fortnight later.</li>'
  '<li><b>Look for cameras.</b> In central Croydon you are almost always in shot of something '
  '&mdash; the retail parks, the main junctions, the buses. Note the time to the minute, because '
  'footage is requested by timestamp and most of it is overwritten within days.</li>'
  '<li><b>Anyone who saw it.</b> A name and a number. Independent witnesses settle split-liability '
  'arguments, and Croydon junctions produce more of those than anywhere else we deal with.</li>'
  '</ol>'
  '<p>If it happened on the flyover or on a slip, get off it before you do any of this. Nothing on '
  'that list is worth standing in a live lane for.</p>'},

 {'h2': 'If the car cannot be driven',
  'html':
  '<p>Tell us where it is. We recover it ourselves and it comes to our own workshop on London '
  'Road in Hackbridge &mdash; about 4.5 miles and fifteen minutes from the middle of Croydon.</p>'
  '<p>It does not go to a compound first. That sounds like a small thing and it is not: a car '
  'that goes to a holding yard gets looked at there, moved again, and looked at again by the '
  'people who will actually repair it, and each of those steps is a day you are without the car. '
  'Ours gets stripped by the people who are going to fix it.</p>'
  '<p>If it is drivable, you are welcome to bring it in. Croydon Road west, through Mitcham, onto '
  'Carshalton Road and into London Road &mdash; we are at Soho Mills on the left.</p>'},

 {'h2': 'Who does what',
  'html':
  '<p>We take the details once and hand the claim to our regulated claims partner. <b>They are the '
  'regulated firm.</b> The claim, the funding behind it, and anything needing a regulated answer '
  'come from them.</p>'
  '<p>We do the car. Recovery, strip, estimate, repair, paint, back to you &mdash; all in '
  'Hackbridge.</p>'
  '<p>Plainly, so there is no confusion later: <b>we are on no insurer&rsquo;s approved-repairer '
  'panel and we are not BS10125 accredited. We are not a claims management company and we do not '
  'advise you on your policy.</b> The <a href="/accident-management">accident management page</a> '
  'sets out the arrangement in full.</p>'},

 {'h2': 'A car while yours is with us',
  'html':
  '<p>On a non-fault claim a replacement may be arranged through our partner, who decides what you '
  'are entitled to on the facts. Nobody here can promise you a car before that is assessed, and '
  'anyone who does promise you one before they know the facts is telling you what you want to '
  'hear.</p>'
  '<p>Separately, and nothing to do with any claim, we keep a small courtesy fleet of our own at '
  '<b>&pound;40 a day</b>. A real figure beats a free car with conditions attached.</p>'
  '<p>If you are being offered a hire car by someone who rang you after the accident, read '
  '<a href="/credit-hire-explained">credit hire explained</a> and '
  '<a href="/third-party-capture-insurer-calling-you">third party capture</a> before you agree to '
  'anything. Those calls are not always what they appear to be.</p>'},

 {'h2': 'Croydon drivers can choose their own bodyshop',
  'html':
  '<p>Your insurer will offer their approved repairer, which for a Croydon driver can mean a site '
  'well outside the borough that you will never stand in. You are generally free to choose '
  'instead.</p>'
  '<p>Fifteen minutes down the A236 is a workshop you can get to on a Saturday morning and look at '
  'your own car in. When there is a query about a panel gap or a colour match, that is the '
  'difference between a conversation and a complaint.</p>'
  '<p>More in <a href="/right-to-choose-your-own-bodyshop">your right to choose your own '
  'bodyshop</a> and <a href="/insurer-approved-repairer-vs-independent-bodyshop">approved repairer '
  'versus independent bodyshop</a>.</p>'},

 {'h2': 'Getting to us from Croydon',
  'html':
  '<p><b>KITH Cars, Unit 1 Soho Mills, London Road, Hackbridge SM6 7HN.</b></p>'
  '<p>From central Croydon take Croydon Road (A236) west, through Mitcham and across Mitcham '
  'Common, then Carshalton Road (A237) which becomes London Road through Hackbridge. We are on '
  'the left at Soho Mills. About 4.5 miles, around fifteen minutes outside peak.</p>'
  '<p>From Purley Way, head north and pick up the A236 west rather than going through the town '
  'centre &mdash; it is quicker at almost any time of day.</p>'
  '<p>Open Monday to Friday 8am to 8pm and Saturday 8am to 5pm, so you can drop the car before '
  'work or collect it after.</p>'},
 ],
 'faq': [
  ('Someone hit my car in a Purley Way car park and left no note. Can I still claim?',
   'Possibly. Private land changes how liability is argued, not whether you can claim. The things '
   'that decide it are CCTV and the time you were there, so note the exact time and ask the retail '
   'park for footage straight away, because most systems overwrite within days.'),
  ('I had a knock involving a tram. Who is liable?',
   'That depends entirely on the facts and it is decided by the insurers and the tram operator, not '
   'by us. Photograph the position of the car relative to the rails before anything is moved, '
   'because that is the detail everything turns on.'),
  ('Do I have to use the repairer my insurer suggests?',
   'Generally no. You are usually free to choose your own bodyshop. We are not on any insurer’s '
   'panel and we are not BS10125 accredited, which is a separate thing from whether you may use us.'),
  ('How long does a Croydon claim take to get moving?',
   'The claim side is our partner’s, and it moves at the speed of the facts. The car side we '
   'control: recovery the same day where we can, stripped and estimated once it is here, and the '
   'figure in writing before any work starts.'),
  ('Will the repair be done in Croydon?',
   'No. It is done in our own bodyshop in Hackbridge, fifteen minutes away, by the people who '
   'stripped it. We do not sub-contract it out to a site you never see.'),
 ],
 'related': '<p class="kx-small">Related: <a href="/accident-repairs-croydon">accident repairs in Croydon</a> &middot; '
            '<a href="/croydon">everything we do for Croydon drivers</a> &middot; '
            '<a href="/non-fault-accident-what-to-do">what to do after a non-fault accident</a></p>',
}]
