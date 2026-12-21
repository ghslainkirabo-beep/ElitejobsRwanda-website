// My Elite — the signed-in world of Elite Jobs Rwanda.
// Signed in = you live here: your own top bar, five tabs (Today · For me · Journey · Alerts · Me), none of the public pages.
// Uses the helpers app.js shares on window.EJ (lang, $, $$, esc, buzz, acApi, acCache, store…). Every number shown comes from real records.
/* global EJ */
const { $, $$, esc, buzz, acApi, acCache } = window.EJ, EJ = window.EJ;
const ME_T = {
  en: {
    today: 'Today', 'for-me': 'For me', journey: 'Journey', alerts: 'Alerts', me: 'Me',
    menu: 'Account menu', signout: 'Sign out', lang: 'Language', theme: 'Light or dark', bell: 'Alerts', unread: '{n} new',
    loading: 'Getting your space ready…', offline: 'You are offline. This is what we last saw; it refreshes when you are back.',
    brand: 'My Elite', since: 'Member since {d}',
    hello_m: 'Good morning, {n}', hello_a: 'Good afternoon, {n}', hello_e: 'Good evening, {n}',
    new_1: '1 new job fits you since your last visit', new_n: '{n} new jobs fit you since your last visit', new_0: 'No new jobs since your last visit. They appear here the moment they open.', new_first: 'Welcome. Jobs that fit you will be counted here each time you come back.',
    see_jobs: 'See jobs for me', work_h: 'Tell us the work you want', work_p: 'Choose your work once. From then on only jobs that fit you appear here, in Rwanda and abroad.', work_go: 'Choose my work',
    ready: 'Your profile is {n}% ready', ready_done: 'Your profile is complete', next_go: 'Do it now',
    nx_phone: 'Add your phone number', nx_fields: 'Choose your work', nx_district: 'Say where you live', nx_shift: 'Say when you can work', nx_start: 'Say when you can start', nx_exp: 'Add your experience', nx_edu: 'Add your education', nx_langs: 'Add the languages you speak', nx_email: 'Add your email, for password help', nx_cv: 'Add your CV — employers ask for it first',
    latest: 'Your latest application', no_apps: 'No application yet. When you apply, you follow it here.', s0: 'Sent', s1: 'Call', s2: 'Interview', s3: 'Result', s4: 'Placed', closed: 'Closed',
    abroad_h: 'Your Abroad plan', abroad_go: 'See jobs abroad',
    fm_h: 'Jobs that fit you', fm_p: 'Open now, chosen from the work you picked.', fm_none: 'Nothing fits right now. New jobs appear here first.',
    f_all: 'All', f_rw: 'In Rwanda', f_ab: 'Abroad', f_saved: 'Saved', saved_none: 'No saved jobs yet. Tap the heart on a job to keep it here.',
    why_role: 'Your work: {r}', why_field: 'In your field', why_near: 'Near you', chk_cv: 'Add your CV', urgent: 'Urgent', open: 'See and apply',
    j_h: 'Your journey', j_p: 'Every application you sent, and where it is now. Our team updates each step.', j_none: 'Nothing sent yet. Applications you send appear here, and move as our team works on them.', j_find: 'Find jobs for me',
    j_sent: 'Sent {d}', j_upd: 'Our team updated it {d}', j_win: 'You got the job. Congratulations!', k_urgent: 'Urgent job', k_abroad: 'Job abroad', k_open: 'Open job', k_ask: 'Abroad request', k_course: 'Course', d_back: 'Back to my applications', d_contact: 'Your contact', d_applied: 'Applied', d_last: 'Last update', d_ref: 'Reference', d_status: 'Status', d_over: 'Overview', d_time: 'Timeline', d_docs: 'Documents', d_app: 'Application', d_prog: 'In progress', d_done: 'Closed', d_pct: '{n}% completed', d_s1: '1. Applied', d_s2: '2. Review', d_s3: '3. Interview', d_s4: '4. Offer', d_sent: 'Application sent', d_cv: 'CV received', d_addcv: 'Add your CV', d_result: 'Result', d_seeres: 'See result', d_pend: 'Pending', d_ready: 'Ready', d_doc: 'Document', d_up: 'Uploaded', d_chk: 'Checked by Elite Jobs', d_cvname: 'Curriculum vitae', d_manage: 'Manage', d_more: 'Attach more documents', d_browse: 'Browse file', d_pdf: 'We accept PDFs under 10MB.', d_go: 'Go to documents', d_open: 'Open', d_inprog: 'In progress', d_ints: 'Interviews', d_offers: 'Offers', d_yes: 'Yes', d_no: 'Not yet', cy_submitted: 'Submitted', cy_reviewing: 'Reviewing', cy_shortlisted: 'Shortlisted', cy_interview: 'Interview', cy_offered: 'Offered', cy_hired: 'Hired', cy_rejected: 'Rejected', cy_withdrawn: 'Withdrawn', cy_all: 'All', cy_wd: 'Withdraw', cy_wd_sure: 'Withdraw this application? Our team will stop working on it.', cy_wd_sent: 'You withdrew this application.', cy_ap: 'Ask us to look again', cy_ap_ph: 'Why should we look again? (experience, a mistake, new documents…)', cy_ap_send: 'Send my appeal', cy_ap_sent: 'Your appeal is sent. Our team will answer here.', cy_ap_ok: 'Your appeal was accepted: we are reviewing your application again.', cy_ap_kept: 'We looked again and kept the decision.', cy_res: 'Your interview result', cy_cancel: 'Cancel', c0: 'Registered', c1: 'Called', c2: 'Enrolled', c_noans: 'We tried to call you. Keep your phone on, we will call again.', c_no: 'Not this time. You can register for another course.', c_notify: 'We will tell you when a course opens.', tc_h: 'Learn a skill', tc_n: 'courses open for registration', tc_1: 'course open for registration', tc_go: 'See courses',
    a_h: 'Alerts', a_p: 'Only what changed for you. Nothing else.', a_none: 'All caught up. New jobs that fit you and news on your applications appear here.', a_read: 'Mark all as read',
    a_job: 'New job for you: {t}', a_step: '{t}: {s}', a_plan: 'Your plan ends {d}', a_set: 'What to tell me', al_new: 'New jobs that fit me', al_step: 'News on my applications', al_plan: 'My plan ending', al_mail: 'Also by email', soon: 'Coming soon',
    m_h: 'Me', m_edit: 'Edit my profile', m_work: 'My work', m_fields: 'Fields (up to 3)', m_roles: 'Jobs I would do (up to 8)', m_roles_none: 'Choose a field first.', m_where: 'Where and when', m_district: 'Where I live', m_shift: 'When I can work', m_start: 'When I can start',
    m_about: 'About me', m_exp: 'Work experience', m_edu: 'Education', m_langs: 'Languages I speak', m_contact: 'Contact', m_email: 'Email (optional, for password help)', tr_h: 'Hiring this week', tr_all: 'new jobs on Elite Jobs in the last 7 days', tr_mine: '{n} of them fit your work', tr_top: 'Most new jobs: {p} ({n})', bd_h: 'Checked by Elite Jobs', bd_p: 'Our office checked these with your agreement. Employers see them on your shortlist.', BD: { id: 'National ID seen', refs: 'References called', licence: 'Driving licence checked', diploma: 'Diploma checked', health: 'Health certificate seen', placed: 'Placed by Elite Jobs' }, rt_h: 'How is your employer?', rt_p: 'Private: only our office sees it. It helps us choose good employers.', rt_ok: 'Thank you — saved', m_phone: 'Phone number', m_name: 'Full name', m_abroad: 'Countries I would work in (up to 5)',
    m_save: 'Save', m_saved: 'Saved', m_cancel: 'Close', m_cv: 'My CV', m_cv_none: 'No CV yet. Employers ask for it first.', m_cv_see: 'See my CV', m_cv_up: 'Upload a new CV', m_cv_ok: 'Your CV is saved.',
    m_plan: 'My plan', m_left: '{n} applications left', m_unl: 'Unlimited applications', m_free: '{n} free applications for everyone', m_until: 'until {d}', m_noplan: 'Applying is free.',
    m_saved_h: 'Saved jobs', m_saved_n: '{n} saved', m_saved_go: 'See saved jobs', m_priv: 'Privacy', m_priv_p: 'Your data is yours. See it, take it, or delete it — Rwanda’s data law (58/2021).', m_dl: 'Download my data', m_del: 'Delete my account', m_del_p: 'This removes your account, profile, CV and the list of your applications. It cannot be undone.', m_del_pw: 'Your password', m_del_go: 'Delete for good',
    m_set: 'Settings', m_vib: 'Vibration', m_about_h: 'About Elite Jobs', m_out_all: 'Sign out everywhere', m_out_all_p: 'Every phone and computer signed in to your account.',
    D: { gasabo: 'Gasabo', kicukiro: 'Kicukiro', nyarugenge: 'Nyarugenge', other: 'Outside Kigali' }, S: { day: 'Day', night: 'Night', any: 'Day or night' }, ST: { now: 'Now', w2: 'In 2 weeks', m1: 'In a month' },
    E: { none: 'None yet', y1: 'Under 1 year', y3: '1 to 3 years', y4: 'More than 3 years' }, ED: { pri: 'Primary', sec: 'Secondary', tvet: 'TVET / certificate', dip: 'Diploma', deg: 'Degree' }, L: { rw: 'Kinyarwanda', en: 'English', fr: 'French', sw: 'Kiswahili' },
    pg: { '/employers/': 'For employers', '/guides/': 'Guides', '/careers/': 'Careers', '/contact/': 'Contact', '/privacy/': 'Privacy', '/terms/': 'Terms' }, ask_h: 'Tell us where you want to work', ask_p: 'We call you the moment a job opens there.', ask_c: 'Country', ask_w: 'The work you do', ask_go: 'Send', ask_ok: 'Sent. It is in your Journey, and we will call you when a job opens there.'
  },
  rw: {
    today: 'Uyu munsi', 'for-me': 'Ibinkwiye', journey: 'Urugendo', alerts: 'Imenyesha', me: 'Njye',
    menu: 'Ibikubiyemo bya konti', signout: 'Sohoka', lang: 'Ururimi', theme: 'Urumuri cyangwa umwijima', bell: 'Imenyesha', unread: '{n} bishya',
    loading: 'Turimo gutegura umwanya wawe…', offline: 'Nta murandasi ufite. Ibi ni ibyo twabonye ubushize; biravugururwa nugaruka.',
    brand: 'My Elite', since: 'Umunyamuryango kuva {d}',
    hello_m: 'Mwaramutse, {n}', hello_a: 'Mwiriwe, {n}', hello_e: 'Mwiriwe, {n}',
    new_1: 'Akazi 1 gashya kagukwiye kuva uheruka hano', new_n: 'Akazi {n} gashya kagukwiye kuva uheruka hano', new_0: 'Nta kazi gashya kuva uheruka hano. Kazagaragara hano kakimara gufungura.', new_first: 'Murakaza neza. Buri uko ugarutse, tuzabara hano akazi gashya kagukwiye.',
    see_jobs: 'Reba akazi kanjye', work_h: 'Tubwire akazi ushaka', work_p: 'Hitamo akazi rimwe. Kuva ubwo, akazi kagukwiye gusa ni ko kazagaragara hano, mu Rwanda no mu mahanga.', work_go: 'Hitamo akazi kanjye',
    ready: 'Umwirondoro wawe wuzuye ku {n}%', ready_done: 'Umwirondoro wawe wuzuye', next_go: 'Bikore ubu',
    nx_phone: 'Ongeraho nimero ya telefoni', nx_fields: 'Hitamo akazi kawe', nx_district: 'Vuga aho utuye', nx_shift: 'Vuga igihe ushobora gukora', nx_start: 'Vuga igihe ushobora gutangira', nx_exp: 'Ongeraho uburambe bwawe', nx_edu: 'Ongeraho amashuri wize', nx_langs: 'Ongeraho indimi uvuga', nx_email: 'Ongeraho email yawe, igufasha ku ijambo ry’ibanga', nx_cv: 'Ongeraho CV yawe — abakoresha bayibanza kuyibaza',
    latest: 'Ubusabe bwawe buheruka', no_apps: 'Nta busabe uratanga. Nusaba akazi, uzabukurikirana hano.', s0: 'Byoherejwe', s1: 'Guhamagarwa', s2: 'Ikiganiro', s3: 'Igisubizo', s4: 'Wabonye akazi', closed: 'Byarangiye',
    abroad_h: 'Gahunda yawe yo mu mahanga', abroad_go: 'Reba akazi ko mu mahanga',
    fm_h: 'Akazi kagukwiye', fm_p: 'Kafunguye ubu, gahuye n’akazi wahisemo.', fm_none: 'Nta kazi kagukwiye ubu. Akazi gashya kagaragara hano mbere.',
    f_all: 'Byose', f_rw: 'Mu Rwanda', f_ab: 'Mu mahanga', f_saved: 'Byabitswe', saved_none: 'Nta kazi urabika. Kanda umutima ku kazi kugira ngo kagume hano.',
    why_role: 'Akazi kawe: {r}', why_field: 'Mu cyiciro cyawe', why_near: 'Hafi yawe', chk_cv: 'Ongeraho CV', urgent: 'Byihutirwa', open: 'Reba kandi usabe',
    j_h: 'Urugendo rwawe', j_p: 'Ubusabe bwose wohereje, n’aho bugeze ubu. Ikipe yacu ivugurura buri ntambwe.', j_none: 'Nta cyo uroherereza. Ubusabe wohereje buzagaragara hano, bugende uko ikipe yacu ibukoraho.', j_find: 'Shaka akazi kanjye',
    j_sent: 'Byoherejwe {d}', j_upd: 'Ikipe yacu yabuvuguruye {d}', j_win: 'Wabonye akazi. Turakwishimiye!', k_urgent: 'Akazi kihutirwa', k_abroad: 'Akazi ko mu mahanga', k_open: 'Akazi gafunguye', k_ask: 'Icyifuzo cyo mu mahanga', k_course: 'Isomo', d_back: 'Subira ku masaba yanjye', d_contact: 'Aho tukubona', d_applied: 'Wasabye', d_last: 'Byavuguruwe', d_ref: 'Nimero', d_status: 'Aho bigeze', d_over: 'Incamake', d_time: 'Uko byagenze', d_docs: 'Impapuro', d_app: 'Isaba', d_prog: 'Birakomeje', d_done: 'Byarangiye', d_pct: '{n}% byarangiye', d_s1: '1. Wasabye', d_s2: '2. Isuzuma', d_s3: '3. Ikizamini', d_s4: '4. Akazi', d_sent: 'Isaba ryoherejwe', d_cv: 'CV yakiriwe', d_addcv: 'Shyiraho CV yawe', d_result: 'Amanota', d_seeres: 'Reba amanota', d_pend: 'Birategereje', d_ready: 'Biteguye', d_doc: 'Urupapuro', d_up: 'Rwashyizweho', d_chk: 'Byagenzuwe na Elite Jobs', d_cvname: 'CV', d_manage: 'Hindura', d_more: 'Ongeraho izindi mpapuro', d_browse: 'Hitamo dosiye', d_pdf: 'Twakira PDF iri munsi ya 10MB.', d_go: 'Jya ku mpapuro', d_open: 'Fungura', d_inprog: 'Birakomeje', d_ints: 'Ibizamini', d_offers: 'Akazi wahawe', d_yes: 'Yego', d_no: 'Ntibiraba', cy_submitted: 'Yoherejwe', cy_reviewing: 'Irasuzumwa', cy_shortlisted: 'Watoranyijwe', cy_interview: 'Ikizamini', cy_offered: 'Wahawe akazi', cy_hired: 'Wakoreshejwe', cy_rejected: 'Ntiwatoranyijwe', cy_withdrawn: 'Wayisubije inyuma', cy_all: 'Zose', cy_wd: 'Kuyisubiza inyuma', cy_wd_sure: 'Urashaka gusubiza inyuma iyi dosiye? Ikipe yacu izahagarika kuyikurikirana.', cy_wd_sent: 'Wasubije inyuma iyi dosiye.', cy_ap: 'Dusabe kongera gusuzuma', cy_ap_ph: 'Kuki twakongera gusuzuma? (uburambe, ikosa, impapuro nshya…)', cy_ap_send: 'Ohereza ubujurire', cy_ap_sent: 'Ubujurire bwawe bwoherejwe. Ikipe yacu izagusubiza hano.', cy_ap_ok: 'Ubujurire bwawe bwemewe: turongera gusuzuma dosiye yawe.', cy_ap_kept: 'Twongeye gusuzuma, icyemezo kigumaho.', cy_res: 'Amanota y’ikizamini cyawe', cy_cancel: 'Reka', c0: 'Wiyandikishije', c1: 'Twaguhamagaye', c2: 'Wemerewe kwiga', c_noans: 'Twagerageje kuguhamagara. Gumana telefoni ifunguye, turongera kuguhamagara.', c_no: 'Ubu ntibyakunze. Ushobora kwiyandikisha ku rindi somo.', c_notify: 'Tuzakumenyesha isomo nirifungura.', tc_h: 'Iga ubumenyi', tc_n: 'amasomo arimo kwandikisha', tc_1: 'isomo ririmo kwandikisha', tc_go: 'Reba amasomo',
    a_h: 'Imenyesha', a_p: 'Ibyakuvuguruye gusa. Nta kindi.', a_none: 'Nta gishya. Akazi gashya kagukwiye n’amakuru ku busabe bwawe bizagaragara hano.', a_read: 'Byose byasomwe',
    a_job: 'Akazi gashya kagukwiye: {t}', a_step: '{t}: {s}', a_plan: 'Gahunda yawe irangira {d}', a_set: 'Icyo nshaka kumenyeshwa', al_new: 'Akazi gashya kankwiye', al_step: 'Amakuru ku busabe bwanjye', al_plan: 'Irangira rya gahunda yanjye', al_mail: 'No kuri email', soon: 'Biraje vuba',
    m_h: 'Njye', m_edit: 'Hindura umwirondoro', m_work: 'Akazi kanjye', m_fields: 'Ibyiciro (bigera kuri 3)', m_roles: 'Imirimo nakora (igera kuri 8)', m_roles_none: 'Banza uhitemo icyiciro.', m_where: 'Hehe kandi ryari', m_district: 'Aho ntuye', m_shift: 'Igihe nshobora gukora', m_start: 'Igihe nshobora gutangira',
    m_about: 'Ibinyerekeye', m_exp: 'Uburambe mu kazi', m_edu: 'Amashuri', m_langs: 'Indimi mvuga', m_contact: 'Aho mbonekera', m_email: 'Email (si ngombwa, ifasha ku ijambo ry’ibanga)', tr_h: 'Akazi muri iki cyumweru', tr_all: 'akazi gashya kuri Elite Jobs mu minsi 7 ishize', tr_mine: '{n} muri ako kajyanye n’akazi kawe', tr_top: 'Aho akazi gashya kenshi kari: {p} ({n})', bd_h: 'Byagenzuwe na Elite Jobs', bd_p: 'Ibiro byacu byabigenzuye ubyemeye. Abakoresha babibona ku rutonde rwatoranyijwe.', BD: { id: 'Indangamuntu yarebwe', refs: 'Abagutangiye ubuhamya bahamagawe', licence: 'Uruhushya rwo gutwara rwagenzuwe', diploma: 'Impamyabumenyi yagenzuwe', health: 'Icyemezo cy’ubuzima cyarebwe', placed: 'Wahawe akazi na Elite Jobs' }, rt_h: 'Umukoresha wawe ameze ate?', rt_p: 'Ni ibanga: ibiro byacu ni byo byonyine bibibona. Bidufasha guhitamo abakoresha beza.', rt_ok: 'Murakoze — byabitswe', m_phone: 'Nimero ya telefoni', m_name: 'Amazina yombi', m_abroad: 'Ibihugu nakoreramo (bigera kuri 5)',
    m_save: 'Bika', m_saved: 'Byabitswe', m_cancel: 'Funga', m_cv: 'CV yanjye', m_cv_none: 'Nta CV urashyiraho. Abakoresha bayibanza kuyibaza.', m_cv_see: 'Reba CV yanjye', m_cv_up: 'Shyiraho CV nshya', m_cv_ok: 'CV yawe yabitswe.',
    m_plan: 'Gahunda yanjye', m_left: 'Usigaranye ubusabe {n}', m_unl: 'Ubusabe butagira umupaka', m_free: 'Ubusabe {n} ku buntu kuri buri wese', m_until: 'kugeza {d}', m_noplan: 'Gusaba ni ubuntu.',
    m_saved_h: 'Akazi kabitswe', m_saved_n: '{n} byabitswe', m_saved_go: 'Reba akazi kabitswe', m_priv: 'Ubuzima bwite', m_priv_p: 'Amakuru yawe ni ayawe. Uyarebe, uyajyane, cyangwa uyasibe — itegeko ry’u Rwanda (58/2021).', m_dl: 'Kuramo amakuru yanjye', m_del: 'Siba konti yanjye', m_del_p: 'Ibi bisiba konti yawe, umwirondoro, CV n’urutonde rw’ubusabe bwawe. Ntibisubirwamo.', m_del_pw: 'Ijambo ry’ibanga ryawe', m_del_go: 'Siba burundu',
    m_set: 'Igenamiterere', m_vib: 'Kunyeganyega', m_about_h: 'Ibyerekeye Elite Jobs', m_out_all: 'Sohoka ahantu hose', m_out_all_p: 'Telefoni na mudasobwa byose byinjiye muri konti yawe.',
    D: { gasabo: 'Gasabo', kicukiro: 'Kicukiro', nyarugenge: 'Nyarugenge', other: 'Hanze ya Kigali' }, S: { day: 'Ku manywa', night: 'Nijoro', any: 'Ku manywa cyangwa nijoro' }, ST: { now: 'Ubu', w2: 'Mu byumweru 2', m1: 'Mu kwezi' },
    E: { none: 'Nta buramberambe', y1: 'Munsi y’umwaka 1', y3: 'Imyaka 1 kugeza kuri 3', y4: 'Irenga imyaka 3' }, ED: { pri: 'Amashuri abanza', sec: 'Ayisumbuye', tvet: 'TVET / impamyabushobozi', dip: 'Dipolome', deg: 'Kaminuza' }, L: { rw: 'Ikinyarwanda', en: 'Icyongereza', fr: 'Igifaransa', sw: 'Igiswahili' },
    pg: { '/employers/': 'Ku bakoresha', '/guides/': 'Inyobora', '/careers/': 'Imyuga', '/contact/': 'Twandikire', '/privacy/': 'Ubuzima bwite', '/terms/': 'Amategeko' }, ask_h: 'Tubwire aho wifuza gukora', ask_p: 'Tuzaguhamagara akazi kakimara gufungura aho hantu.', ask_c: 'Igihugu', ask_w: 'Akazi ukora', ask_go: 'Ohereza', ask_ok: 'Byoherejwe. Biri mu Rugendo rwawe, kandi tuzaguhamagara akazi kakimara gufungura aho.'
  },
  fr: {
    today: 'Aujourd’hui', 'for-me': 'Pour moi', journey: 'Parcours', alerts: 'Alertes', me: 'Moi',
    menu: 'Menu du compte', signout: 'Se déconnecter', lang: 'Langue', theme: 'Clair ou sombre', bell: 'Alertes', unread: '{n} nouvelles',
    loading: 'Nous préparons votre espace…', offline: 'Vous êtes hors ligne. Voici ce que nous avons vu en dernier ; tout se met à jour à votre retour.',
    brand: 'My Elite', since: 'Membre depuis {d}',
    hello_m: 'Bonjour, {n}', hello_a: 'Bonjour, {n}', hello_e: 'Bonsoir, {n}',
    new_1: '1 nouvelle offre pour vous depuis votre dernière visite', new_n: '{n} nouvelles offres pour vous depuis votre dernière visite', new_0: 'Aucune nouvelle offre depuis votre dernière visite. Elles apparaissent ici dès leur ouverture.', new_first: 'Bienvenue. À chaque retour, nous compterons ici les nouvelles offres qui vous conviennent.',
    see_jobs: 'Voir mes offres', work_h: 'Dites-nous le travail que vous voulez', work_p: 'Choisissez votre travail une fois. Ensuite, seules les offres qui vous conviennent apparaissent ici, au Rwanda et à l’étranger.', work_go: 'Choisir mon travail',
    ready: 'Votre profil est prêt à {n} %', ready_done: 'Votre profil est complet', next_go: 'Le faire maintenant',
    nx_phone: 'Ajoutez votre numéro', nx_fields: 'Choisissez votre travail', nx_district: 'Dites où vous habitez', nx_shift: 'Dites quand vous pouvez travailler', nx_start: 'Dites quand vous pouvez commencer', nx_exp: 'Ajoutez votre expérience', nx_edu: 'Ajoutez vos études', nx_langs: 'Ajoutez les langues que vous parlez', nx_email: 'Ajoutez votre e-mail, pour l’aide au mot de passe', nx_cv: 'Ajoutez votre CV — les employeurs le demandent en premier',
    latest: 'Votre dernière candidature', no_apps: 'Aucune candidature pour l’instant. Quand vous postulez, vous la suivez ici.', s0: 'Envoyée', s1: 'Appel', s2: 'Entretien', s3: 'Résultat', s4: 'Embauché(e)', closed: 'Terminée',
    abroad_h: 'Votre projet à l’étranger', abroad_go: 'Voir les offres à l’étranger',
    fm_h: 'Les offres pour vous', fm_p: 'Ouvertes maintenant, selon le travail choisi.', fm_none: 'Rien ne correspond pour l’instant. Les nouvelles offres apparaissent ici en premier.',
    f_all: 'Toutes', f_rw: 'Au Rwanda', f_ab: 'À l’étranger', f_saved: 'Enregistrées', saved_none: 'Aucune offre enregistrée. Touchez le cœur d’une offre pour la garder ici.',
    why_role: 'Votre travail : {r}', why_field: 'Dans votre domaine', why_near: 'Près de chez vous', chk_cv: 'Ajoutez votre CV', urgent: 'Urgent', open: 'Voir et postuler',
    j_h: 'Votre parcours', j_p: 'Chaque candidature envoyée, et où elle en est. Notre équipe met à jour chaque étape.', j_none: 'Rien d’envoyé pour l’instant. Vos candidatures apparaîtront ici et avanceront avec le travail de notre équipe.', j_find: 'Trouver mes offres',
    j_sent: 'Envoyée {d}', j_upd: 'Mise à jour par notre équipe {d}', j_win: 'Vous avez le poste. Félicitations !', k_urgent: 'Offre urgente', k_abroad: 'Offre à l’étranger', k_open: 'Offre ouverte', k_ask: 'Demande à l’étranger', k_course: 'Formation', d_back: 'Retour à mes candidatures', d_contact: 'Vos coordonnées', d_applied: 'Envoyée le', d_last: 'Dernière mise à jour', d_ref: 'Référence', d_status: 'Statut', d_over: 'Aperçu', d_time: 'Historique', d_docs: 'Documents', d_app: 'Candidature', d_prog: 'En cours', d_done: 'Clôturée', d_pct: '{n}% terminé', d_s1: '1. Envoi', d_s2: '2. Examen', d_s3: '3. Entretien', d_s4: '4. Offre', d_sent: 'Candidature envoyée', d_cv: 'CV reçu', d_addcv: 'Ajouter votre CV', d_result: 'Résultat', d_seeres: 'Voir le résultat', d_pend: 'En attente', d_ready: 'Prêt', d_doc: 'Document', d_up: 'Ajouté le', d_chk: 'Vérifié par Elite Jobs', d_cvname: 'Curriculum vitae', d_manage: 'Gérer', d_more: 'Joindre d’autres documents', d_browse: 'Choisir un fichier', d_pdf: 'PDF de moins de 10 Mo.', d_go: 'Aller aux documents', d_open: 'Ouvrir', d_inprog: 'En cours', d_ints: 'Entretiens', d_offers: 'Offres', d_yes: 'Oui', d_no: 'Pas encore', cy_submitted: 'Envoyée', cy_reviewing: 'En examen', cy_shortlisted: 'Présélectionné', cy_interview: 'Entretien', cy_offered: 'Offre reçue', cy_hired: 'Embauché', cy_rejected: 'Non retenue', cy_withdrawn: 'Retirée', cy_all: 'Toutes', cy_wd: 'Retirer', cy_wd_sure: 'Retirer cette candidature ? Notre équipe arrêtera de la traiter.', cy_wd_sent: 'Vous avez retiré cette candidature.', cy_ap: 'Demander un nouvel examen', cy_ap_ph: 'Pourquoi revoir votre dossier ? (expérience, erreur, nouveaux documents…)', cy_ap_send: 'Envoyer mon recours', cy_ap_sent: 'Votre recours est envoyé. Notre équipe répondra ici.', cy_ap_ok: 'Recours accepté : nous examinons à nouveau votre candidature.', cy_ap_kept: 'Nous avons réexaminé et maintenu la décision.', cy_res: 'Résultat de votre entretien', cy_cancel: 'Annuler', c0: 'Inscrit', c1: 'Appelé', c2: 'Admis', c_noans: 'Nous avons essayé de vous appeler. Gardez votre téléphone allumé, nous rappellerons.', c_no: 'Pas cette fois. Vous pouvez vous inscrire à une autre formation.', c_notify: 'Nous vous dirons quand une formation ouvre.', tc_h: 'Apprendre un métier', tc_n: 'formations ouvertes aux inscriptions', tc_1: 'formation ouverte aux inscriptions', tc_go: 'Voir les formations',
    a_h: 'Alertes', a_p: 'Seulement ce qui a changé pour vous.', a_none: 'Vous êtes à jour. Les nouvelles offres pour vous et les nouvelles de vos candidatures apparaîtront ici.', a_read: 'Tout marquer comme lu',
    a_job: 'Nouvelle offre pour vous : {t}', a_step: '{t} : {s}', a_plan: 'Votre forfait se termine {d}', a_set: 'Ce que je veux savoir', al_new: 'Nouvelles offres pour moi', al_step: 'Nouvelles de mes candidatures', al_plan: 'Fin de mon forfait', al_mail: 'Aussi par e-mail', soon: 'Bientôt',
    m_h: 'Moi', m_edit: 'Modifier mon profil', m_work: 'Mon travail', m_fields: 'Domaines (jusqu’à 3)', m_roles: 'Postes que je ferais (jusqu’à 8)', m_roles_none: 'Choisissez d’abord un domaine.', m_where: 'Où et quand', m_district: 'Où j’habite', m_shift: 'Quand je peux travailler', m_start: 'Quand je peux commencer',
    m_about: 'À propos de moi', m_exp: 'Expérience', m_edu: 'Études', m_langs: 'Langues parlées', m_contact: 'Contact', m_email: 'E-mail (facultatif, pour l’aide au mot de passe)', tr_h: 'Les embauches cette semaine', tr_all: 'nouvelles offres sur Elite Jobs ces 7 derniers jours', tr_mine: '{n} correspondent à votre métier', tr_top: 'Le plus d’offres : {p} ({n})', bd_h: 'Vérifié par Elite Jobs', bd_p: 'Notre bureau a vérifié ceci avec votre accord. Les employeurs le voient sur votre liste de candidats.', BD: { id: 'Carte d’identité vue', refs: 'Références appelées', licence: 'Permis de conduire vérifié', diploma: 'Diplôme vérifié', health: 'Certificat médical vu', placed: 'Placé par Elite Jobs' }, rt_h: 'Comment est votre employeur ?', rt_p: 'Privé : seul notre bureau le voit. Cela nous aide à choisir de bons employeurs.', rt_ok: 'Merci — enregistré', m_phone: 'Numéro de téléphone', m_name: 'Nom complet', m_abroad: 'Pays où je travaillerais (jusqu’à 5)',
    m_save: 'Enregistrer', m_saved: 'Enregistré', m_cancel: 'Fermer', m_cv: 'Mon CV', m_cv_none: 'Pas encore de CV. Les employeurs le demandent en premier.', m_cv_see: 'Voir mon CV', m_cv_up: 'Envoyer un nouveau CV', m_cv_ok: 'Votre CV est enregistré.',
    m_plan: 'Mon forfait', m_left: '{n} candidatures restantes', m_unl: 'Candidatures illimitées', m_free: '{n} candidatures gratuites pour tous', m_until: 'jusqu’au {d}', m_noplan: 'Postuler est gratuit.',
    m_saved_h: 'Offres enregistrées', m_saved_n: '{n} enregistrées', m_saved_go: 'Voir les offres enregistrées', m_priv: 'Vie privée', m_priv_p: 'Vos données vous appartiennent. Consultez-les, emportez-les ou supprimez-les — loi rwandaise 58/2021.', m_dl: 'Télécharger mes données', m_del: 'Supprimer mon compte', m_del_p: 'Cela supprime votre compte, votre profil, votre CV et la liste de vos candidatures. C’est définitif.', m_del_pw: 'Votre mot de passe', m_del_go: 'Supprimer définitivement',
    m_set: 'Réglages', m_vib: 'Vibration', m_about_h: 'À propos d’Elite Jobs', m_out_all: 'Se déconnecter partout', m_out_all_p: 'Tous les téléphones et ordinateurs connectés à votre compte.',
    D: { gasabo: 'Gasabo', kicukiro: 'Kicukiro', nyarugenge: 'Nyarugenge', other: 'Hors de Kigali' }, S: { day: 'Jour', night: 'Nuit', any: 'Jour ou nuit' }, ST: { now: 'Maintenant', w2: 'Dans 2 semaines', m1: 'Dans un mois' },
    E: { none: 'Pas encore', y1: 'Moins d’un an', y3: '1 à 3 ans', y4: 'Plus de 3 ans' }, ED: { pri: 'Primaire', sec: 'Secondaire', tvet: 'TVET / certificat', dip: 'Diplôme', deg: 'Licence' }, L: { rw: 'Kinyarwanda', en: 'Anglais', fr: 'Français', sw: 'Kiswahili' },
    pg: { '/employers/': 'Pour les employeurs', '/guides/': 'Guides', '/careers/': 'Carrières', '/contact/': 'Contact', '/privacy/': 'Confidentialité', '/terms/': 'Conditions' }, ask_h: 'Dites-nous où vous voulez travailler', ask_p: 'Nous vous appelons dès qu’une offre s’ouvre là-bas.', ask_c: 'Pays', ask_w: 'Le travail que vous faites', ask_go: 'Envoyer', ask_ok: 'Envoyé. C’est dans votre parcours, et nous vous appellerons dès qu’une offre s’ouvre là-bas.'
  }
};
const meT = (k, o) => { let v = (ME_T[EJ.lang] || ME_T.en)[k]; if (v === undefined) v = ME_T.en[k]; if (typeof v === 'string') for (const [a, b] of Object.entries(o || {})) v = v.replace('{' + a + '}', b); return v };
const ME_TABS = ['today', 'for-me', 'journey', 'alerts', 'me'];
const ME_IC = {
  today: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>',
  'for-me': '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8.5 7V5.6A1.6 1.6 0 0 1 10.1 4h3.8a1.6 1.6 0 0 1 1.6 1.6V7"/><path d="m9.2 13.4 1.9 1.9 3.8-4"/></svg>',
  journey: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="18.5" r="2"/><circle cx="18.5" cy="5.5" r="2"/><path d="M7.5 18.5h6a3.5 3.5 0 0 0 0-7h-3a3.5 3.5 0 0 1 0-7h6"/></svg>',
  alerts: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
  me: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/></svg>'
};

