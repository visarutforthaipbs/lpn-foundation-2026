#!/usr/bin/env python3
"""Humanizer pass on the hand-written site copy (2026-11-17).

Each edit is (file, old, new). Every `old` must occur exactly once. When an English string changes, the same key
is renamed in src/i18n/drafts/{my,km,lo}.json so the Burmese/Khmer/Lao drafts keep their translation (edits keep the
meaning; they only remove AI-writing patterns: em-dash asides, rule-of-three slogans, Title Case, puffery,
"drive/empower"-style verbs, unverifiable claims).
Run: /usr/bin/python3 scripts/_humanize_copy_20261117.py [--dry]
"""
import json, sys, re

P = "src/app/(frontend)/[locale]/"
E = [
    # ---------------- home
    (P + "page.tsx", "'เครือข่ายแรงงานร่วมขับเคลื่อน', 'Worker-Led Community Networks'", "'เครือข่ายผู้นำแรงงาน', 'Worker-led networks'"),
    (P + "page.tsx", "'พลังของแรงงานข้ามชาติในการรวมกลุ่มและพึ่งพาตนเอง', 'Migrant Workers Organizing for Collective Strength'", "'แรงงานข้ามชาติรวมกลุ่มดูแลกันเอง', 'Migrant workers who organise and look after each other'"),
    (P + "page.tsx", "'LPN ทำงานเคียงข้างเครือข่ายผู้นำแรงงาน 5 กลุ่ม เพื่อส่งต่อข้อมูล คุ้มครองสิทธิ และสร้างความเข้มแข็งจากภายในชุมชน', 'LPN works alongside five organized migrant leadership groups to share verified information, monitor conditions, and build community resilience.'",
     "'LPN ทำงานกับกลุ่มผู้นำแรงงาน 5 กลุ่ม พวกเขาส่งข่าวที่ตรวจสอบแล้วต่อในชุมชน คอยดูสภาพการทำงาน และช่วยกันเมื่อมีคนเดือดร้อน', 'LPN works with five migrant leaders’ groups. They pass on checked information, keep an eye on working conditions, and step in when someone needs help.'"),
    (P + "page.tsx", "'Share rights knowledge and identify recurring systemic barriers.'", "'Share rights knowledge and notice the problems that keep coming back.'"),
    # ---------------- about
    (P + "about/page.tsx", "'Direct response, community knowledge, and system change reinforce each other — without implying every case creates policy change.'",
     "'Helping people, teaching rights, and pushing for better rules support each other. Not every case changes policy, and we do not claim it does.'"),
    (P + "about/page.tsx", "'งานช่วยเหลือโดยตรง ความรู้ชุมชน และการเปลี่ยนแปลงเชิงระบบ เสริมกัน โดยไม่อ้างว่าทุกกรณีนำไปสู่การเปลี่ยนแปลงนโยบาย'",
     "'การช่วยคน การให้ความรู้ และการผลักดันกติกาที่ดีขึ้น ช่วยหนุนกันและกัน แต่ไม่ใช่ทุกกรณีจะเปลี่ยนนโยบายได้ และเราไม่อ้างเช่นนั้น'"),
    (P + "about/page.tsx", "'หนึ่งทฤษฎีการเปลี่ยนแปลงที่เชื่อมกัน'", "'งานแต่ละด้านเชื่อมกัน'"),
    (P + "about/page.tsx", "'One connected theory of change'", "'The work connects'"),
    (P + "about/page.tsx", "'Local language is part of service'", "'Language is part of the help'"),
    (P + "about/page.tsx", "'ภาษาท้องถิ่นคือส่วนหนึ่งของบริการ'", "'ภาษาเป็นส่วนหนึ่งของการช่วยเหลือ'"),
    (P + "about/page.tsx", "ร่วมกับสื่อมวลชน IOM และรัฐบาลอินโดนีเซีย — ช่วยเหลือลูกเรือกว่า 2,000 คน", "ร่วมกับสื่อมวลชน IOM และรัฐบาลอินโดนีเซีย ลูกเรือกว่า 2,000 คนได้กลับบ้าน"),
    (P + "about/page.tsx", "'Rescue operations for fishers stranded on Indonesian islands, with journalists, IOM, and the Indonesian government — more than 2,000 fishers brought to safety.'",
     "'Rescue operations for fishers stranded on Indonesian islands, with journalists, IOM, and the Indonesian government. More than 2,000 fishers got home.'"),
    (P + "about/page.tsx", "การผลักดันนโยบาย — โดยมีสิทธิของแรงงานข้ามชาติเป็นศูนย์กลาง", "การผลักดันนโยบาย ทุกงานเริ่มจากสิทธิของแรงงานข้ามชาติ"),
    (P + "about/page.tsx", "'LPN’s work spans direct casework, education and youth, worker voice, research, and advocacy — with migrant workers’ rights at the centre.'",
     "'LPN’s work covers casework, education and youth, worker voice, research, and advocacy. All of it starts from migrant workers’ rights.'"),
    (P + "about/page.tsx", "งานรณรงค์ด้านสิทธิแรงงานประมงในระดับภูมิภาค — เรื่องราวของเธอถูกถ่ายทอดในภาพยนตร์สารคดี Ghost Fleet", "งานรณรงค์ด้านสิทธิแรงงานประมงในระดับภูมิภาค เรื่องของเธออยู่ในภาพยนตร์สารคดี Ghost Fleet"),
    (P + "about/page.tsx", "Leads LPN’s assistance work and regional advocacy for fishers’ rights — featured in the award-winning documentary film Ghost Fleet.",
     "Leads LPN’s assistance work and regional advocacy for fishers’ rights. Her work is shown in the documentary Ghost Fleet."),
    (P + "about/page.tsx", "'เราช่วยให้แรงงานและครอบครัวเข้าถึงการคุ้มครองในวันนี้ และสร้างระบบที่ปลอดภัยขึ้นในวันหน้า — ด้วยงานช่วยเหลือรายกรณีที่ไว้ใจได้ ควบคู่กับการศึกษา เสียงแรงงาน งานวิจัย และการผลักดันนโยบาย'",
     "'เราช่วยแรงงานและครอบครัวเมื่อมีปัญหาวันนี้ และทำงานให้ระบบปลอดภัยขึ้นในวันหน้า ทั้งช่วยรายกรณีหลายภาษา ให้ความรู้ ฟังเสียงแรงงาน ทำวิจัย และผลักดันนโยบาย'"),
    (P + "about/page.tsx", "'We help workers and families access protection today and build safer systems for tomorrow — combining trusted, multilingual case support with education, worker voice, field research, and advocacy.'",
     "'We help workers and families when they have a problem today, and work to make the system safer tomorrow: casework in several languages, rights education, worker voice, field research, and advocacy.'"),
    (P + "about/page.tsx", "'ความมั่นคง ความเป็นมนุษย์ และความรับผิดชอบ', 'Steady, humane, and competent.'", "'หลักที่เรายึดในการทำงาน', 'How we work.'"),
    (P + "about/page.tsx", "'ความกล้าหาญในการช่วยเหลือกลางทะเลเป็นส่วนสำคัญของประวัติศาสตร์เรา — และเป็นเพียงส่วนหนึ่งของงานทั้งหมด'", "'การช่วยลูกเรือกลางทะเลเป็นส่วนสำคัญของประวัติเรา แต่เป็นเพียงส่วนหนึ่งของงานทั้งหมด'"),
    (P + "about/page.tsx", "'Courageous rescues at sea are an important part of our history — and one part of the whole.'", "'Rescues at sea are an important part of our history, but only one part of the work.'"),
    (P + "about/page.tsx", "'เครือข่ายแรงงานร่วมขับเคลื่อน', 'Worker-Led Community Networks'", "'เครือข่ายผู้นำแรงงาน', 'Worker-led networks'"),
    (P + "about/page.tsx", "'องค์กรผู้นำแรงงานที่เป็นพลังหลักในชุมชน', 'Migrant Leadership Groups Working Alongside LPN'", "'กลุ่มผู้นำแรงงานที่ทำงานกับ LPN', 'Migrant leaders’ groups working with LPN'"),
    (P + "about/page.tsx", "'LPN ทำงานร่วมกับ 5 เครือข่ายผู้นำแรงงานข้ามชาติ เพื่อส่งเสริมการพึ่งพาตนเอง การเฝ้าระวัง และการช่วยเหลือซึ่งกันและกัน', 'LPN works alongside five organized migrant leadership groups to build collective voice, monitor rights, and provide community mutual aid.'",
     "'LPN ทำงานกับกลุ่มผู้นำแรงงานข้ามชาติ 5 กลุ่ม แต่ละกลุ่มดูแลคนในชุมชนของตัวเอง คอยดูว่าใครถูกละเมิดสิทธิ และช่วยกันเมื่อมีคนเดือดร้อน', 'LPN works with five migrant leaders’ groups. Each looks after its own community, watches for rights abuses, and helps when someone is in trouble.'"),
    (P + "about/page.tsx", "'สองเส้นทางมีความสำคัญเท่าเทียมกัน — เลือกเส้นทางที่ตรงกับคุณ', 'Two equally important paths — choose the one that fits you.'", "'เลือกทางที่ตรงกับคุณ', 'Pick the one that fits you.'"),
    (P + "about/page.tsx", "'LPN คือองค์กรแนวหน้าด้านสิทธิแรงงานข้ามชาติในประเทศไทย ช่วยเหลือให้คนเข้าถึงการคุ้มครองวันนี้ และสร้างระบบที่ปลอดภัยขึ้นในวันหน้า'", "'LPN ทำงานด้านสิทธิแรงงานข้ามชาติในประเทศไทยมาตั้งแต่ปี 2547 ช่วยคนที่มีปัญหาวันนี้ และทำงานให้ระบบปลอดภัยขึ้นในวันหน้า'"),
    (P + "about/page.tsx", "'LPN is a frontline migrant-rights organisation in Thailand that helps people access protection today and builds safer systems for tomorrow.'", "'LPN has worked on migrant workers’ rights in Thailand since 2004, helping people with problems today and working to make the system safer tomorrow.'"),
    # ---------------- team
    (P + "team/page.tsx", "'มีบทบาทสำคัญในการกู้ภัยลูกเรือประมงกว่า 2,000 คนจากอินโดนีเซีย", "'ร่วมช่วยลูกเรือประมงกว่า 2,000 คนกลับจากอินโดนีเซีย"),
    (P + "team/page.tsx", "'Central to the rescue of 2,000+ fishers trafficked to Indonesia.", "'Helped bring home more than 2,000 fishers trafficked to Indonesia."),
    (P + "team/page.tsx", "His evidence-driven advocacy directly shaped the 2008 amendment", "His casework evidence helped shape the 2008 amendment"),
    (P + "team/page.tsx", "'นักกิจกรรม นักสังคมสงเคราะห์ และอดีตแรงงานที่ปฏิเสธจะยอมแพ้'", "'นักกิจกรรม นักสังคมสงเคราะห์ และอดีตแรงงาน'"),
    (P + "team/page.tsx", "'Activists, social workers, and former workers who refuse to look away.'", "'Activists, social workers, and former workers.'"),
    (P + "team/page.tsx", "'เครือข่ายของเราเป็นทั้งหน่วยกู้ภัย หน่วยกฎหมาย ครู และผู้นำชุมชน รวมพลังกันเพื่อหยุดวงจรการแสวงหาประโยชน์จากแรงงาน'", "'ในทีมมีทั้งคนลงพื้นที่ช่วยเหลือ คนดูเรื่องกฎหมาย ครู และผู้นำชุมชน ทุกคนทำงานเพื่อให้แรงงานไม่ถูกเอาเปรียบ'"),
    (P + "team/page.tsx", "'Our network is at once rescue team, legal aid, teachers, and community leaders — joined in the work of breaking labour exploitation.'", "'The team includes field responders, legal aid staff, teachers, and community leaders, all working to stop workers being exploited.'"),
    (P + "team/page.tsx", "'ยังไม่มีข้อมูลทีมงานในระบบ — โปรดเพิ่มข้อมูลในแผงควบคุม'", "'ยังไม่มีข้อมูลทีมงานในระบบ เพิ่มได้ในหลังบ้าน'"),
    (P + "team/page.tsx", "'No team members yet — add them from the admin panel.'", "'No team members yet. Add them in the admin.'"),
    (P + "team/page.tsx", "'Volunteer, intern, or partner — we welcome anyone ready to stand with workers.'", "'Volunteers, interns, and partner organisations are welcome.'"),
    (P + "team/page.tsx", "'ทั้งบทบาทอาสาสมัคร นักศึกษาฝึกงาน หรือพันธมิตรองค์กร เราต้อนรับคนที่พร้อมยืนข้างแรงงาน'", "'เรารับอาสาสมัคร นักศึกษาฝึกงาน และองค์กรที่อยากทำงานร่วมกัน'"),
    # ---------------- projects
    (P + "projects/page.tsx", "'การเปลี่ยนแปลงที่ยั่งยืนเกิดจากการทำงานร่วมกัน'", "'งานนี้ทำคนเดียวไม่ได้'"),
    (P + "projects/page.tsx", "'Lasting change is built in coalition.'", "'We do not do this work alone.'"),
    (P + "projects/page.tsx", "เพื่อขับเคลื่อนงานต้านการค้ามนุษย์และพัฒนาสิทธิแรงงานในไทย", "ในงานต้านการค้ามนุษย์และสิทธิแรงงานในไทย"),
    (P + "projects/page.tsx", "to drive anti-trafficking action and improve labour rights in Thailand.", "on anti-trafficking and labour rights in Thailand."),
    (P + "projects/page.tsx", "eyebrow={tx(locale, 'ประเด็นที่เราขับเคลื่อน', 'Areas of focus')}", "eyebrow={tx(locale, 'ประเด็นที่เราทำงาน', 'Areas of focus')}"),
    (P + "projects/page.tsx", "title={tx(locale, 'ประเด็นที่เราขับเคลื่อน', 'Priority issues we drive')}", "title={tx(locale, 'เรื่องที่ LPN ทำงานอยู่', 'What we work on')}"),
    (P + "projects/page.tsx", "'Defend and expand the rights of migrant workers — both onshore and at sea.'", "'Protect migrant workers’ rights on land and at sea.'"),
    (P + "projects/page.tsx", "'Psychosocial healing, safe shelters, and dignified reintegration with families and communities.'", "'Counselling, safe shelter, and support to return home to family and community.'"),
    (P + "projects/page.tsx", "'LPN projects, partners, funders, and collaborative initiatives advancing labour rights.'", "'LPN projects, partners, and funders working on labour rights.'"),
    # ---------------- services
    (P + "services/page.tsx", "'How LPN works in practice — rescue, legal aid, rights education, and community protection.'", "'How LPN helps: rescue, legal aid, rights education, and community protection.'"),
    (P + "services/page.tsx", "'จากสายโทรศัพท์สู่ชีวิตที่มีศักดิ์ศรี'", "'จากโทรศัพท์หนึ่งสาย ถึงการกลับไปใช้ชีวิตได้'"),
    (P + "services/page.tsx", "'From a phone call to a life restored.'", "'From the first call to getting life back on track.'"),
    (P + "services/page.tsx", "'Field team mobilises and coordinates with authorities.'", "'The field team goes to the area and works with the authorities.'"),
    # ---------------- our-work
    (P + "our-work/page.tsx", "'การขับเคลื่อนเชิงนโยบายและความร่วมมือเพื่อสิทธิแรงงาน'", "'งานนโยบายและงานร่วมกับพันธมิตรด้านสิทธิแรงงาน'"),
    (P + "our-work/page.tsx", "'Policy advocacy and multi-stakeholder partnership'", "'Policy work with partners'"),
    # ---------------- blog
    (P + "blog/page.tsx", "'งานของเราขับเคลื่อนด้วยผู้สนับสนุน'", "'งานนี้เดินต่อได้เพราะผู้สนับสนุน'"),
    (P + "blog/page.tsx", "'Our reporting is reader-funded.'", "'Supporters keep this work going.'"),
    (P + "blog/page.tsx", "'Your support keeps our field team reporting and bringing worker voices into public view.'", "'Your support helps our field team travel, report, and share workers’ stories.'"),
    # ---------------- donate
    (P + "donate/page.tsx", "'One mission. Three connected strands.'", "'One gift supports three kinds of work.'"),
    # ---------------- contact (LPN's own Wix copy: typo fixes only)
    (P + "contact/page.tsx", "message us on facebook. For less urgent inquires, please use email.", "message us on Facebook. For less urgent enquiries, please use email."),
    (P + "contact/page.tsx", "ผ่านทางโทรศัพท์หรือส่งข้อความถึงเราบน Facebook", "ทางโทรศัพท์หรือส่งข้อความถึงเราใน Facebook"),
    (P + "contact/page.tsx", "การทำงานส่วนใหญ่ของเรา มักจะอยู่ในพื้นที่ซึ่งอาจจะทำให้ล้าช้าในการตอบกลับอยู่บ้าง", "ทีมเรามักลงพื้นที่ จึงอาจตอบกลับช้าไปบ้าง"),
    (P + "contact/page.tsx", "get information on labor laws or government registration process, get in touch directly.", "get information on labour law or the government registration process, contact us directly."),
    (P + "contact/page.tsx", "or request attendance in conferences or panel discussions, please contact us by email", "or invite us to speak at a conference or panel, please email us"),
]
MSG = [  # (file, dotted key, new)
    ("messages/th.json", "quickExit.aria", "ออกทันที: ปิดหน้านี้และไปที่ Google"),
    ("messages/en.json", "quickExit.aria", "Quick exit: leave this page and go to Google"),
    ("messages/th.json", "helpForm.success.title", "จดรหัสนี้ไว้ ใช้ดูความคืบหน้า"),
    ("messages/en.json", "helpForm.success.title", "Write this code down. You need it to follow your case."),
    ("messages/en.json", "helpForm.errors.textRequired", "Please tell us what happened. One sentence is enough."),
    ("messages/th.json", "helpForm.privacy.reviewNote", "ข้อความฉบับร่าง รอ LPN ตรวจทาน (consent {version})"),
    ("messages/en.json", "helpForm.privacy.reviewNote", "Draft wording, pending LPN review (consent {version})"),
]
EN_LIT = re.compile(r"'((?:[^'\\]|\\.)*)'")


