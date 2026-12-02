import re,glob,html,sys,json
ROOT=sys.argv[1]; APPLY='--apply' in sys.argv
COMP=[
 (' at our own workshop on London Road — not a drive away, the garage in the village.',' at our own workshop on London Road.'),
 ('open 8am to 8pm Monday to Friday and 8am to 5pm on Saturday','open 8am–8pm Mon–Fri, 8am–5pm Sat'),
 ('8am to 8pm Monday to Friday and 8am to 5pm on Saturday','8am–8pm Mon–Fri, 8am–5pm Sat'),
 ('Monday to Friday','Mon–Fri'),
 (' Walk in, or book online in a couple of minutes.',' Walk in or book online.'),
 ('KITH Cars Garage and KITH Bodyworks','KITH Cars'),
 (', with OE-equivalent filters and an airbox check',' with OE-equivalent filters'),
]
def tidy_title(t,f):
    t=html.unescape(html.unescape(t)).strip()
    t=re.sub(r'\s+',' ',t)
    t=t.replace(' | KITH Cars Garage Hackbridge',' | KITH Cars').replace(' | KITH Cars Garage & Bodyworks',' | KITH Cars')
    m=re.match(r'(.+) Accident Management & Non-Fault Claims \| KITH Cars$',t)
    if m: t=f'Accident Management {m.group(1)} | KITH Cars'
    if len(t)>60:
        t=t.replace(' — ',': ',1) if ' — ' in t else t
    if len(t)>60 and ':' in t.split(' | ')[0]:
        head,_,tail=t.partition(' | '); a=head.split(':')[0]; c=f'{a} | {tail}'
        if len(c)<=60: t=c
    if len(t)>60 and t.count(' | ')==2:
        p=t.split(' | '); c=f'{p[0]} | {p[2]}'
        if len(c)<=60: t=c
    return t