const ME = {
  D: null, J: null, ready: false, where: '', tab: 'today', q: new URLSearchParams(location.search), root: null, offline: false, panels: {},
  // panels register here (later sections of this file); each returns HTML for its tab
  draw: {},
  init(root = document) {
    const box = $('[data-me-root]', root); if (!box || box.dataset.on) return; box.dataset.on = 1; ME.root = box;
    const qt = ME.q.get('tab'); const h = location.hash.slice(1); ME.where = ME.q.get('saved') ? 'saved' : ME.q.get('where') === 'abroad' ? 'abroad' : '';
    ME.tab = ME_TABS.includes(h) ? h : ME_TABS.includes(qt) ? qt : 'today';
    if (location.search) try { history.replaceState(null, '', location.pathname + '#' + ME.tab) } catch (e) {}
    ME.frame(); ME.load();
    addEventListener('hashchange', () => { const t = location.hash.slice(1); if (ME_TABS.includes(t) && t !== ME.tab) ME.show(t, false) });
    new MutationObserver(() => ME.frame()).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    addEventListener('online', () => { ME.offline = false; ME.load() }); addEventListener('offline', () => { ME.offline = true; ME.frame() });
    box.addEventListener('click', ME.click);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { ME.menu(false); ME.sheetClose && ME.sheetClose() } });
    box.addEventListener('change', async e => {
      const f = e.target.closest('[data-me-cv]'); if (!f || !f.files[0]) return;
      const fd = new FormData(); fd.append('cv', f.files[0]);
      try { await acApi('cv', fd); ME.D = await acApi('me'); ME.saved = meT('m_cv_ok'); ME.err = ''; buzz([8, 40, 8]) } catch (x) { ME.saved = ''; ME.err = x.message; buzz([30, 40, 30]) }
      ME.frame();
    });
    box.addEventListener('submit', async e => {
      const af = e.target.closest('[data-me-ask]'); if (af) { e.preventDefault();
        const c = $('#me-ask-c', af).value, w = $('#me-ask-w', af).value.trim(); ME.ask = { country: c, work: w };
        if (!c || w.length < 2) { ME.askErr = meT('ask_h'); buzz([30, 40, 30]); return ME.paint() }
        const b = $('button[type=submit]', af); b.disabled = true;
        try { const r = await fetch('/api/abroad/ask', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ country: c, work: w, lang: EJ.lang }) }), j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.error || meT('offline'));
          ME.askOk = true; ME.askErr = ''; buzz([4, 40, 4]); acApi('journey').then(x => { ME.J = x.items }).catch(() => {}) }
        catch (x) { ME.askErr = x.message; buzz([30, 40, 30]) }
        return ME.paint() }
      const f = e.target.closest('[data-me-delform]'); if (!f) return; e.preventDefault();
      try { await acApi('delete', { password: $('#me-delpw', f).value }); acCache(null); try { ['ej-me', 'ej-me-j', 'ej-me-won'].forEach(k => localStorage.removeItem(k)) } catch (x) {} location.replace(EJ.lang === 'en' ? '/' : '/' + EJ.lang + '/') }
      catch (x) { buzz([30, 40, 30]); const er = document.createElement('p'); er.className = 'me-err'; er.setAttribute('role', 'alert'); er.textContent = x.message; $$('.me-err', f).forEach(z => z.remove()); f.append(er) }
    });
  },
  async load() {
    try { ME.D = await acApi('me'); ME.offline = false; try { localStorage.setItem('ej-me', JSON.stringify(ME.D)) } catch (e) {}
      if (ME.prevSeen === undefined) { ME.prevSeen = Number((ME.D.profile || {}).seen) || 0; acApi('profile', { seen: String(Date.now()) }).catch(() => {}) }
      ME.frame();
      fetch('/api/courses').then(r => r.json()).then(x => { ME.C = x.courses || []; if (ME.tab === 'today') ME.paint() }).catch(() => {});
      const [m, , j] = await Promise.all([EJ.matchData().catch(() => null), EJ.loadUrgent().catch(() => null), acApi('journey').catch(() => null)]);
      if (m) window.__EJMATCH = m; if (j) ME.J = j.items; ME.ready = true;
      acApi('rate').then(r => { ME.rt = Object.fromEntries((r.list || []).map(x => [x.ref, x.stars])); if (ME.tab === 'journey') ME.paint() }).catch(() => {});
      { const u = ME.D.user || {}; acCache({ name: u.name, phone: u.phone, email: (ME.D.profile || {}).email || '', cv: !!u.cv }) }   // "apply with my profile" fills the forms from this
      setTimeout(ME.resume, 0); try { localStorage.setItem('ej-me-j', JSON.stringify(ME.J || [])) } catch (e) {}
    }
    catch (e) {
      if (e.status === 401) { acCache(null); return location.replace((EJ.lang === 'en' ? '' : '/' + EJ.lang) + '/account/') }
      ME.offline = true; try { ME.D = ME.D || JSON.parse(localStorage.getItem('ej-me') || 'null'); ME.J = ME.J || JSON.parse(localStorage.getItem('ej-me-j') || 'null') } catch (x) {} ME.ready = true;
    }
    ME.frame();
  },
  // the shell: top bar, tabs, panels
  frame() {
    const box = ME.root; if (!box) return;
    const u = ME.D && ME.D.user, first = u ? u.name.split(' ')[0] : '', ini = u ? (u.name.match(/\b\p{L}/gu) || ['?']).slice(0, 2).join('').toUpperCase() : '';
    const n = ME.unread ? ME.unread() : 0, i = ME_TABS.indexOf(ME.tab);
    const crumb = ME.tab === 'journey' && ME.app && (ME.J || []).find(x => x.ref === ME.app);
    box.innerHTML = `<div class="me-shell"><aside class="me-side">
      <div class="me-side-h"><a class="me-side-brand" href="#today" data-tab-go="today"><img src="/img/logo.svg?v=b1" alt="" width="28" height="28"><span>${meT('brand')}</span></a></div>
      <nav class="me-tabs" data-me-tabs aria-label="${esc(meT('brand'))}" style="--i:${i}"><i class="me-drop" aria-hidden="true"></i>
      ${ME_TABS.map(t => `<button type="button" data-tab="${t}" ${t === ME.tab ? 'aria-current="page"' : ''}>${ME_IC[t]}<span>${esc(meT(t))}</span>${t === 'alerts' && n ? `<b class="me-dot">${n > 9 ? '9+' : n}</b>` : ''}${t === 'journey' ? '<svg class="me-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>' : ''}</button>${t === 'journey' ? `<div class="me-sub" ${ME.tab === 'journey' ? '' : 'hidden'}>${[['', 'cy_all'], ['prog', 'd_inprog'], ['interview', 'd_ints'], ['offered', 'd_offers']].map(([k, l]) => `<button type="button" data-me-jf2="${k}" ${(ME.jf2 || '') === k ? 'aria-current="true"' : ''}>${esc(meT(l))}</button>`).join('')}</div>` : ''}`).join('')}
      </nav></aside><div class="me-col">
    <header class="me-bar">
      <p class="me-crumb"><span>${esc(meT(ME.tab))}</span>${crumb ? ` <i>/</i> <b>${esc(crumb.title)}</b>` : ''}</p>
      <a class="me-brand" href="#today" data-tab-go="today"><img src="/img/logo.svg?v=b1" alt="" width="30" height="30"><span>${meT('brand')}</span></a>
      <div class="me-acts">
        <button class="me-ib me-bell" type="button" data-tab-go="alerts" aria-label="${esc(meT('bell'))}${n ? ' · ' + esc(meT('unread', { n })) : ''}">${ME_IC.alerts}${n ? `<b class="me-dot">${n > 9 ? '9+' : n}</b>` : ''}</button>
        <button class="me-av" type="button" data-me-avatar aria-haspopup="menu" aria-expanded="false" aria-label="${esc(meT('menu'))}"><span>${esc(ini || '·')}</span></button>
        <div class="me-menu" role="menu" data-me-menu hidden>
          <div class="me-menu-h"><b>${esc(u ? u.name : '')}</b><small>${esc(u ? u.phone : '')}</small></div>
          <button role="menuitem" type="button" data-lang-btn>${esc(meT('lang'))} <span class="me-k">${EJ.lang.toUpperCase()}</span></button>
          <button role="menuitem" type="button" data-theme-btn>${esc(meT('theme'))}</button>
          <button role="menuitem" type="button" class="me-out" data-me-signout>${esc(meT('signout'))}</button>
        </div>
      </div>
    </header>
    ${ME.offline ? `<p class="me-off" role="status">${esc(meT('offline'))}</p>` : ''}
    <div class="me-main">${ME_TABS.map(t => `<section class="me-panel" data-me-panel="${t}" aria-label="${esc(meT(t))}" ${t === ME.tab ? '' : 'hidden'}></section>`).join('')}</div></div></div>`;
    ME.paint();
  },
  paint() {
    const p = ME.root && $(`[data-me-panel="${ME.tab}"]`, ME.root); if (!p) return;
    const f = ME.draw[ME.tab];
    p.innerHTML = !ME.D ? `<div class="me-wait" role="status"><i></i><i></i><i></i><span>${esc(meT('loading'))}</span></div>` : f ? f(ME.D) : `<h1 class="me-h1">${esc(meT(ME.tab))}</h1>`;
    if (ME.after && ME.after[ME.tab]) ME.after[ME.tab](p);
  },
  show(t, push = true) {
    if (!ME_TABS.includes(t)) return;
    if (t !== 'journey' || ME.tab !== 'journey') ME.app = null; ME.tab = t; ME.menu(false);
    $$('.me-sub', ME.root).forEach(x => x.hidden = t !== 'journey'); ME.crumb();
    $$('[data-me-panel]', ME.root).forEach(s => { s.hidden = s.dataset.mePanel !== t });
    const nav = $('[data-me-tabs]', ME.root); nav.style.setProperty('--i', ME_TABS.indexOf(t));
    $$('[data-tab]', nav).forEach(b => b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    if (push && location.hash !== '#' + t) try { history.pushState(null, '', '#' + t) } catch (e) { location.hash = t }
    ME.paint(); scrollTo({ top: 0 }); buzz(6);
  },
  crumb() { const c = ME.root && $('.me-crumb', ME.root); if (!c) return; const it = ME.tab === 'journey' && ME.app && (ME.J || []).find(x => x.ref === ME.app);
    c.innerHTML = `<span>${esc(meT(ME.tab))}</span>${it ? ` <i>/</i> <b>${esc(it.title)}</b>` : ''}` },
  menu(open) {
    const m = ME.root && $('[data-me-menu]', ME.root), b = ME.root && $('[data-me-avatar]', ME.root); if (!m || !b) return;
    const on = open === undefined ? m.hidden : open; m.hidden = !on; b.setAttribute('aria-expanded', on);
    if (on) { const f = $('[role=menuitem]', m); f && f.focus() }
  },
  async signout() {
    buzz(8); try { await acApi('logout', {}) } catch (e) {}
    acCache(null); try { ['ej-me', 'ej-me-j', 'ej-me-won'].forEach(k => localStorage.removeItem(k)) } catch (e) {}
    location.replace(EJ.lang === 'en' ? '/' : '/' + EJ.lang + '/');
  },
  click(e) {
    if (ME.more3 && (e.target.closest('[data-me-sheet],[data-me-sheetclose],[data-me-pick],[data-me-edit-close],[data-me-save],[data-me-export],[data-me-vib],[data-me-outall]'))) return ME.more3(e);
    if (ME.more && ME.more(e)) return;
    if (ME.more2 && (e.target.closest('[data-me-readall]') || e.target.closest('[data-me-al]'))) return ME.more2(e);
    const t = e.target.closest('[data-tab]'); if (t && t.closest('[data-me-tabs]')) return ME.show(t.dataset.tab);
    const g = e.target.closest('[data-tab-go]'); if (g) { e.preventDefault(); return ME.show(g.dataset.tabGo) }
    if (e.target.closest('[data-me-avatar]')) return ME.menu();
    if (e.target.closest('[data-me-signout]')) return ME.signout();
    const b = e.target.closest('[data-save]'); if (b && b.closest('[data-me-job]')) return EJ.toggleSave(b);
    if (!e.target.closest('[data-me-menu]')) ME.menu(false);
  }
};
// ---------------- matching: only jobs that fit the work this person chose ----------------
const meList = v => String(v || '').split(',').map(x => x.trim()).filter(Boolean);
const meNorm = s => String(s || '').toLowerCase();
function meJobs(D) {
  const P = D.profile || {}, fs = meList(P.fields), rs = meList(P.roles), M = window.__EJMATCH || { fields: [] };
  if (!fs.length && !rs.length) return null;
  const myFields = M.fields.filter(f => fs.includes(f.s));
  const words = [...new Set(rs.map(meNorm).concat(myFields.flatMap(f => (f.r || []).concat(f.j.map(j => j.t))).map(meNorm)))].filter(w => w.length > 2);
  const roleOf = t => rs.find(r => meNorm(t).includes(meNorm(r)) || meNorm(r).includes(meNorm(t)));
  const fits = hay => words.some(w => hay.includes(w) || w.split(' ').some(x => x.length > 3 && hay.includes(x)));
  const near = place => P.district && meNorm(place).includes(meNorm(P.district));
  const out = [], u = D.user || {}, gender = P.gender;
  const U = EJ.urgent;
  for (const [kind, list] of [['urgent', U.rw], ['abroad', U.abroad]]) for (const p of list) {
    const titles = [p.title, ...(p.positions || []).map(x => typeof x === 'string' ? x : (x.t || x.title || ''))], hay = meNorm(titles.join(' '));
    if (!fits(hay)) continue;
    const rules = p.rules || {}; if (gender && rules.gender && rules.gender !== 'any' && rules.gender !== gender) continue;
    const place = (p.meta && p.meta.loc) || p.place || (kind === 'abroad' ? '' : 'Kigali'), role = titles.map(roleOf).find(Boolean);
    const why = [role ? meT('why_role', { r: role }) : meT('why_field')]; if (kind === 'urgent' && near(place)) why.push(meT('why_near'));
    if (kind === 'abroad') why.push(EJ.ctryName(p.country));
    out.push({ kind, id: p.id, title: p.title, place: kind === 'abroad' ? [place, EJ.ctryName(p.country)].filter(Boolean).join(', ') : place, created: p.created || 0, why, check: rules.cv && !u.cv ? [meT('chk_cv')] : [] });
  }
  const inField = new Set(myFields.flatMap(f => f.j.map(j => j.id)));
  for (const j of window.JOBS || []) {
    const role = roleOf(j.t); if (!inField.has(j.id) && !role) continue;
    if (gender && j.g && j.g !== gender) continue;
    out.push({ kind: 'open', id: j.id, title: j.t, place: j.l || 'Kigali', created: 0, why: [role ? meT('why_role', { r: role }) : meT('why_field')].concat(near(j.l) ? [meT('why_near')] : []), check: [] });
  }
  return out;
}
const ME_HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-8.7C1.3 8.2 3.1 4.8 6.6 4.5c2-.2 3.6 1 5.4 3 1.8-2 3.4-3.2 5.4-3 3.5.3 5.3 3.7 3.8 6.8C19 15.6 12 20 12 20Z"/></svg>';
const meIc = k => ({ pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>', arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>', plane: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.5 3.5 6l2.7 6.5-2.7 6.5z"/><path d="M6.2 12.5H13"/></svg>' }[k]);
function meJobCard(x) {
  const act = x.kind === 'open' ? `data-inq="${esc(x.title)}"` : `data-me-urgent="${esc(x.id)}"`;
  const idVal = x.kind === 'open' ? x.id : `v:${x.id}`;
  const savedAttr = x.isSaved ? 'aria-pressed="true"' : 'aria-pressed="false"';
  return `<article class="me-job" data-me-job data-kind="${x.kind}"><button type="button" class="me-job-in" ${act}>
    <div class="me-job-top">${x.kind !== 'open' ? `<span class="me-tag ${x.kind === 'abroad' ? 'is-ab' : ''}">${x.kind === 'abroad' ? meIc('plane') + esc(meT('f_ab')) : esc(meT('urgent'))}</span>` : ''}<h3>${esc(x.title)}</h3><p class="me-place">${meIc('pin')}<span>${esc(x.place)}</span></p></div>
    <div class="me-why">${x.why.map(w => `<span class="me-chip is-ok">${esc(w)}</span>`).join('')}${x.check.map(w => `<span class="me-chip is-chk">${esc(w)}</span>`).join('')}</div>
    <button type="button" class="save" data-save="${idVal}" ${savedAttr} aria-label="Save ${esc(x.title)}">${ME_HEART}</button>
    <span class="me-go">${esc(meT('open'))}${meIc('arrow')}</span></button></article>`;
}
const meEmptyWork = () => `<div class="me-card me-empty" data-me-empty="work"><div class="me-empty-art" aria-hidden="true">${ME_IC['for-me']}</div><h2>${esc(meT('work_h'))}</h2><p>${esc(meT('work_p'))}</p><button class="btn btn-p" type="button" data-me-setup>${esc(meT('work_go'))}</button></div>`;
// the Abroad request ("tell us where you want to work"), inside My Elite
function meAsk() {
  if (ME.askOk) return `<p class="me-card me-ok" data-me-ask-ok role="status">✓ ${esc(meT('ask_ok'))}</p>`;
  const a = ME.ask || {}, list = EJ.countries.filter(c => c.code !== 'RW');
  return `<form class="me-card me-ask" data-me-ask novalidate><h2>${esc(meT('ask_h'))}</h2><p class="me-muted">${esc(meT('ask_p'))}</p>
    <div class="me-ask-row"><label class="me-in"><span>${esc(meT('ask_c'))}</span><select id="me-ask-c" name="c" required><option value=""></option>${list.map(c => `<option value="${c.code}" ${a.country === c.code ? 'selected' : ''}>${esc(c[EJ.lang] || c.en)}</option>`).join('')}</select></label>
    <label class="me-in"><span>${esc(meT('ask_w'))}</span><input id="me-ask-w" name="w" maxlength="60" required value="${esc(a.work || '')}"></label><button class="btn btn-p" type="submit">${esc(meT('ask_go'))}</button></div><p class="me-err" role="alert">${esc(ME.askErr || '')}</p></form>`;
}
// after signing in to apply: reopen exactly what the person was doing
ME.resume = () => {
  let r = null; try { r = JSON.parse(EJ.store.get('ej-resume') || 'null') } catch (e) {}
  if (!r || Date.now() - (r.at || 0) > 864e5) return; EJ.store.set('ej-resume', '');
  if (r.t === 'urgent') { if (!EJ.openUrgent(r.id)) ME.show('for-me') }
  else if (r.t === 'open') EJ.openApp(r.title, r.kind);
  else if (r.t === 'course') location.href = (EJ.lang === 'en' ? '' : '/' + EJ.lang) + '/training/?c=' + encodeURIComponent(r.id || '_notify');
  else if (r.t === 'ask') { ME.where = 'abroad'; ME.ask = { country: r.country, work: r.work }; if (ME.tab === 'for-me') ME.paint(); else ME.show('for-me') }
};
// ---------------- Today ----------------
const meNext = D => { const u = D.user || {}, P = D.profile || {}; return [['phone', !!u.phone], ['fields', !!P.fields], ['district', !!P.district], ['shift', !!P.shift], ['start', !!P.start], ['exp', !!P.exp], ['edu', !!P.edu], ['langs', !!P.langs], ['cv', !!u.cv], ['email', !!P.email]].find(x => !x[1]) };
const meCs = it => ({ called: 1, noanswer: 0, enrolled: 2, no: 1 })[it.cs] || 0;
function meStep(it) { if (it.cy) return meT('cy_' + (it.pend === 'withdraw' ? 'withdrawn' : it.cy.st)); if (it.kind === 'course') return it.job === '_notify' ? meT('k_course') : it.cs === 'no' ? meT('closed') : meT('c' + meCs(it)); return it.end && it.step < 4 ? meT('closed') : meT('s' + Math.max(0, Math.min(4, it.step || 0))) }
ME.draw.today = D => {
  const u = D.user || {}, h = new Date().getHours(), first = (u.name || '').split(' ')[0];
  const hello = meT(h >= 5 && h < 12 ? 'hello_m' : h >= 12 && h < 18 ? 'hello_a' : 'hello_e', { n: first });
  const day = new Date().toLocaleDateString(EJ.lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const jobs = ME.ready ? meJobs(D) : [], n = jobs ? jobs.filter(x => x.created && ME.prevSeen && x.created > ME.prevSeen).length : 0;
  const newCard = jobs === null ? meEmptyWork() : !ME.ready ? `<div class="me-card me-new is-wait" aria-busy="true"><b class="me-big">·</b><p>${esc(meT('loading'))}</p></div>`
    : `<div class="me-card me-new" data-me-new data-n="${n}"><b class="me-big">${n}</b><p>${esc(!ME.prevSeen ? meT('new_first') : n === 1 ? meT('new_1') : n ? meT('new_n', { n }) : meT('new_0'))}</p><button class="btn btn-p" type="button" data-tab-go="for-me">${esc(meT('see_jobs'))}</button></div>`;
  const pc = EJ.onComplete(D), nx = meNext(D);
  const ring = `<div class="me-card me-ready"><div class="me-ring" style="--p:${pc}" role="img" aria-label="${pc}%"><b>${pc}%</b></div><div><h2>${esc(pc >= 100 ? meT('ready_done') : meT('ready', { n: pc }))}</h2>${nx ? `<p>${esc(meT('nx_' + nx[0]))}</p><button class="btn btn-g" type="button" data-me-setup="${nx[0]}">${esc(meT('next_go'))}</button>` : ''}</div></div>`;
  const last = (ME.J || [])[0];
  const latest = `<div class="me-card me-latest"><h2>${esc(meT('latest'))}</h2>${last ? `<button type="button" class="me-latest-in" data-tab-go="journey"><b>${esc(last.title)}</b><span class="me-pill s${last.step || 0} ${last.end ? 'is-end' : ''}">${esc(meStep(last))}</span></button>` : `<p class="me-muted">${esc(meT('no_apps'))}</p>`}</div>`;
  const ab = meList((D.profile || {}).abroad);
  const abroad = ab.length ? `<div class="me-card me-abroad"><h2>${esc(meT('abroad_h'))}</h2><div class="me-why">${ab.map(c => `<span class="me-chip">${esc(EJ.ctryName(c))}</span>`).join('')}</div><button class="btn btn-g" type="button" data-me-where="abroad">${esc(meT('abroad_go'))}</button></div>` : '';
  // hiring trends from our own live jobs (real counts only, nothing estimated)
  let trend = '';
  if (ME.ready) { const U = EJ.urgent || {}, all = [...(U.rw || []), ...(U.abroad || [])], wk = Date.now() - 7 * 864e5, mine = (jobs || []).filter(x => x.created >= wk).length;
    const pl = {}; all.filter(p => p.created >= wk).forEach(p => { const k = String((p.meta && p.meta.loc) || p.place || '').split(',')[0].trim(); if (k) pl[k] = (pl[k] || 0) + 1 });
    const top = Object.entries(pl).sort((a, b) => b[1] - a[1])[0], tot = all.filter(p => p.created >= wk).length;
    if (tot) trend = `<div class="me-card me-trend"><h2>${esc(meT('tr_h'))}</h2><p><b class="me-big">${tot}</b> ${esc(meT('tr_all'))}</p>${jobs ? `<p>${esc(meT('tr_mine', { n: mine }))}</p>` : ''}${top ? `<p class="me-muted">${esc(meT('tr_top', { p: top[0], n: top[1] }))}</p>` : ''}</div>` }
  const oc = (ME.C || []).filter(c => c.status === 'open').length;
  const learn = oc ? `<div class="me-card me-learn"><h2>${esc(meT('tc_h'))}</h2><p><b class="me-big">${oc}</b> ${esc(meT(oc === 1 ? 'tc_1' : 'tc_n'))}</p><a class="btn btn-g" href="${EJ.lang === 'en' ? '' : '/' + EJ.lang}/training/">${esc(meT('tc_go'))}</a></div>` : '';
  return `<header class="me-hello"><h1 class="me-h1" data-me-hello>${esc(hello)}</h1><p class="me-muted">${esc(day)}</p></header><div class="me-bento">${newCard}${ring}${latest}${trend}${learn}${abroad}</div>`;
};
// ---------------- For me ----------------
ME.draw['for-me'] = D => {
  const all0 = ME.ready ? meJobs(D) : [], w = ME.where, all = all0 === null && w === 'saved' ? [] : all0;
  const saved = EJ.getSaved(), U = EJ.urgent || { rw: [], abroad: [] };   // saved vacancies are listed whether or not they fit the profile
  const savedV = [['urgent', U.rw], ['abroad', U.abroad]].flatMap(([kind, l]) => (l || []).filter(p => saved.includes('v:' + p.id)).map(p => ({ kind, id: p.id, title: p.title, place: kind === 'abroad' ? [(p.meta && p.meta.loc) || p.place, EJ.ctryName(p.country)].filter(Boolean).join(', ') : (p.meta && p.meta.loc) || p.place || 'Kigali', created: p.created || 0, why: [], check: [] })));
  if (all === null) return `<h1 class="me-h1">${esc(meT('fm_h'))}</h1>${w === 'abroad' ? meAsk() : ''}${meEmptyWork()}`;
  const list = w === 'abroad' ? all.filter(x => x.kind === 'abroad') : w === 'rw' ? all.filter(x => x.kind !== 'abroad') : w === 'saved' ? (window.JOBS || []).filter(j => saved.includes(j.id)).map(j => ({ kind: 'open', id: j.id, title: j.t, place: j.l || 'Kigali', why: [j.c], check: [], isSaved: true })).concat(savedV.map(j => ({ ...j, isSaved: true }))) : all;
  list.forEach(x => { if (x.kind === 'open') x.isSaved = saved.includes(x.id); else x.isSaved = saved.includes('v:' + x.id) });
  list.sort((a, b) => (b.created || 0) - (a.created || 0));
  const chip = (k, l) => `<button type="button" class="me-filter" data-me-where="${k}" aria-pressed="${w === k}">${esc(meT(l))}</button>`;
  return `<h1 class="me-h1">${esc(meT('fm_h'))}</h1><p class="me-muted me-lead">${esc(meT('fm_p'))}</p>
    <div class="me-filters" role="group">${chip('', 'f_all')}${chip('rw', 'f_rw')}${chip('abroad', 'f_ab')}${chip('saved', 'f_saved')}</div>
    ${w === 'abroad' ? meAsk() : ''}${!ME.ready ? `<div class="me-wait"><i></i><i></i></div>` : list.length ? `<div class="me-jobs">${list.map(meJobCard).join('')}</div>` : `<p class="me-card me-muted">${esc(meT(w === 'saved' ? 'saved_none' : 'fm_none'))}</p>`}`;
};
ME.more = e => {
  const u = e.target.closest('[data-me-urgent]'); if (u) { buzz(10); EJ.openUrgent(u.dataset.meUrgent); return true }
  const w = e.target.closest('[data-me-where]'); if (w) { ME.where = w.dataset.meWhere; buzz(6); if (ME.tab !== 'for-me') ME.show('for-me'); else ME.paint(); return true }
  const s = e.target.closest('[data-me-setup]'); if (s) { ME.q.set('setup', s.dataset.meSetup || 'fields'); ME.E = null; if (ME.tab === 'me') ME.paint(); else ME.show('me'); return true }
  return false;
};
// ---------------- Journey ----------------
const meDay = t => new Date(t).toLocaleDateString(EJ.lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short' });
function meWon(ref) { let w = []; try { w = JSON.parse(localStorage.getItem('ej-me-won') || '[]') } catch (e) {} if (w.includes(ref)) return false; w.push(ref); try { localStorage.setItem('ej-me-won', JSON.stringify(w.slice(-50))) } catch (e) {} return true }
// the application page (layout from the boss's reference): left contact column, tabs, the 4-step Application card, Documents
function meCyOf(it) {
  if (it.cy) return { st: it.pend === 'withdraw' ? 'withdrawn' : it.cy.st, hist: it.cy.hist || [], result: it.cy.result };
  const m = ['submitted', 'reviewing', 'interview', 'offered', 'hired'][Math.max(0, Math.min(4, it.step || 0))];
  return { st: it.end && (it.step || 0) < 4 ? 'rejected' : m, hist: it.upd ? [{ st: m, t: it.upd }] : [], result: null };
}
const ME_PCT = { submitted: 10, reviewing: 25, shortlisted: 45, interview: 60, offered: 80, hired: 100, rejected: 100, withdrawn: 100 };
const meIco = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const MD_IC = { back: '<path d="m15 18-6-6 6-6"/>', user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.2-3.6 4-5.2 7-5.2s5.8 1.6 7 5.2"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>', phone: '<path d="M6.6 3.5h2.6l1.4 4-2 1.3a12 12 0 0 0 6.6 6.6l1.3-2 4 1.4v2.6a1.6 1.6 0 0 1-1.7 1.6A16.5 16.5 0 0 1 5 5.2 1.6 1.6 0 0 1 6.6 3.5Z"/>', pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>', ext: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>', up: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 20h16"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>' };
function meDetail(it) {
  const D = ME.D || {}, u = D.user || {}, P = D.profile || {}, c = meCyOf(it), st = c.st, end = ['rejected', 'withdrawn'].includes(st), road = ['submitted', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired'];
  const at = end ? Math.max(0, ...c.hist.filter(h => road.includes(h.st)).map(h => road.indexOf(h.st))) : road.indexOf(st), pct = end ? Math.max(10, ME_PCT[road[at]] || 10) : ME_PCT[st] || 10;
  const when = k => { const h = c.hist.filter(x => x.st === k).pop(); return h ? meDay(h.t) : '' };
  const ini = String(it.title || '?').replace(/[^\p{L} ]/gu, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'EJ';
  const last = Math.max(it.t || 0, ...c.hist.map(h => h.t || 0), it.upd || 0, it.cyT || 0);
  const tab = ME.dtab || 'over';
  const pt = (on, now, title, sub) => `<li class="${on ? 'is-done' : now ? 'is-now' : ''}"><i aria-hidden="true">${on ? meIco(MD_IC.check) : ''}</i><div><b>${esc(title)}</b>${sub || ''}</div></li>`;
  const step = (n, items) => `<div class="md-step"><h4>${esc(meT('d_s' + n))}</h4><ol>${items.join('')}</ol></div>`;
  const ix = k => road.indexOf(k), done = k => !end ? ix(k) < at || (st === 'hired' && k === 'hired') : ix(k) <= at && !(ix(k) === at && end && false);
  const sm = t => t ? `<small>${esc(t)}</small>` : '';
  const steps = [
    step(1, [pt(true, false, meT('d_sent'), sm(meDay(it.t))), pt(!!u.cv, false, meT('d_cv'), u.cv ? sm(meT('d_yes')) : `<a href="#me" data-tab-go="me">${esc(meT('d_addcv'))}</a>`)]),
    step(2, [pt(done('reviewing') || at > ix('reviewing'), st === 'reviewing', meT('cy_reviewing'), sm(when('reviewing'))), pt(done('shortlisted') || at > ix('shortlisted'), st === 'shortlisted', meT('cy_shortlisted'), sm(when('shortlisted')))]),
    step(3, [pt(at > ix('interview') || (end && at >= ix('interview')), st === 'interview', meT('cy_interview'), sm(when('interview'))), pt(!!c.result, false, meT('d_result'), c.result ? `<small>${c.result.s20}/20</small> <a href="#" data-me-dtab="time">${esc(meT('d_seeres'))}</a>` : '')]),
    step(4, [pt(at > ix('offered') || st === 'hired', st === 'offered', meT('cy_offered'), sm(when('offered'))), pt(st === 'hired', false, meT('cy_hired'), sm(when('hired')))])];
  const side = `<aside class="md-side">
    <button type="button" class="md-back" data-me-back>${meIco(MD_IC.back)}<span>${esc(meT('d_back'))}</span></button>
    <div class="md-logo" aria-hidden="true">${esc(ini)}</div><h2 class="md-title">${esc(it.title)}</h2><p class="md-kind">${esc(meT('k_' + (it.kind || 'open')))}</p>
    <h3 class="md-h">${esc(meT('d_contact'))}</h3>
    <ul class="md-contact"><li>${meIco(MD_IC.user)}<span>${esc(u.name || '')}</span></li>${P.email ? `<li>${meIco(MD_IC.mail)}<span>${esc(P.email)}</span></li>` : ''}${u.phone ? `<li>${meIco(MD_IC.phone)}<span>${esc(u.phone)}</span></li>` : ''}${P.district ? `<li>${meIco(MD_IC.pin)}<span>${esc(P.district)}, Rwanda</span></li>` : ''}</ul>
    <dl class="md-facts"><div><dt>${esc(meT('d_applied'))}</dt><dd>${esc(meDay(it.t))}</dd></div><div><dt>${esc(meT('d_last'))}</dt><dd>${esc(meDay(last))}</dd></div><div><dt>${esc(meT('d_ref'))}</dt><dd>${esc(it.ref || '—')}</dd></div><div><dt>${esc(meT('d_status'))}</dt><dd><span class="md-pill st-${st}">${esc(meT('cy_' + st))}</span></dd></div></dl></aside>`;
  const over = `<section class="md-card"><header><h3>${esc(meT('d_app'))}</h3><span class="md-chip ${end || st === 'hired' ? 'is-done' : ''}">${esc(meT(end || st === 'hired' ? 'd_done' : 'd_prog'))}</span></header>
      <p class="md-pct">${esc(meT('d_pct', { n: pct }))}</p><div class="md-bar"><i style="width:${pct}%"></i></div><div class="md-steps">${steps.join('')}</div></section>
    <section class="md-card"><header><h3>${esc(meT('d_docs'))}</h3><span class="md-chip ${u.cv ? 'is-done' : ''}">${esc(meT(u.cv ? 'd_ready' : 'd_pend'))}</span><a class="md-link" href="#me" data-tab-go="me">${esc(meT('d_go'))} ${meIco(MD_IC.ext)}</a></header>
      <div class="md-docs"><div><dt>${esc(meT('d_doc'))}</dt><dd>${esc(meT('d_cvname'))}</dd></div><div><dt>${esc(meT('d_up'))}</dt><dd>${u.cv ? esc(meT('d_yes')) : '—'}</dd></div><div><dt>${esc(meT('d_chk'))}</dt><dd>${(u.badges || []).length ? esc(meT('d_yes')) : esc(meT('d_no'))}</dd></div><div><dt>${esc(meT('d_cvname'))}</dt><dd><a class="md-link" href="#me" data-tab-go="me">${esc(meT(u.cv ? 'd_manage' : 'd_addcv'))}</a></dd></div></div>
      <h4 class="md-h4">${esc(meT('d_more'))}</h4><div class="md-up"><a class="md-browse" href="#me" data-tab-go="me">${meIco(MD_IC.up)}<span>${esc(meT('d_browse'))}</span></a><small>${esc(meT('d_pdf'))}</small></div></section>`;
  const time = it.cy ? meCyCard(it) : `<div class="md-card">${esc(meStep(it))}</div>`;
  return `<div class="md">${side}<div class="md-main"><nav class="md-tabs" role="tablist">${[['over', 'd_over'], ['time', 'd_time']].map(([k, l]) => `<button type="button" role="tab" data-me-dtab="${k}" aria-selected="${tab === k}">${esc(meT(l))}</button>`).join('')}</nav>${tab === 'time' ? time : over}</div></div>`;
}
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-me-back],[data-me-dtab],[data-me-jf2],[data-me-app]'); if (!t || !window.ME || !ME.root || !ME.root.contains(t)) return;
  if (t.matches('[data-me-back]')) { ME.app = null; ME.dtab = null; ME.crumb(); ME.paint(); scrollTo({ top: 0 }); return }
  if (t.matches('[data-me-dtab]')) { e.preventDefault(); ME.dtab = t.dataset.meDtab; buzz(6); ME.paint(); return }
  if (t.matches('[data-me-jf2]')) { ME.jf2 = t.dataset.meJf2; ME.app = null; $$('[data-me-jf2]', ME.root).forEach(x => x === t ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')); if (ME.tab !== 'journey') ME.show('journey'); else { ME.crumb(); ME.paint() } return }
  if (t.matches('[data-me-app]') && ME.tab === 'journey' && !ME.app && !e.target.closest('button,a,form,textarea,input,select')) { const it = (ME.J || []).find(x => x.ref === t.dataset.ref); if (!it || it.kind === 'course') return; ME.app = it.ref; ME.dtab = 'over'; buzz(8); ME.crumb(); ME.paint(); scrollTo({ top: 0 }) } });
const ME_CY = ['submitted', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected', 'withdrawn'];
function meCyCard(it) {
  const c = it.cy, st = it.pend === 'withdraw' ? 'withdrawn' : c.st, road = ME_CY.slice(0, 6), at = road.indexOf(st), end = st === 'rejected' || st === 'withdrawn';
  const last = end ? Math.max(0, ...((c.hist || []).filter(h => road.includes(h.st)).map(h => road.indexOf(h.st))), 0) : at;
  const when = k => { const h = (c.hist || []).filter(x => x.st === k).pop(); return h ? meDay(h.t) : '' };
  const open = ME.cyOpen === it.ref, apOpen = ME.apOpen === it.ref;
  return `<article class="me-card me-app me-cy ${st === 'hired' ? 'is-win' : ''} ${end ? 'is-end' : ''}" data-me-app data-ref="${esc(it.ref)}">
    <header><span class="me-kind">${esc(meT('k_' + (it.kind || 'open')))}</span><h2>${esc(it.title)}</h2><p class="me-muted">${esc(meT('j_sent', { d: meDay(it.t) }))} · <span class="me-ref">${esc(it.ref)}</span></p><span class="me-cyst cy-${st}">${esc(meT('cy_' + st))}</span></header>
    <ol class="me-track me-track6" style="--s:${end ? last : at}" aria-label="${esc(meT('cy_' + st))}">${road.map((k, i) => { const cur = end ? i === last : i === at; return `<li class="${i < (end ? last : at) ? 'is-done' : cur ? (end ? 'is-end' : 'is-now') : ''}"><i aria-hidden="true"></i><span>${esc(cur && end ? meT('cy_' + st) : meT('cy_' + k))}</span>${when(k) && i <= (end ? last : at) ? `<small>${esc(when(k))}</small>` : ''}</li>` }).join('')}</ol>
    ${c.result ? `<div class="me-cyres"><span>${esc(meT('cy_res'))}</span><b>${c.result.s20}<i>/20</i></b>${c.result.note ? `<p>${esc(c.result.note)}</p>` : ''}</div>` : ''}
    ${it.pend === 'withdraw' || (st === 'withdrawn') ? `<p class="me-muted me-crs-note">${esc(meT('cy_wd_sent'))}</p>` : ''}
    ${c.appeal ? `<p class="me-cyap ${c.appeal.st}">${esc(meT(c.appeal.st === 'sent' ? 'cy_ap_sent' : c.appeal.st === 'accepted' ? 'cy_ap_ok' : 'cy_ap_kept'))}${c.appeal.answer ? `<br><small>“${esc(c.appeal.answer)}”</small>` : ''}</p>` : it.pend === 'appeal' ? `<p class="me-cyap sent">${esc(meT('cy_ap_sent'))}</p>` : ''}
    ${st === 'rejected' && !c.appeal && it.pend !== 'appeal' ? (apOpen ? `<form class="me-cyform" data-me-appeal="${esc(it.ref)}"><textarea name="text" rows="3" maxlength="600" required minlength="15" placeholder="${esc(meT('cy_ap_ph'))}"></textarea><div class="me-cyrow"><button class="btn btn-p">${esc(meT('cy_ap_send'))}</button><button type="button" class="btn btn-g" data-me-apo="">${esc(meT('cy_cancel'))}</button></div></form>` : `<button type="button" class="btn btn-g" data-me-apo="${esc(it.ref)}">${esc(meT('cy_ap'))}</button>`) : ''}
    ${!end && st !== 'hired' && it.pend !== 'withdraw' ? (open ? `<div class="me-cyform"><p>${esc(meT('cy_wd_sure'))}</p><div class="me-cyrow"><button type="button" class="btn btn-p me-danger" data-me-wd="${esc(it.ref)}">${esc(meT('cy_wd'))}</button><button type="button" class="btn btn-g" data-me-wdo="">${esc(meT('cy_cancel'))}</button></div></div>` : `<button type="button" class="me-link" data-me-wdo="${esc(it.ref)}">${esc(meT('cy_wd'))}</button>`) : ''}
  </article>`;
}
async function meCyAct(ref, act, text) { try { await acApi('app-act', { ref, act, text }); buzz([6, 40, 6]); const j = await acApi('journey'); ME.J = j.items; ME.cyOpen = ME.apOpen = null; ME.paint() } catch (x) { buzz([30, 40, 30]); alertMe(x.message) } }
function alertMe(m) { const p = document.createElement('p'); p.className = 'me-err'; p.setAttribute('role', 'alert'); p.textContent = m; const a = document.querySelector('.me-apps'); if (a) { a.before(p); setTimeout(() => p.remove(), 5000) } }
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-me-jf],[data-me-wdo],[data-me-wd],[data-me-apo]'); if (!t || !window.ME) return;
  if (t.dataset.meJf !== undefined) { ME.jf = t.dataset.meJf; buzz(6); ME.paint(); return }
  if (t.dataset.meWdo !== undefined) { ME.cyOpen = t.dataset.meWdo || null; ME.paint(); return }
  if (t.dataset.meApo !== undefined) { ME.apOpen = t.dataset.meApo || null; ME.paint(); return }
  if (t.dataset.meWd) meCyAct(t.dataset.meWd, 'withdraw', '') });
document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('[data-me-appeal]'); if (!f) return; e.preventDefault(); meCyAct(f.dataset.meAppeal, 'appeal', f.elements.text.value) });
ME.draw.journey = () => {
  const J0 = ME.J || [], d = ME.app && J0.find(x => x.ref === ME.app); if (d) return meDetail(d);
  const g = ME.jf2 || '', inG = it => { const k = meCyOf(it).st; return !g || (g === 'prog' ? !['hired', 'rejected', 'withdrawn'].includes(k) : g === 'interview' ? k === 'interview' : g === 'offered' ? ['offered', 'hired'].includes(k) : true) };
  const J = J0.filter(inG);
  if (!ME.ready) return `<h1 class="me-h1">${esc(meT('j_h'))}</h1><div class="me-wait"><i></i><i></i></div>`;
  if (!J.length) return `<h1 class="me-h1">${esc(meT('j_h'))}</h1><div class="me-card me-empty" data-me-empty="journey"><div class="me-empty-art" aria-hidden="true">${ME_IC.journey}</div><p>${esc(meT('j_none'))}</p><button class="btn btn-p" type="button" data-tab-go="for-me">${esc(meT('j_find'))}</button></div>`;
  const steps = [0, 1, 2, 3, 4].map(i => meT('s' + i));
  const stOf = it => it.cy ? (it.pend === 'withdraw' ? 'withdrawn' : it.cy.st) : '', have = [...new Set(J.map(stOf).filter(Boolean))], f = ME.jf && have.includes(ME.jf) ? ME.jf : '';
  const chips = have.length ? `<div class="me-filters" role="group">${['', ...ME_CY.filter(k => have.includes(k))].map(k => `<button type="button" class="me-filter" data-me-jf="${k}" aria-pressed="${f === k}">${esc(meT(k ? 'cy_' + k : 'cy_all'))}${k ? ' · ' + J.filter(x => stOf(x) === k).length : ''}</button>`).join('')}</div>` : '';
  return `<h1 class="me-h1">${esc(meT('j_h'))}</h1><p class="me-muted me-lead">${esc(meT('j_p'))}</p>${chips}<div class="me-apps">${J.filter(it => !f || stOf(it) === f).map(it => {
    if (it.cy) return meCyCard(it);
    if (it.kind === 'course') { const cs = meCs(it), no = it.cs === 'no', note = it.job === '_notify' ? 'c_notify' : no ? 'c_no' : it.cs === 'noanswer' ? 'c_noans' : '';
      return `<article class="me-card me-app me-crs ${it.cs === 'enrolled' ? 'is-win' : ''} ${no ? 'is-end' : ''}" data-me-app data-ref="${esc(it.ref)}"><header><span class="me-kind">${esc(meT('k_course'))}</span><h2>${esc(it.title)}</h2><p class="me-muted">${esc(meT('j_sent', { d: meDay(it.t) }))}${it.upd ? ' · ' + esc(meT('j_upd', { d: meDay(it.upd) })) : ''}</p></header>
      ${it.job === '_notify' ? '' : `<ol class="me-track me-track3" style="--s:${cs}" aria-label="${esc(meStep(it))}">${[0, 1, 2].map(i => `<li class="${i < cs ? 'is-done' : i === cs ? (no ? 'is-end' : 'is-now') : ''}"><i aria-hidden="true"></i><span>${esc(i === cs && no ? meT('closed') : meT('c' + i))}</span></li>`).join('')}</ol>`}
      ${note ? `<p class="me-muted me-crs-note">${esc(meT(note))}</p>` : ''}</article>` }
    const st = Math.max(0, Math.min(4, it.step || 0)), won = st === 4 && !it.end, ended = it.end && st < 4;
    return `<article class="me-card me-app ${won ? 'is-win' : ''} ${ended ? 'is-end' : ''}" data-me-app data-step="${st}" data-ref="${esc(it.ref)}">
      <header><span class="me-kind">${esc(meT('k_' + (it.kind || 'open')))}</span><h2>${esc(it.title)}</h2><p class="me-muted">${esc(meT('j_sent', { d: meDay(it.t) }))}${it.ref ? ` · <span class="me-ref">${esc(it.ref)}</span>` : ''}</p></header>
      <ol class="me-track" style="--s:${st}" aria-label="${esc(meStep(it))}">${steps.map((l, i) => `<li class="${i < st ? 'is-done' : i === st ? (ended ? 'is-end' : 'is-now') : ''}"><i aria-hidden="true"></i><span>${esc(i === st && ended ? meT('closed') : l)}</span></li>`).join('')}</ol>
      ${won ? `<p class="me-win">${esc(meT('j_win'))}</p>${it.ref ? `<div class="me-rate" data-me-rate="${esc(it.ref)}"><span>${esc(meT('rt_h'))}</span><span class="me-stars" role="radiogroup" aria-label="${esc(meT('rt_h'))}">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="${(ME.rt || {})[it.ref] === n}" data-me-star="${n}" class="${((ME.rt || {})[it.ref] || 0) >= n ? 'on' : ''}">★</button>`).join('')}</span><small>${esc(meT('rt_p'))}</small></div>` : ''}` : ''}${it.upd ? `<p class="me-muted me-upd" data-me-upd>${esc(meT('j_upd', { d: meDay(it.upd) }))}</p>` : ''}</article>`;
  }).join('')}</div>`;
};
ME.after = ME.after || {};
ME.after.journey = p => {
  const w = $('.me-app.is-win', p); if (!w || !meWon(w.dataset.ref)) return;
  buzz([12, 50, 12, 50, 40]); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('div'); c.className = 'me-confetti'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = Array.from({ length: 28 }, (_, i) => `<i style="--x:${(Math.random() * 2 - 1).toFixed(2)};--d:${(Math.random() * .4).toFixed(2)}s;--h:${[262, 152, 42, 340][i % 4]}"></i>`).join('');
  w.append(c); setTimeout(() => c.remove(), 2200);
};
// ---------------- Alerts: built only from real events ----------------
const meOn = (P, k) => P[k] !== 'off';
function meAlerts(D) {
  const P = D.profile || {}, alr = Number(P.alr) || 0, out = [];
  if (meOn(P, 'al_new')) for (const x of meJobs(D) || []) if (x.created) out.push({ k: 'job', t: x.created, txt: meT('a_job', { t: x.title }), go: 'for-me' });
  if (meOn(P, 'al_step')) for (const it of ME.J || []) if (it.upd && (it.kind === 'course' ? it.cs !== 'new' : it.step > 0 || it.end)) out.push({ k: 'step', t: it.upd, txt: meT('a_step', { t: it.title, s: meStep(it) }), go: 'journey' });
  const q = D.quota; if (meOn(P, 'al_plan') && q && q.plan && q.plan.e && q.plan.e - Date.now() < 7 * 864e5 && q.plan.e > Date.now()) out.push({ k: 'plan', t: q.plan.e - 7 * 864e5, txt: meT('a_plan', { d: meDay(q.plan.e) }), go: 'me' });
  return out.sort((a, b) => b.t - a.t).map(a => ({ ...a, isNew: a.t > alr }));
}
ME.unread = () => ME.D && ME.ready ? meAlerts(ME.D).filter(a => a.isNew).length : 0;
ME.draw.alerts = D => {
  const P = D.profile || {}, A = ME.ready ? meAlerts(D) : [], n = A.filter(a => a.isNew).length;
  const sw = (k, on, dis) => `<button type="button" class="me-sw" role="switch" aria-checked="${on}" ${dis ? 'disabled' : `data-me-al="${k}"`}><span>${esc(meT(k))}${dis ? ` <small>${esc(meT('soon'))}</small>` : ''}</span><i aria-hidden="true"></i></button>`;
  return `<div class="me-head"><div><h1 class="me-h1">${esc(meT('a_h'))}</h1><p class="me-muted me-lead">${esc(meT('a_p'))}</p></div>${n ? `<button class="btn btn-g" type="button" data-me-readall>${esc(meT('a_read'))}</button>` : ''}</div>
    ${!ME.ready ? `<div class="me-wait"><i></i></div>` : A.length ? `<ul class="me-alerts">${A.map(a => `<li><button type="button" class="me-alert ${a.isNew ? 'is-new' : ''}" data-me-alert data-tab-go="${a.go}"><i class="me-ak me-ak-${a.k}" aria-hidden="true">${a.k === 'job' ? ME_IC['for-me'] : a.k === 'step' ? ME_IC.journey : ME_IC.me}</i><span>${esc(a.txt)}</span><small>${esc(meDay(a.t))}</small></button></li>`).join('')}</ul>` : `<p class="me-card me-muted">${esc(meT('a_none'))}</p>`}
    <section class="me-card me-set"><h2>${esc(meT('a_set'))}</h2>${sw('al_new', meOn(P, 'al_new'))}${sw('al_step', meOn(P, 'al_step'))}${sw('al_plan', meOn(P, 'al_plan'))}${sw('al_mail', false, true)}</section>`;
};
ME.more2 = async e => {
  if (e.target.closest('[data-me-readall]')) { const t = String(Date.now()); ME.D.profile = { ...(ME.D.profile || {}), alr: t }; buzz([6, 30, 6]); ME.frame(); acApi('profile', { alr: t }).catch(() => {}); return true }
  const s = e.target.closest('[data-me-al]'); if (s) { const k = s.dataset.meAl, on = s.getAttribute('aria-checked') !== 'true'; ME.D.profile = { ...(ME.D.profile || {}), [k]: on ? 'on' : 'off' }; buzz(6); ME.frame(); acApi('profile', { [k]: on ? 'on' : 'off' }).catch(() => {}); return true }
  return false;
};
// ---------------- Me: profile, CV, plan, saved, privacy, settings, about, sign out ----------------
const ME_PICK = { fields: 3, roles: 8, district: 1, shift: 1, start: 1, exp: 1, edu: 1, langs: 4, abroad: 5 };
function meChips(name, opts, sel) { return `<div class="me-chips" role="group">${opts.map(([v, l]) => `<button type="button" class="me-chipb" data-me-pick="${name}" data-v="${esc(v)}" aria-pressed="${sel.includes(v)}">${esc(l)}</button>`).join('')}</div>` }
function meEditor(D) {
  const E = ME.E, M = window.__EJMATCH || { fields: [] }, fs = meList(E.fields);
  const roleOpts = M.fields.filter(f => fs.includes(f.s)).flatMap(f => (f.r && f.r.length ? f.r : f.j.map(j => j.t))).filter((x, i, a) => a.indexOf(x) === i);
  const o = k => Object.entries(meT(k));
  const ctry = EJ.countries.filter(c => c.code !== 'RW').map(c => [c.code, c[EJ.lang] || c.en]);
  const sec = (id, h, body) => `<section class="me-ed-sec" data-me-sec="${id}"><h3>${esc(h)}</h3>${body}</section>`;
  return `<div class="me-card me-edit" data-me-edit>
    ${sec('fields', meT('m_work'), `<p class="me-q">${esc(meT('m_fields'))}</p>${meChips('fields', M.fields.map(f => [f.s, f.n]), fs)}<p class="me-q">${esc(meT('m_roles'))}</p>${roleOpts.length ? meChips('roles', roleOpts.map(r => [r, r]), meList(E.roles)) : `<p class="me-muted">${esc(meT('m_roles_none'))}</p>`}`)}
    ${sec('district', meT('m_where'), `<p class="me-q">${esc(meT('m_district'))}</p>${meChips('district', o('D'), [E.district])}<p class="me-q">${esc(meT('m_shift'))}</p>${meChips('shift', o('S'), [E.shift])}<p class="me-q">${esc(meT('m_start'))}</p>${meChips('start', o('ST'), [E.start])}`)}
    ${sec('exp', meT('m_about'), `<p class="me-q">${esc(meT('m_exp'))}</p>${meChips('exp', o('E'), [E.exp])}<p class="me-q">${esc(meT('m_edu'))}</p>${meChips('edu', o('ED'), [E.edu])}<p class="me-q">${esc(meT('m_langs'))}</p>${meChips('langs', o('L'), meList(E.langs))}`)}
    ${sec('abroad', meT('f_ab'), `<p class="me-q">${esc(meT('m_abroad'))}</p>${meChips('abroad', ctry, meList(E.abroad))}`)}
    ${sec('email', meT('m_contact'), `${!(D.user || {}).phone ? `<label class="me-in"><span>${esc(meT('m_phone'))}</span><input id="me-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16" placeholder="0788 123 456"></label>` : ''}<label class="me-in"><span>${esc(meT('m_name'))}</span><input id="me-name" name="name" maxlength="60" autocomplete="name" value="${esc(E.name)}"></label><label class="me-in"><span>${esc(meT('m_email'))}</span><input id="me-email" name="email" type="email" autocomplete="email" value="${esc(E.email)}"></label>`)}
    <p class="me-err" role="alert">${esc(ME.err || '')}</p>
    <div class="me-ed-bar"><button class="btn btn-g" type="button" data-me-edit-close>${esc(meT('m_cancel'))}</button><button class="btn btn-p" type="button" data-me-save>${esc(meT('m_save'))}</button></div></div>`;
}
ME.draw.me = D => {
  const u = D.user || {}, P = D.profile || {}, q = D.quota, sv = EJ.getSaved().length, on = EJ.hx && EJ.hx.on;
  if (ME.q.get('setup') && !ME.E) ME.E = { fields: P.fields || '', roles: P.roles || '', district: P.district || '', shift: P.shift || '', start: P.start || '', exp: P.exp || '', edu: P.edu || '', langs: P.langs || '', abroad: P.abroad || '', email: P.email || '', name: u.name || '' };
  const plan = !q ? meT('m_noplan') : q.unlimited ? meT('m_unl') : meT('m_left', { n: q.left });
  const planSub = q && q.plan ? `${esc(q.plan.n || '')} · ${esc(meT('m_until', { d: meDay(q.plan.e) }))}` : q ? esc(meT('m_free', { n: q.free })) : '';
  const pages = Object.entries(meT('pg'));
  return `<header class="me-who"><span class="me-av me-av-lg" aria-hidden="true">${esc(((u.name || '').match(/\b\p{L}/gu) || ['?']).slice(0, 2).join('').toUpperCase())}</span><div><h1 class="me-h1">${esc(u.name || '')}</h1><p class="me-muted">${esc(u.phone || '')} · ${esc(meT('since', { d: meDay(u.since || Date.now()) }))}</p></div></header>
    ${ME.E ? meEditor(D) : `<button class="me-row-btn me-card" type="button" data-me-setup="fields"><span><b>${esc(meT('m_edit'))}</b><small>${esc([P.roles, P.district && meT('D')[P.district]].filter(Boolean).join(' · ') || meT('work_h'))}</small></span>${meIc('arrow')}</button>`}
    ${(u.badges || []).length ? `<section class="me-card me-badges"><h2>${esc(meT('bd_h'))}</h2><div class="me-why">${u.badges.map(b => `<span class="me-chip me-badge">✓ ${esc((meT('BD') || {})[b.k] || b.k)}</span>`).join('')}</div><p class="me-muted">${esc(meT('bd_p'))}</p></section>` : ''}
    ${ME.saved ? `<p class="me-ok" role="status">✓ ${esc(ME.saved)}</p>` : ''}${!ME.E && ME.err ? `<p class="me-err" role="alert">${esc(ME.err)}</p>` : ''}
    <div class="me-grid2">
      <section class="me-card"><h2>${esc(meT('m_cv'))}</h2><p class="me-muted">${u.cv ? esc(u.cv) : esc(meT('m_cv_none'))}</p><div class="me-btns">${u.cv ? `<a class="btn btn-g" href="/api/account/cv" target="_blank" rel="noopener">${esc(meT('m_cv_see'))}</a>` : ''}<label class="btn btn-p">${esc(meT('m_cv_up'))}<input type="file" hidden accept="application/pdf,.pdf,.doc,.docx,image/jpeg,image/png,image/webp" data-me-cv></label></div></section>
      <section class="me-card"><h2>${esc(meT('m_plan'))}</h2><p class="me-plan"><b>${esc(plan)}</b></p>${planSub ? `<p class="me-muted">${planSub}</p>` : ''}</section>
      <section class="me-card"><h2>${esc(meT('m_saved_h'))}</h2><p class="me-muted">${esc(meT('m_saved_n', { n: sv }))}</p><button class="btn btn-g" type="button" data-me-where="saved">${esc(meT('m_saved_go'))}</button></section>
      <section class="me-card me-set"><h2>${esc(meT('m_set'))}</h2>
        <button type="button" class="me-sw" data-lang-btn><span>${esc(meT('lang'))}</span><span class="me-k">${EJ.lang.toUpperCase()}</span></button>
        <button type="button" class="me-sw" data-theme-btn><span>${esc(meT('theme'))}</span>${meIc('arrow')}</button>
        ${EJ.hx && EJ.hx.touch ? `<button type="button" class="me-sw" role="switch" aria-checked="${!!on}" data-me-vib><span>${esc(meT('m_vib'))}</span><i aria-hidden="true"></i></button>` : ''}</section>
    </div>
    <section class="me-card"><h2>${esc(meT('m_priv'))}</h2><p class="me-muted">${esc(meT('m_priv_p'))}</p><div class="me-btns"><button class="btn btn-g" type="button" data-me-export>${esc(meT('m_dl'))}</button></div>
      <details class="me-del"><summary>${esc(meT('m_del'))}</summary><p class="me-muted">${esc(meT('m_del_p'))}</p><form data-me-delform class="me-btns"><label class="me-in"><span>${esc(meT('m_del_pw'))}</span><input id="me-delpw" type="password" autocomplete="current-password" required></label><button class="btn me-danger">${esc(meT('m_del_go'))}</button></form></details></section>
    <section class="me-card"><h2>${esc(meT('m_about_h'))}</h2><div class="me-links">${pages.map(([u2, l]) => `<button type="button" class="me-link" data-me-sheet="${u2}">${esc(l)}${meIc('arrow')}</button>`).join('')}</div></section>
    <div class="me-btns me-outs"><button class="btn btn-g" type="button" data-me-signout>${esc(meT('signout'))}</button><button class="btn btn-g" type="button" data-me-outall title="${esc(meT('m_out_all_p'))}">${esc(meT('m_out_all'))}</button></div>`;
};
ME.after.me = p => { const s0 = ME.q.get('setup'); if (!s0 || !ME.E) return; const s = ({ phone: 'email' })[s0] || s0; const el = $(`[data-me-sec="${s}"]`, p); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); if (s0 === 'phone') { const i = $('#me-phone', p); if (i) setTimeout(() => i.focus(), 400) } };
ME.sheet = async url => {
  ME.sheetClose(); buzz(6);
  const box = document.createElement('div'); box.className = 'me-sheet'; box.setAttribute('data-me-sheetbox', ''); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  box.innerHTML = `<div class="me-sheet-bg" data-me-sheetclose></div><div class="me-sheet-in"><div class="me-sheet-bar"><button class="me-ib" type="button" data-me-sheetclose aria-label="${esc(meT('m_cancel'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="me-sheet-body"><div class="me-wait"><i></i><i></i></div></div></div>`;
  document.body.append(box); document.body.style.overflow = 'hidden';
  const L = EJ.lang === 'en' ? '' : '/' + EJ.lang;
  try { const r = await fetch(L + url, { headers: { 'X-EJ-Sheet': '1' } }); const d = new DOMParser().parseFromString(await r.text(), 'text/html'), m = d.querySelector('main');
    $$('script', m).forEach(x => x.remove()); $('.me-sheet-body', box).innerHTML = ''; $('.me-sheet-body', box).append(document.adoptNode(m)) }
  catch (e) { $('.me-sheet-body', box).innerHTML = `<p class="me-off">${esc(meT('offline'))}</p>` }
  const c = $('[data-me-sheetclose]', $('.me-sheet-bar', box)); c && c.focus();
  box.addEventListener('click', e => { if (e.target.closest('[data-me-sheetclose]')) return ME.sheetClose(); const a = e.target.closest('a[href]'); if (a && a.origin === location.origin && !a.pathname.startsWith('/api/') && !/\/me\//.test(a.pathname)) { e.preventDefault(); ME.sheet(a.pathname.replace(/^\/(rw|fr)(?=\/)/, '')) } });
};
ME.sheetClose = () => { const b = $('[data-me-sheetbox]'); if (b) { b.remove(); document.body.style.overflow = '' } };
ME.more3 = async e => {
  const t = e.target;
  if (t.closest('[data-me-sheetclose]')) { ME.sheetClose(); return true }
  const sh = t.closest('[data-me-sheet]'); if (sh) { ME.sheet(sh.dataset.meSheet); return true }
  const pk = t.closest('[data-me-pick]'); if (pk && ME.E) {
    const k = pk.dataset.mePick, v = pk.dataset.v, max = ME_PICK[k] || 1;
    if (max === 1) ME.E[k] = ME.E[k] === v ? '' : v;
    else { let l = meList(ME.E[k]); l = l.includes(v) ? l.filter(x => x !== v) : l.length < max ? l.concat(v) : l; ME.E[k] = l.join(','); if (k === 'fields') { const M = window.__EJMATCH || { fields: [] }, ok = new Set(M.fields.filter(f => l.includes(f.s)).flatMap(f => (f.r && f.r.length ? f.r : f.j.map(j => j.t)))); ME.E.roles = meList(ME.E.roles).filter(r => ok.has(r)).join(',') } }
    buzz(4); const y = scrollY; ME.paint(); scrollTo({ top: y }); return true }
  if (t.closest('[data-me-edit-close]')) { ME.E = null; ME.q.delete('setup'); ME.paint(); return true }
  if (t.closest('[data-me-save]')) {
    const n = $('#me-name'), em = $('#me-email'), ph = $('#me-phone'); if (n) ME.E.name = n.value.trim(); if (em) ME.E.email = em.value.trim();
    const btn = t.closest('[data-me-save]'); btn.disabled = true;
    try { if (ph && ph.value.trim()) await acApi('phone', { phone: ph.value.trim() }); await acApi('profile', { ...ME.E, done: '1' }); ME.D = await acApi('me'); ME.E = null; ME.err = ''; ME.q.delete('setup'); ME.saved = meT('m_saved'); buzz([8, 40, 8]); setTimeout(() => { ME.saved = ''; if (ME.tab === 'me') ME.paint() }, 2600) }
    catch (x) { ME.err = x.message; buzz([30, 40, 30]) }
    ME.frame(); return true }
  if (t.closest('[data-me-export]')) {
    try { const r = await fetch('/api/account/export', { credentials: 'same-origin' }); const b = await r.blob(), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'elite-jobs-my-data.json'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 2000); buzz(8) } catch (x) {}
    return true }
  if (t.closest('[data-me-vib]')) { EJ.hx.set(!EJ.hx.on); buzz(10); ME.paint(); return true }
  if (t.closest('[data-me-outall]')) { try { await acApi('logout-all', {}) } catch (x) {} return ME.signout(), true }
  return false;
};
window.ME = ME;
EJ.matchData().then(m => { window.__EJMATCH = m; if (ME.root) ME.paint() }).catch(() => {});
ME.init(document);

document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('[data-me-star]'); if (!b) return; const box = b.closest('[data-me-rate]'), ref = box.dataset.meRate, n = +b.dataset.meStar;
  try { await acApi('rate', { ref, stars: n }); ME.rt = { ...(ME.rt || {}), [ref]: n }; buzz([6, 30, 6]); toast(meT('rt_ok')); ME.paint() } catch (x) { buzz([30, 40, 30]) } });