def main(dry):
    texts, rekeys = {}, []
    for f, old, new, *mode in E:
        s = texts.setdefault(f, open(f).read())
        n = s.count(old)
        if n != 1 and not (mode and n > 1):
            raise SystemExit(f"{f}: expected 1 match, got {n}: {old[:70]}")
        texts[f] = s.replace(old, new) if mode else s.replace(old, new, 1)
        o, w = EN_LIT.findall(old), EN_LIT.findall(new)
        if len(o) == len(w):
            rekeys += [(a, b) for a, b in zip(o, w) if a != b and not re.search(r"[\u0E00-\u0E7F]", a)]
        elif not re.search(r"[\u0E00-\u0E7F]", old):  # bare fragment of an English literal
            rekeys.append((old, new))
    moved = 0
    drafts = {}
    for lang in ("my", "km", "lo"):
        p = f"src/i18n/drafts/{lang}.json"
        d = json.load(open(p))
        for a, b in rekeys:
            for k in [k for k in d if a in k]:
                d[k.replace(a, b)] = d.pop(k)
                moved += 1
        drafts[p] = d
    for f, key, new in MSG:
        d = drafts.get(f) or json.load(open(f))
        node = d
        *path, last = key.split(".")
        for k in path:
            node = node[k]
        assert isinstance(node[last], str), key
        node[last] = new
        drafts[f] = d
    print(f"{len(E)} code edits in {len(texts)} files, {len(MSG)} message edits, {moved} draft keys re-keyed")
    if dry:
        return
    for f, s in texts.items():
        open(f, "w").write(s)
    for f, d in drafts.items():
        open(f, "w").write(json.dumps(d, ensure_ascii=False, indent=1 if "/drafts/" in f else 2) + "\n")


if __name__ == "__main__":
    main("--dry" in sys.argv)