MANUAL={
 'repair-delays-and-loss-of-use.html':'Repair Delays & Loss of Use Claims | KITH Cars',
 'is-it-worth-claiming-on-insurance.html':'Is It Worth Claiming on Insurance? | KITH Cars',
 'recovering-your-excess-after-a-non-fault-accident.html':'Recovering Your Excess After an Accident | KITH Cars',
 'about-us.html':'About KITH Cars | Garage & Bodyshop in Hackbridge SM6',
 'blog.html':'Car Maintenance Tips & Advice | KITH Cars Blog',
 'privacy.html':'Privacy Policy | KITH Cars, Hackbridge',
 'accident-management.html':'Accident Management South London | KITH Cars',
 'credit-hire-explained.html':'Credit Hire Explained: Your Replacement Car | KITH Cars',
 'blog-car-servicing-interval-guide.html':'How Often Should You Service Your Car? | KITH Cars',
 'blog-when-to-change-brake-pads.html':'When to Change Brake Pads: The Signs | KITH Cars',
 'blog-timing-chain-rattle-causes.html':'Timing Chain Rattle: Causes and Fixes | KITH Cars',
 'blog-dpf-warning-light-what-to-do.html':'DPF Warning Light: What To Do | KITH Cars',
 'blog-mot-failure-common-reasons.html':'Common MOT Failure Reasons in South London | KITH Cars',
 'betterment-on-an-insurance-repair.html':'Betterment on an Insurance Repair Explained | KITH Cars',
 'insurer-offered-cash-instead-of-repair.html':'Insurer Offered Cash Instead of a Repair? | KITH Cars',
 'third-party-capture-insurer-calling-you.html':"Third Party Capture: The Other Insurer Called | KITH Cars",
 'paying-for-bodywork-yourself-vs-claiming.html':'Paying for Bodywork Yourself vs Claiming | KITH Cars',
 'split-liability-explained.html':'Split Liability Explained: Both Partly at Fault | KITH Cars',
 'insurer-approved-repairer-vs-independent-bodyshop.html':'Approved Repairer vs Independent Bodyshop | KITH Cars',
 'car-paint-code-colour-match.html':'Find Your Car Paint Code & Colour Match | KITH Cars',
 'should-i-claim-or-pay-myself.html':'Claim on Insurance or Pay Yourself? | KITH Cars',
 'bad-insurance-repair-what-are-my-rights.html':'Bad Insurance Repair? Your Rights | KITH Cars',
 'hit-by-uninsured-driver.html':'Hit by an Uninsured Driver: Getting Repaired | KITH Cars',
 'lease-return-damage-charges.html':'Lease Return Damage Charges Explained | KITH Cars',
 'aluminium-body-repair.html':'Aluminium Body Panel Repair | KITH Cars',
 'supplementary-estimate-explained.html':'Supplementary Estimate: Why the Price Changed | KITH Cars',
 'compulsory-vs-voluntary-excess.html':'Compulsory vs Voluntary Excess Explained | KITH Cars',
 'respray-car-different-colour-dvla.html':'Respray a Different Colour: DVLA Rules | KITH Cars',
 'car-insurance-claims.html':'Car Insurance Claims & Bodywork Guide | KITH Cars',
 'body-panel-repairs.html':'Car Body Panel Repairs & Costs | KITH Cars',
 'parking-sensors-and-cameras-after-a-bumper-repair.html':'Parking Sensors & Cameras After Bumper Repair | KITH Cars',
 'do-i-have-to-use-my-insurers-approved-repairer.html':"Must I Use My Insurer's Approved Repairer? | KITH Cars",
 'will-a-non-fault-claim-affect-my-no-claims.html':'Does a Non-Fault Claim Affect No-Claims? | KITH Cars',
 'repairing-a-car-on-finance-or-lease.html':'Accident Repair on a Finance or Lease Car | KITH Cars',
 'is-it-worth-repairing-before-selling.html':'Repair Bodywork Before Selling a Car? | KITH Cars',
 'how-long-does-bodywork-take.html':'How Long Does Bodywork Take? | KITH Cars',
 'how-a-bodywork-insurance-claim-works-step-by-step.html':'How a Bodywork Insurance Claim Works | KITH Cars',
 'can-i-keep-my-written-off-car.html':'Can I Keep My Written-Off Car? | KITH Cars',
 'category-s-write-off.html':'Category S Write-Off Explained | KITH Cars',
 'mot-failure-reasons.html':'Why Cars Fail the MOT: Government Figures | KITH Cars',
 'mismatched-parts-after-a-repair.html':'Mismatched Parts After a Repair | KITH Cars',
}
DMAN={
 'accident-management-croydon.html':'Non-fault accident claims for Croydon CR0 drivers. We recover the car, our regulated partner handles the claim, and we repair it in Hackbridge.',
 'accident-management-norbury.html':'Non-fault accident claims for Norbury SW16 drivers, with a regulated claims partner and the repair done in our own Hackbridge bodyshop.',
 'accident-management-streatham.html':'Non-fault accident claims for Streatham SW16 drivers. Collection to our Hackbridge bodyshop and a regulated claims partner.',
 'accident-management-thornton-heath.html':'Non-fault accident claims for Thornton Heath CR7 drivers: what to do if you are hit, and repairs in our own Hackbridge bodyshop.',
 'accident-management-wallington.html':'Non-fault accident claims for Wallington SM6 drivers. Recovery, a regulated claims partner and the repair in our own bodyshop.',
 'accident-management-worcester-park.html':'Non-fault accident claims for Worcester Park KT4 drivers. We collect, our regulated partner handles the claim, and we repair in Hackbridge.',
 'accident-repairs.html':'Accident repair centre in Hackbridge SM6. Non-fault claims handled end to end, and you choose the repairer, not your insurer.',
 'major-service-rosehill.html':'Major servicing from £249 for Rosehill drivers. The service that changes plugs, fuel filter and brake fluid if they have never been done.',
 'respray-car-different-colour-dvla.html':'Colour is on the DVLA list of changes you must report. How to update the V5C, what it costs, how long it takes and what it does to value.',
 'bodywork-guides.html':'26 guides on how bodywork actually works: paint matching, sensor calibration, aluminium and electric cars, lease handback charges.',
 'van-servicing.html':'Van servicing and repairs for all makes at our Hackbridge workshop, from £182. Open 8am–8pm Mon–Fri, 8am–5pm Sat, written quote first.',
 'electric-car-body-repair.html':'High-voltage isolation, battery packs, why underside impacts matter, and why EVs get written off at damage levels a petrol car would survive.',
 'exhaust-repairs-beddington.html':'Blowing or rattling exhaust in Beddington? We inspect the whole system on a ramp and replace only the sections that have actually failed.',
 'mismatched-parts-after-a-repair.html':"When a replacement part doesn't match the rest of the car, and the Ombudsman's approach: the damaged part plus half the cost of the set.",
 'parking-sensors-and-cameras-after-a-bumper-repair.html':'Why sensors come out before a bumper is painted, how paint thickness affects them, and when a camera or radar needs recalibrating after.',
 'recovering-your-excess-after-a-non-fault-accident.html':'How to get your excess back when the accident was not your fault, how long it takes, and why it is the most commonly forgotten money in claims.',
 'what-happens-at-strip-down.html':'Why the panel comes off before the real estimate, what commonly turns up underneath, and why finding more is normal, not a warning sign.',
}
def tidy_desc(d):
    d=html.unescape(html.unescape(d)).strip(); d=re.sub(r'\s+',' ',d)
    for a,b in COMP:
        if len(d)>155: d=d.replace(a,b)
    if len(d)>155:
        sents=re.split(r'(?<=[.!?])\s+',d)
        while len(' '.join(sents))>155 and len(sents)>1 and len(' '.join(sents[:-1]))>=70: sents=sents[:-1]
        d=' '.join(sents)
    if len(d)>155:
        cut=d[:155]; i=max(cut.rfind(', '),cut.rfind(' — '),cut.rfind('; '))
        if i>=90: d=cut[:i].rstrip(' ,;—')+'.'
    return d
def esc(s): return html.escape(s,quote=True)
rep=[];bad=[]
for f in sorted(glob.glob(ROOT+'/*.html')):
    name=f.split('/')[-1]
    if name.startswith('google'): continue
    s=open(f,encoding='utf-8',errors='ignore').read(); o=s
    t=re.search(r'<title>(.*?)</title>',s,re.S)
    if t:
        vis=html.unescape(t.group(1)).strip(); raw=t.group(1)
        if len(vis)>60 or '&amp;amp;' in raw:
            nt=MANUAL.get(name) or tidy_title(raw,name)
            if len(nt)>60: bad.append(('T',name,nt))
            # sync og:title / twitter:title if they equal old title
            s=s.replace(t.group(0),'<title>'+esc(nt)+'</title>',1)
            for prop in ('og:title','twitter:title'):
                s=re.sub(r'(<meta\s+(?:property|name)="%s"\s+content=")(.*?)(")'%prop, lambda m:m.group(1)+esc(nt)+m.group(3) if html.unescape(html.unescape(m.group(2))).strip()==html.unescape(html.unescape(raw)).strip() else m.group(0), s)
            rep.append(('T',name,vis,nt))
    d=re.search(r'(<meta\s+name="description"\s+content=")(.*?)(")',s,re.S)
    if d:
        vis=html.unescape(d.group(2)).strip()
        if len(vis)>155:
            nd=DMAN.get(name) or tidy_desc(d.group(2))
            if len(nd)>155: bad.append(('D',name,nd))
            s=s.replace(d.group(0),d.group(1)+esc(nd)+d.group(3),1)
            for prop in ('og:description','twitter:description'):
                s=re.sub(r'(<meta\s+(?:property|name)="%s"\s+content=")(.*?)(")'%prop, lambda m:m.group(1)+esc(nd)+m.group(3) if html.unescape(m.group(2)).strip()==vis else m.group(0), s)
            rep.append(('D',name,vis,nd))
    if APPLY and s!=o: open(f,'w',encoding='utf-8').write(s)
json.dump(rep,open('/home/claude/work/changes.json','w'),indent=1,ensure_ascii=False)
print(len([r for r in rep if r[0]=='T']),'titles',len([r for r in rep if r[0]=='D']),'descs; still too long:',len(bad))
for b in bad: print(b)
