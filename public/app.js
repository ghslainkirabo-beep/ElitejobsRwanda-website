/* Elite Jobs Rwanda — the app layer.
   Makes the site feel like an app: instant page changes with a "magic move" (SPA),
   installable and offline (PWA), language and theme switches, WhatsApp sheets. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const S = window.SITE || { whatsapp: [], phones: [], email: '' };
const store = { get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} } };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// a page or sheet change with the smooth transition; an interrupted transition is ignored quietly
const vt = fn => { if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) return fn(); try { const t = document.startViewTransition(fn); [t.ready, t.finished, t.updateCallbackDone].forEach(x => x && x.catch(() => {})) } catch (e) { fn() } };
// ---- haptics: Android/Huawei vibrate fully; iPhone (iOS 18+) gets real taptic ticks through a hidden native switch; anyone can turn it off ----
const HX = (() => {
  let on = true; try { on = localStorage.getItem('ej-haptics') !== 'off' } catch (e) {}
  const touch = matchMedia('(pointer:coarse)').matches, canVib = typeof navigator.vibrate === 'function';
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let lb = null; const mk = () => { if (lb || !document.body) return lb; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.id = 'ej-hx'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true');
    lb = document.createElement('label'); lb.htmlFor = 'ej-hx'; lb.setAttribute('aria-hidden', 'true'); [i, lb].forEach(x => { x.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none' }); document.body.append(i, lb); return lb };
  return { touch, ios, canVib, get on() { return on }, kind: touch ? (canVib ? 'vib' : ios ? 'ios' : '') : '',
    set(v) { on = !!v; try { localStorage.setItem('ej-haptics', on ? 'on' : 'off') } catch (e) {} },
    play(p = 8) { if (!on || !touch) return; const ua = navigator.userActivation; if (ua && !ua.hasBeenActive) return;
      try { if (canVib) return navigator.vibrate(p); if (ios && mk()) { const n = Array.isArray(p) ? Math.min(3, Math.ceil(p.length / 2)) : 1; lb.click(); for (let k = 1; k < n; k++) setTimeout(() => lb.click(), k * 95) } } catch (e) {} } };
})();
const buzz = (p = 8) => HX.play(p); // only after the visitor has touched the page
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------- languages: English first; Kinyarwanda and French ----------------
// Kinyarwanda and French texts should be checked by a native speaker before launch.
const T = {
  rw: {
    'bo.badge': 'Byihutirwa', 'bo.apply': 'Saba ubu', 'bo.until': 'birangira {d}', 'bo.banner': 'Uyu mwanya urashaka abakozi byihuse', 'bo.places': 'imyanya {n}',
    'nav.training': 'Amahugurwa', 'tr.eye': 'Amahugurwa n’amasomo', 'tr.h': 'Iga ubumenyi. Ubone akazi.', 'tr.p': 'Amasomo magufi kandi ngiro ku kazi abakoresha badusaba. Iyandikishe mu munota umwe — umuntu wo mu itsinda ryacu araguhamagara akwemeze umwanya.', 'tr.c1': 'Reba amasomo', 'tr.now': 'Amasomo afunguye kwiyandikisha', 'tr.load': 'Amasomo arimo kuza…', 'tr.soon': 'Amasomo mashya arimo gutegurwa', 'tr.soonp': 'Tubwire icyo wifuza kwiga. Tuzaguhamagara isomo rikimara gufungura.', 'tr.what': 'Wifuza kwiga iki?', 'tr.ok': 'Itsinda ryacu rishobora kumpamagara ku masomo.', 'tr.tell': 'Mbwira isomo nirifungura', 'tr.s1': 'Hitamo isomo', 'tr.s1p': 'Reba ibyo uziga, igihe ritangira n’aho ribera.', 'tr.s2': 'Iyandikishe', 'tr.s2p': 'Kuri konti yawe, mu munota umwe.', 'tr.s3': 'Turaguhamagara', 'tr.s3p': 'Itsinda ryacu rikwemeza umwanya rigasubiza ibibazo byawe.', 'tr.s4': 'Iga, ubone akazi', 'tr.s4p': 'Soza isomo; tukugeza ku kazi kabikeneye.',
    'ab.c1': 'Reba akazi ko mu mahanga', 'ab.c2': 'Tubwire aho wifuza gukorera', 'ab.nowp': 'Buri kazi ni itike: aho kari, umushahara n’igihe karangirira. Kanda ku kazi ugasome kose mbere yo gusaba.', 'ab.nonep2': 'Akazi gashya ko mu mahanga kagaragara hano mbere. Tubwire hepfo aho wifuza gukorera, tuzaguhamagara akazi kaho nigafunguka.', 'ab.where2': 'Aho ushobora gukorera', 'ab.where2p': 'Isaha yaho ubu, amafaranga bishyuramo n’ururimi rukoreshwa ku kazi. Kanda ku gihugu urebe akazi kaho.', 'ab.how': 'Uko bigenda', 'ab.howp': 'Intambwe zimwe n’iz’akazi ko i Kigali — ariko hari byinshi byo gutegura mbere yo kugenda.', 'ab.s1': 'Saba hano', 'ab.s1p': 'Hitamo akazi ko mu mahanga wohereze ifishi ngufi, hamwe n’amafoto yawe.', 'ab.s2': 'Turaguhamagara', 'ab.s2p': 'Umuntu wo mu ikipe yacu araguhamagara muganire ku kazi n’igihugu.', 'ab.s3': 'Ikiganiro cy’akazi', 'ab.s3p': 'Ngwino mu kiganiro ku biro byacu, BK Arena, i Kigali.', 'ab.s4': 'Tegura impapuro zawe', 'ab.s4p': 'Pasiporo, icyemezo cy’uko utakatiwe, isuzuma ry’ubuzima — urutonde ruri hepfo.', 'ab.s5': 'Soma amasezerano, hanyuma ugende', 'ab.s5p': 'Umushahara, amasaha, icumbi n’itike byanditse mu rurimi wumva.', 'ab.real': 'Akazi nyakuri cyangwa ak’ikinyoma?', 'ab.realp': 'Akazi kenshi ko mu mahanga ni nyakuri. Ibi ni ibimenyetso bibitandukanya.', 'ab.okh': 'Akazi nyakuri', 'ab.ok1': 'Amasezerano yanditse mbere yo kugenda, mu rurimi wumva', 'ab.ok2': 'Izina n’aderesi by’umukoresha, ushobora kugenzura', 'ab.ok3': 'Umushahara, amasaha, icumbi n’itike byanditse', 'ab.ok4': 'Viza y’akazi — si viza y’ubukerarugendo — ku kazi', 'ab.ok5': 'Ugumana pasiporo yawe', 'ab.noh': 'Ibimenyetso byo kwitondera', 'ab.no1': 'Umuntu agusaba amafaranga ngo akubonere akazi', 'ab.no2': 'Amasezerano y’umunwa gusa — nta yanditse', 'ab.no3': 'Bakubwira kugenda na viza y’ubukerarugendo “ukazashaka akazi uri yo”', 'ab.no4': 'Umushahara uri hejuru cyane, no kukwihutisha kugenda', 'ab.no5': 'Umuntu ushaka kugumana pasiporo yawe', 'ab.readyp2': 'Kanda kuri buri kimwe iyo cyiteguye. Ibyo wakanzeho biguma kuri iyi telefoni.', 'ab.askh': 'Tubwire aho wifuza gukorera', 'ab.emph': 'Urashaka abakozi bo mu Rwanda?', 'ab.empp': 'Abakoresha n’ibigo byo mu mahanga: tubwire akazi, igihugu n’umubare w’abantu mukeneye. Tubashakira, tukabagenzura kandi tukabakoresha ikiganiro i Kigali.', 'ab.empm': 'Twandikire', 
    'ab.rw': 'Mu Rwanda', 'ab.nav': 'Mu mahanga', 'ab.navs': 'Akazi ko hanze y’u Rwanda', 'ab.nav2': 'Akazi mu mahanga', 'ab.h': 'Kora mu mahanga.', 'ab.p': 'Akazi ko hanze y’u Rwanda, gashyirwaho n’ikipe yacu i Kigali. Saba mu buryo bumwe bworoshye — umuntu wo mu ikipe yacu araguhamagara.', 'ab.now': 'Akazi ko mu mahanga gafunguye', 'ab.none': 'Nta kazi ko mu mahanga gafunguye ubu.', 'ab.nonep': 'Akazi gashya ko mu mahanga kagaragara hano mbere. Tubwire aho wifuza gukorera, tuzakumenyesha akazi kaho nigafunguka.', 'ab.where': 'Wifuza gukorera he?', 'ab.what': 'Akazi ukora', 'ab.send': 'Ohereza ku ikipe yacu', 'ab.name': 'Izina n’irindi zina', 'ab.phone': 'Nimero ya telefoni', 'ab.ready': 'Mbere yo kugenda', 'ab.readyp': 'Ibyo umuntu wese ugiye gukora mu mahanga akwiye kuba afite.',
    'gx.p': 'Komeza umanure — iyi myanya yose irafunguye ubu.', 'gx.all': 'Reba imyanya yose ifunguye', 'nav.careers': 'Imyuga', 'nav.guides': 'Inama', 'cx.h': 'Menya imyuga yo mu Rwanda.', 'cx.p': 'Imirimo yose dushyiramo abantu: uko imeze, ibyo abakoresha basaba, n’uko watangira. Bona uwawe, hanyuma udusigire nimero yawe.', 'gd.h': 'Inama ku bashaka akazi', 'gd.p': 'Ibisomwa bigufi kandi bifatika: CV, ikiganiro cy’akazi, icyumweru cya mbere no kwirinda uburiganya.', skip: 'Jya ku bikubiyemo', theme: 'Urumuri cyangwa umwijima', 'nav.saved': 'Ibyo wabitse', 'nav.urgent': 'Byihutirwa', 'u.tag': 'Abakozi bakenewe uyu munsi', 'u.h': 'Akazi kihutirwa', 'u.p': 'Abakoresha bakeneye abantu ubu. Kanda ku kazi usabe mu ntambwe 3 ngufi.', 'u.apply': 'Saba ubu', 'u.all': 'Akazi kose kihutirwa', 'u.view': 'Reba akazi kose kihutirwa', 'u.pick': 'Kanda ku kazi ushaka', 'u.close': 'Funga', 'u.see': 'Reba yose', 'u.share': 'Sangiza', 'cn.h': 'Umwuga mwiza wose utangirira ku kiganiro kimwe cy’ukuri.', 'cn.p': 'Elite Jobs Rwanda ibereyeho icyo kiganiro. Tubwire uwo uri we n’ibyo ushoboye — tuzakubwira aho ukwiye. I Kigali, kuva ku wa Mbere kugeza ku wa Gatandatu.', 'cn.d1': 'Ndashaka akazi', 'cn.d1p': 'Saba mu bice bine bigufi. Umuntu nyawe wo mu ikipe yacu araguhamagara — si imashini.', 'cn.d2': 'Ndashaka abakozi', 'cn.d2p': 'Tubwire imyanya n’umubare w’abantu. Turabashaka, tukabagenzura, tukabaha urutonde rw’abakwiye.', 'cn.d3': 'Mfite ikibazo', 'cn.d3p': 'Ubufatanye, itangazamakuru, CV yo kohereza, cyangwa ikindi. Twandikire — buri email isomwa n’umuntu.', 'cn.hire': 'Saba abakozi', 'cn.l': 'Imirongo itaziguye', 'cn.lp': 'Kuva ku wa Mbere kugeza ku wa Gatandatu, mu masaha y’akazi. Nituticyakira, turaguhamagara.', 'cn.wa': 'WhatsApp — ku bakoresha n’abafatanyabikorwa', 'cn.b': 'Ibyo twemera', 'cn.b1': 'Impano ziri hose. Amahirwe si ko ari hose.', 'cn.b1p': 'Abantu benshi basigaje gusa kumenyekanishwa ku kazi bagenewe. Ni twe tubamenyekanisha.', 'cn.b2': 'CV ni incamake. Umuntu ni inkuru.', 'cn.b2p': 'Niyo mpamvu tuguhamagara aho kugukuramo.', 'cn.b3': 'Akazi gakwiye ntikaguhemba gusa. Gahindura uwo uba we.', 'cn.b3p': 'Ntituzuza imyanya gusa. Dushyira abantu aho bakurira.', 'cn.q': 'Ikibazo si ukumenya niba witeguye akazi. Ni ukumenya niba akazi kakwiteguye.', 'cn.explore': 'Menya imyuga', 'cn.promise': 'Nimero yawe ikoreshwa gusa kukuvugisha ku kazi — ntigurishwa, ntisangizwa utabyemeye.', 'sh.h': 'Sangiza abandi aka kazi', 'sh.copy': 'Koporora umurongo', 'sh.save': 'Bika ifoto y’akazi', 'sh.saveP': 'Ifoto yo gushyira kuri status cyangwa story', 'sh.more': 'Izindi porogaramu', 'sh.moreP': 'Instagram, Snapchat n’izindi', 'u.ends': 'Birangira mu', 'u.note': 'Akazi kihutirwa gafunga iyo umukoresha abonye abo akeneye.', 'u.full': 'Cyuzuye', 'u.fullp': 'Aka kazi kabonye abagasaba bose gakeneye. Reba akandi kazi.', 'u.s1': 'Wowe', 'u.s2': 'Uburambe', 'u.s3': 'Amafoto', 'u.c1': 'Ibikwerekeye', 'u.c2': 'Uburambe bwawe', 'u.c3': 'Amafoto n’impapuro', 'u.c3p': 'Amafoto asobanutse yafashwe na telefoni arahagije.', 'u.back': 'Subira inyuma', 'u.next': 'Komeza', 'u.submit': 'Ohereza', 'u.ok': 'Ubusabe bwoherejwe', 'u.okp': 'Itsinda ryacu rizaguhamagara vuba. Gumana telefoni yawe hafi.', 'path.h': 'Aho akazi gashobora kukugeza', 'path.p': 'Uko abantu bakunze kuzamuka bava ku mwanya umwe bajya ku wundi. Kanda ku mwanya urebe inzira yawo.', 'path.c0': 'Tangirira hano', 'path.c1': 'Ongera ubumenyi', 'path.c2': 'Yobora itsinda', 'path.c3': 'Yobora ikigo', 'job.day': 'Umunsi usanzwe', 'job.bring': 'Mbere yo gusaba', 'job.bringp': 'Tegura ibi. Bigenzure uko ubibonye; uru rutonde ruguma muri telefoni yawe.', 'job.next': 'Aho bishobora kukugeza', 'job.save': 'Bika', 'job.share': 'Sangiza', 'saved.h': 'Ibyo wabitse', 'saved.p': 'Akazi, ibyiciro n’imirimo wabitse kuri iki gikoresho. Saba igihe witeguye.', 'saved.none': 'Nta kintu urabika. Kanda ku mutima ku kazi, ku cyiciro cyangwa ku murimo kugira ngo ubibike hano.', 'saved.v': 'Imyanya', 'saved.f': 'Ibyiciro', 'saved.k': 'Imirimo', 'saved.j': 'Akazi', 'kf.save': 'Bika iki cyiciro', 'kf.saved': 'Byabitswe', 'emp.build': 'Tegura ubusabe bw\u2019abakozi', 'b.h': 'Tegura ubusabe bw\u2019abakozi', 'b.p': 'Hitamo imyanya n\u2019umubare w\u2019abantu mukeneye. Ubutumwa bwiyandika ubwabwo; bwohereze kuri WhatsApp cyangwa kuri email.', 'b.biz': 'Izina ry\u2019ikigo', 'b.where': 'Aho ari', 'b.when': 'Itariki yo gutangira', 'b.notes': 'Ibindi', 'b.wa': 'Ohereza kuri WhatsApp', 'b.mail': 'Ohereza kuri email', 'b.hint': 'Ongeraho nibura umuntu umwe kugira ngo wohereze ubusabe.', 'nav.home': 'Ahabanza', 'nav.jobs': 'Akazi', 'nav.employers': 'Ku bakoresha', 'nav.contact': 'Twandikire', 'nav.privacy': 'Ibanga', 'nav.terms': 'Amategeko', 'c.p2': 'Umuntu nyawe arakwakira — twandikire, uduhamagare, utwoherereze email cyangwa udusure.', 'tk.chat': 'Tuganire', 'tk.tap': 'Kanda uhamagare', 'c.email2': 'Email', 'tk.visit': 'Dusure', 'tk.cb': 'Tusigire nimero — turaguhamagara', 'tk.ch': 'Kurikira channel yacu ya WhatsApp',
    'cta.wa': 'Tuvugane kuri WhatsApp', 'cta.msg': 'Twandikire', 'cta.msgapply': 'Saba ubu', 'cta.waapply': 'Saba kuri WhatsApp', apply: 'Saba', all: 'Byose', close: 'Funga', install: 'Shyira porogaramu muri telefoni',
    'jb.eye': 'Imirimo mu Rwanda', 'jb.h': 'Imyanya y’akazi ifunguye mu Rwanda', 'jb.p': 'Imyanya ishyirwaho n’ikipe yacu i Kigali, buri umwe werekana igihe gisigaye. Ntiwabonye uwawe? Tubwire icyo ukora, tuzaguhamagara nufunguka.', 'jb.see': 'Reba imyanya yose', 'jb.tell': 'Mbwira nufunguka', 'jb.abroad': 'Imirimo hanze', 'jb.safe': 'Iri tangazo ni ukuri?', 'jb.vh': 'Imyanya ifunguye', 'jb.roles': 'Imirimo dushakira abantu', 'jb.rp': 'Ubu ni ubwoko bw’imirimo dushakira abantu, si imyanya ifunguye. Tubwire icyo ukora, tuzaguhamagara umwe nufunguka.', 'kc.p': 'Hitamo urwego. Buri karita ifite imirimo yarwo —', 'kc.f': 'inzego', 'kc.all': 'Reba inzego zose', 'kc.k': 'ubwoko bw’imirimo', 'kf.open': 'Birafunguye ubu', 'kf.openp': 'Saba mu bice bine bigufi. Turaguhamagara.', 'kf.allp': 'Kanda umwe usabe. Tubika ubusabe bwawe tukaguhamagara iyo umwanya ubonetse.', 'kf.ask': 'Ibyo abakoresha basaba', 'kf.prev': 'Urwego rubanza', 'kf.next': 'Urwego rukurikira', 'f.end': 'Saba mu bice bine bigufi.', 'f.go': 'Shakisha', 'f.again': 'Ongera urebe',
    'ft.days': 'Ku wa Mbere – ku wa Gatandatu', 'job.posted': 'Yashyizweho', 'job.until': 'irafunguye kugeza', 'ft.reach': 'Twandikire', 'ft.general': 'Ibibazo n’abakoresha', 'ft.hr': 'CV n’abashaka akazi', 'ft.site': 'Ahandi', 'ft.follow': 'Dukurikire', 'ft.channel': 'Umuyoboro wa WhatsApp', 'ft.map': 'Fungura ku ikarita', 'ft.open': 'Amasaha dukoreraho',
    'hero.h': 'Bona akazi kawe gakurikira i Kigali.', 'hero.p': 'Dushakira abantu akazi mu mahoteli, za resitora, ibiro n’ibigo by’ubwikorezi i Kigali. Hitamo umwanya, udusigire izina na nimero yawe, ibindi tubikurikirane.',
    'hero.jobs': 'Reba imyanya ihari', 'hero.seek': 'Abashaka akazi', 'st.jobs': 'Imirimo yatangajwe', 'st.cos': 'Ibigo bishaka abakozi', 'st.seekers': 'Abashaka akazi', 'st.hired': 'Abahawe akazi', 'ctl.prev': 'Ibibanjirije', 'ctl.next': 'Ibikurikira', 'ctl.pause': 'Hagarika', 'ctl.play': 'Tangira', 'facts.roles': 'imyanya ifunguye', 'facts.areas': 'ibice by’akazi', 'facts.where': 'n’ahandi mu Rwanda',
    'jobs.h': 'Imyanya ifunguye', 'jobs.p': 'Imyanya yose iri hano irakinguye ubu. Kanda ku mwanya urebe ibyo usabwa n’uko wasaba.', 'jobs.none': 'Nta mwanya uhuye n’ibyo washakishije. Gerageza irindi jambo, cyangwa utwandikire utubwire icyo ushaka.',
    'match.h': 'Ntuzi umwanya ukubereye?', 'match.p': 'Hitamo icyo ushoboye cyane, tukwereke imyanya wahera ho.', 'match.a': 'Kwakira abakiriya', 'match.as': 'Amahoteli, utubari, za resitora', 'match.b': 'Imibare na mudasobwa', 'match.bs': 'Kwakira amafaranga, inyandiko, kwakira abantu', 'match.c': 'Kuyobora itsinda', 'match.cs': 'Amatsinda y’akazi', 'match.d': 'Akazi ko kugenda', 'match.ds': 'Gutwara imodoka no gucuruza', 'match.r': 'Imyanya yo kureba mbere:',
    'how.h': 'Uko gusaba bikorwa', 'how.1': 'Hitamo umwanya', 'how.1p': 'Reba imyanya ifunguye uhitemo ukubereye.', 'how.2': 'Twandikire', 'how.2p': 'Kanda “Saba” udusigire izina na nimero ya telefoni. Ushobora no kuduhamagara.', 'how.3': 'Ohereza CV utangire', 'how.3p': 'Tugusaba CV, tugategura ikiganiro cy’akazi, tukaguhuza n’umukoresha.',
    'emp.h': 'Mukeneye abakozi? Tubwire abo mushaka.', 'emp.1': 'Abakozi bo mu tubari, resitora, amahoteli, ibiro, abacuruzi n’abashoferi', 'emp.2': 'Dushaka abakandida, tukabagenzura, tukaboherereza abatoranyijwe', 'emp.3': 'Umuntu umwe cyangwa itsinda ryose, i Kigali no mu Rwanda hose', 'emp.wa': 'Saba abakozi kuri WhatsApp', 'emp.mail': 'Twandikire kuri email',
    'c.h': 'Tuvugane', 'c.p': 'Twandikire, uduhamagare cyangwa utwoherereze email. Dusubiza mu masaha y’akazi, kuva ku wa mbere kugeza ku wa gatandatu.', 'c.call': 'Hamagara', 'c.email': 'Ohereza CV kuri email', 'c.cv': 'Ohereza CV kuri email',
    'job.what': 'Akazi', 'job.need': 'Ibyo usabwa', 'job.more': 'Indi myanya isa nawo', 'job.apply': 'Saba uyu mwanya', 'job.applyp': 'Saba mu bice 4 bigufi. Turaguhamagara — nta WhatsApp ikenewe.',
    'off.h2': 'Nta interineti ufite.', 'off.p2': 'Elite Jobs ikenera interineti kugira ngo yerekane akazi gashya kandi yohereze ubusabe. Impapuro wafunguye mbere ziracyakora — ziri hepfo.', 'off.retry': 'Ongera ugerageze', 'off.saved': 'Byabitswe kuri iki gikoresho', 'off.auto': 'Uru rupapuro rwisubiza ubwarwo interineti nigaruka.', 'off.h': 'Nta interineti ufite', 'off.p': 'Impapuro wafunguye mbere ziracyakora. Jya kuri interineti urebe imyanya mishya.',
    'sheet.wa': 'Hitamo nimero ya WhatsApp', 'sheet.call': 'Hitamo nimero yo guhamagara'
  },
  fr: {
    'bo.badge': 'Urgent', 'bo.apply': 'Postuler', 'bo.until': 'clôture le {d}', 'bo.banner': 'Ce poste recrute en urgence', 'bo.places': '{n} postes',
    'nav.training': 'Formations', 'tr.eye': 'Formations et cours', 'tr.h': 'Apprenez le métier. Trouvez l’emploi.', 'tr.p': 'Des cours courts et pratiques pour les métiers que les employeurs nous demandent. Inscrivez-vous en une minute — une personne de notre équipe vous appelle pour confirmer votre place.', 'tr.c1': 'Voir les cours', 'tr.now': 'Inscriptions ouvertes', 'tr.load': 'Chargement des cours…', 'tr.soon': 'De nouveaux cours se préparent', 'tr.soonp': 'Dites-nous ce que vous voulez apprendre. Nous vous appellerons dès qu’un cours ouvre.', 'tr.what': 'Que voulez-vous apprendre ?', 'tr.ok': 'Notre équipe peut m’appeler au sujet des cours.', 'tr.tell': 'Prévenez-moi quand un cours ouvre', 'tr.s1': 'Choisissez un cours', 'tr.s1p': 'Voyez ce que vous apprendrez, quand et où.', 'tr.s2': 'Inscrivez-vous', 'tr.s2p': 'Depuis votre compte, en moins d’une minute.', 'tr.s3': 'Nous vous appelons', 'tr.s3p': 'Notre équipe confirme votre place et répond à vos questions.', 'tr.s4': 'Apprenez et soyez embauché', 'tr.s4p': 'Terminez le cours ; nous vous proposons aux emplois qui le demandent.',
    'ab.c1': 'Voir les offres à l’étranger', 'ab.c2': 'Dites-nous où vous voulez travailler', 'ab.nowp': 'Chaque offre est un billet : où, combien, et quand elle ferme. Touchez-en une pour tout lire avant de postuler.', 'ab.nonep2': 'Les nouvelles offres à l’étranger apparaissent ici en premier. Dites-nous plus bas où vous aimeriez travailler : nous vous appelons quand une offre s’y ouvre.', 'ab.where2': 'Où vous pourriez travailler', 'ab.where2p': 'L’heure là-bas maintenant, la monnaie du salaire et la langue au travail. Touchez un pays pour voir ses offres.', 'ab.how': 'Comment ça marche', 'ab.howp': 'Les mêmes étapes qu’un emploi à Kigali — avec plus à préparer avant de partir.', 'ab.s1': 'Postulez ici', 'ab.s1p': 'Choisissez une offre à l’étranger et envoyez le court formulaire, avec vos photos.', 'ab.s2': 'Nous vous appelons', 'ab.s2p': 'Une personne de notre équipe vous appelle pour parler du poste et du pays.', 'ab.s3': 'Entretien', 'ab.s3p': 'Venez pour l’entretien à notre bureau, BK Arena, Kigali.', 'ab.s4': 'Préparez vos papiers', 'ab.s4p': 'Passeport, casier judiciaire, visite médicale — la liste est plus bas.', 'ab.s5': 'Lisez le contrat, puis partez', 'ab.s5p': 'Salaire, horaires, logement et billet écrits dans une langue que vous comprenez.', 'ab.real': 'Vraie offre ou arnaque ?', 'ab.realp': 'La plupart des offres à l’étranger sont vraies. Voici les signes qui les distinguent.', 'ab.okh': 'Une vraie offre', 'ab.ok1': 'Un contrat écrit avant de partir, dans une langue que vous comprenez', 'ab.ok2': 'Le nom complet et l’adresse de l’employeur, que vous pouvez vérifier', 'ab.ok3': 'Salaire, horaires, logement et billet par écrit', 'ab.ok4': 'Un visa de travail — pas un visa touriste — pour un emploi', 'ab.ok5': 'Vous gardez votre passeport', 'ab.noh': 'Signaux d’alarme', 'ab.no1': 'On vous demande de l’argent pour obtenir le poste', 'ab.no2': 'Seulement des promesses — pas de contrat', 'ab.no3': 'On vous dit de partir avec un visa touriste et de « régler le travail sur place »', 'ab.no4': 'Un salaire trop beau, et la pression pour partir vite', 'ab.no5': 'Quelqu’un veut garder votre passeport', 'ab.readyp2': 'Cochez chaque élément quand il est prêt. Vos coches restent sur ce téléphone.', 'ab.askh': 'Dites-nous où vous voulez travailler', 'ab.emph': 'Vous recrutez au Rwanda ?', 'ab.empp': 'Employeurs et agences à l’étranger : dites-nous les postes, le pays et le nombre de personnes. Nous trouvons, vérifions et faisons passer l’entretien aux candidats à Kigali.', 'ab.empm': 'Écrivez-nous', 
    'ab.rw': 'Au Rwanda', 'ab.nav': 'À l’étranger', 'ab.navs': 'Emplois hors du Rwanda', 'ab.nav2': 'Emplois à l’étranger', 'ab.h': 'Travailler à l’étranger.', 'ab.p': 'Des emplois hors du Rwanda, publiés par notre équipe à Kigali. Postulez de la même façon simple — une personne de notre équipe vous rappelle.', 'ab.now': 'On recrute à l’étranger', 'ab.none': 'Aucune offre à l’étranger pour le moment.', 'ab.nonep': 'Les nouvelles offres à l’étranger apparaissent ici en premier. Dites-nous où vous aimeriez travailler : nous vous contacterons quand une offre s’y ouvre.', 'ab.where': 'Où aimeriez-vous travailler ?', 'ab.what': 'Votre métier', 'ab.send': 'Envoyer à notre équipe', 'ab.name': 'Prénom et nom', 'ab.phone': 'Numéro de téléphone', 'ab.ready': 'Avant de partir', 'ab.readyp': 'Ce que toute personne qui part travailler à l’étranger devrait avoir prêt.',
    'gx.p': 'Continuez à défiler — tous ces postes sont ouverts maintenant.', 'gx.all': 'Voir toutes les offres, avec filtres', 'nav.careers': 'Métiers', 'nav.guides': 'Guides', 'cx.h': 'Découvrez les métiers au Rwanda.', 'cx.p': 'Tous les métiers pour lesquels nous plaçons des personnes : en quoi consiste le travail, ce que demandent les employeurs et comment commencer. Trouvez le vôtre, puis écrivez-nous par message.', 'gd.h': 'Guides pour chercheurs d’emploi', 'gd.p': 'Des lectures courtes et pratiques : CV, entretiens, première semaine et sécurité.', skip: 'Aller au contenu', theme: 'Clair ou sombre', 'nav.saved': 'Enregistrés', 'nav.urgent': 'Urgent', 'u.tag': 'On recrute aujourd\u2019hui', 'u.h': 'Recrutement urgent', 'u.p': 'Des employeurs cherchent du monde maintenant. Touchez une offre et postulez en 3 étapes.', 'u.apply': 'Postuler', 'u.all': 'Toutes les offres urgentes', 'u.view': 'Voir toutes les offres urgentes', 'u.pick': 'Touchez l\u2019offre que vous voulez', 'u.close': 'Fermer', 'u.see': 'Tout voir', 'u.share': 'Partager', 'cn.h': 'Toute grande carrière commence par une conversation honnête.', 'cn.p': 'Elite Jobs Rwanda existe pour cette conversation. Dites-nous qui vous êtes et ce que vous savez faire — nous vous dirons où est votre place. Kigali, du lundi au samedi.', 'cn.d1': 'Je cherche du travail', 'cn.d1p': 'Postulez en quatre courtes étapes. Une vraie personne de notre équipe vous rappelle — pas un robot.', 'cn.d2': 'Je recrute', 'cn.d2p': 'Dites-nous les postes et le nombre de personnes. Nous les trouvons, les vérifions et vous présentons une sélection utile.', 'cn.d3': 'J’ai une question', 'cn.d3p': 'Partenariats, presse, un CV à envoyer, ou autre chose. Écrivez-nous — chaque e-mail est lu par une personne.', 'cn.hire': 'Demander du personnel', 'cn.l': 'Lignes directes', 'cn.lp': 'Du lundi au samedi, aux heures de bureau. Si nous manquons votre appel, nous rappelons.', 'cn.wa': 'WhatsApp — pour les employeurs et partenaires', 'cn.b': 'Ce que nous croyons', 'cn.b1': 'Le talent est partout. L’accès, non.', 'cn.b1p': 'La plupart des gens sont à une présentation du travail fait pour eux. Cette présentation, c’est nous.', 'cn.b2': 'Un CV est un résumé. Une personne est une histoire.', 'cn.b2p': 'C’est pourquoi nous décrochons le téléphone au lieu de vous filtrer.', 'cn.b3': 'Le bon emploi ne fait pas que payer. Il change qui vous devenez.', 'cn.b3p': 'Nous ne remplissons pas des postes. Nous plaçons des personnes là où elles grandissent.', 'cn.q': 'La question n’est pas de savoir si vous êtes prêt pour le travail. C’est de savoir si le travail est prêt pour vous.', 'cn.explore': 'Explorer les métiers', 'cn.promise': 'Votre numéro sert à vous parler de travail — jamais vendu, jamais partagé sans votre accord.', 'sh.h': 'Partager cette offre', 'sh.copy': 'Copier le lien', 'sh.save': 'Enregistrer la carte', 'sh.saveP': 'Une image pour votre statut ou story', 'sh.more': 'Autres applications', 'sh.moreP': 'Instagram, Snapchat et les autres', 'u.ends': 'Se termine dans', 'u.note': 'Les offres urgentes ferment dès que l\u2019employeur a assez de personnes.', 'u.full': 'Complet', 'u.fullp': 'Cette offre a reçu toutes les candidatures nécessaires. Voyez les autres offres.', 'u.s1': 'Vous', 'u.s2': 'Expérience', 'u.s3': 'Photos', 'u.c1': 'À propos de vous', 'u.c2': 'Votre expérience', 'u.c3': 'Photos et documents', 'u.c3p': 'Des photos nettes prises au téléphone suffisent.', 'u.back': 'Retour', 'u.next': 'Suivant', 'u.submit': 'Envoyer', 'u.ok': 'Candidature envoyée', 'u.okp': 'Notre équipe vous appellera bientôt. Gardez votre téléphone près de vous.', 'path.h': 'Où un emploi peut mener', 'path.p': 'Les évolutions courantes d\u2019un poste à l\u2019autre. Touchez un poste pour voir son parcours.', 'path.c0': 'Commencer ici', 'path.c1': 'Monter en compétences', 'path.c2': 'Diriger une équipe', 'path.c3': 'Diriger l\u2019entreprise', 'job.day': 'Une journée type', 'job.bring': 'Avant de postuler', 'job.bringp': 'Préparez ces documents. Cochez-les au fur et à mesure ; la liste reste sur votre téléphone.', 'job.next': 'Où cela peut mener', 'job.save': 'Enregistrer', 'job.share': 'Partager', 'saved.h': 'Enregistrés', 'saved.p': 'Les offres, domaines et métiers enregistrés sur cet appareil. Postulez quand vous êtes prêt.', 'saved.none': 'Rien d\u2019enregistré pour l\u2019instant. Touchez le cœur d\u2019une offre, d\u2019un domaine ou d\u2019un métier pour le garder ici.', 'saved.v': 'Offres', 'saved.f': 'Domaines', 'saved.k': 'Métiers', 'saved.j': 'Offres', 'kf.save': 'Enregistrer ce domaine', 'kf.saved': 'Enregistré', 'emp.build': 'Préparer une demande', 'b.h': 'Préparez votre demande de personnel', 'b.p': 'Choisissez les postes et le nombre de personnes. Le message s\u2019écrit tout seul ; envoyez-le sur WhatsApp ou par e-mail.', 'b.biz': 'Nom de l\u2019entreprise', 'b.where': 'Lieu', 'b.when': 'Date de début', 'b.notes': 'Autres précisions', 'b.wa': 'Envoyer sur WhatsApp', 'b.mail': 'Envoyer par e-mail', 'b.hint': 'Ajoutez au moins une personne pour envoyer votre demande.', 'nav.home': 'Accueil', 'nav.jobs': 'Emplois', 'nav.employers': 'Employeurs', 'nav.contact': 'Contact', 'nav.privacy': 'Confidentialité', 'nav.terms': 'Conditions', 'c.p2': 'Une vraie personne vous répond — message, appel, e-mail ou visite.', 'tk.chat': 'Discuter avec nous', 'tk.tap': 'Touchez pour appeler', 'c.email2': 'E-mail', 'tk.visit': 'Nous rendre visite', 'tk.cb': 'Laissez votre numéro — on vous appelle', 'tk.ch': 'Suivez notre chaîne WhatsApp',
    'cta.wa': 'Discuter sur WhatsApp', 'cta.msg': 'Écrivez-nous', 'cta.msgapply': 'Postuler maintenant', 'cta.waapply': 'Postuler sur WhatsApp', apply: 'Postuler', all: 'Tout', close: 'Fermer', install: 'Installer l’application',
    'jb.eye': 'Emplois au Rwanda', 'jb.h': 'Offres d’emploi ouvertes au Rwanda', 'jb.p': 'Offres publiées par notre équipe de Kigali, chacune avec le temps restant. Pas la vôtre ? Dites-nous ce que vous faites et nous vous appellerons.', 'jb.see': 'Voir toutes les offres', 'jb.tell': 'Prévenez-moi', 'jb.abroad': 'Emplois à l’étranger', 'jb.safe': 'Cette offre est-elle réelle ?', 'jb.vh': 'Offres ouvertes', 'jb.roles': 'Métiers que nous recrutons', 'jb.rp': 'Ce sont les types de travail que nous recrutons, pas des offres ouvertes. Dites-nous ce que vous faites et nous vous appellerons.', 'kc.p': 'Choisissez un domaine. Chaque carte contient ses métiers —', 'kc.f': 'domaines', 'kc.all': 'Voir tous les domaines', 'kc.k': 'types de métiers', 'kf.open': 'Ouvert maintenant', 'kf.openp': 'Postulez en quatre courtes étapes. Nous vous rappelons.', 'kf.allp': 'Touchez-en un pour postuler. Nous gardons votre candidature et vous appelons dès qu’un poste s’ouvre.', 'kf.ask': 'Ce que demandent les employeurs', 'kf.prev': 'Domaine précédent', 'kf.next': 'Domaine suivant', 'f.end': 'Postulez en quatre courtes étapes.', 'f.go': 'Rechercher', 'f.again': 'Revoir',
    'ft.days': 'Lundi – samedi', 'job.posted': 'Publiée le', 'job.until': 'ouverte jusqu’au', 'ft.reach': 'Nous joindre', 'ft.general': 'Questions et employeurs', 'ft.hr': 'CV et candidats', 'ft.site': 'Explorer', 'ft.follow': 'Suivez-nous', 'ft.channel': 'Chaîne WhatsApp', 'ft.map': 'Ouvrir dans Plans', 'ft.open': 'Heures d’ouverture',
    'hero.h': 'Trouvez votre prochain emploi à Kigali.', 'hero.p': 'Nous plaçons des personnes dans des hôtels, restaurants, bureaux et entreprises de transport à Kigali. Choisissez un poste, laissez votre nom et votre numéro, et nous nous occupons du reste.',
    'hero.jobs': 'Voir les offres', 'hero.seek': 'Chercheurs d’emploi', 'st.jobs': 'Offres publiées', 'st.cos': 'Entreprises qui recrutent', 'st.seekers': 'Chercheurs d’emploi', 'st.hired': 'Personnes embauchées', 'ctl.prev': 'Précédent', 'ctl.next': 'Suivant', 'ctl.pause': 'Pause', 'ctl.play': 'Lecture', 'facts.roles': 'postes ouverts', 'facts.areas': 'domaines', 'facts.where': 'et partout au Rwanda',
    'jobs.h': 'Offres d’emploi', 'jobs.p': 'Tous ces postes sont ouverts maintenant. Touchez-en un pour voir le travail et comment postuler.', 'jobs.none': 'Aucune offre ne correspond. Essayez un autre mot, ou écrivez-nous pour nous dire ce que vous cherchez.',
    'match.h': 'Vous ne savez pas quel poste vous convient ?', 'match.p': 'Choisissez ce que vous faites le mieux, nous vous montrons les postes à regarder en premier.', 'match.a': 'S’occuper des clients', 'match.as': 'Hôtels, bars, restaurants', 'match.b': 'Chiffres et ordinateurs', 'match.bs': 'Caisse, saisie, accueil', 'match.c': 'Diriger une équipe', 'match.cs': 'Équipes et services', 'match.d': 'Être en mouvement', 'match.ds': 'Conduite et vente', 'match.r': 'Postes à regarder en premier :',
    'how.h': 'Comment postuler', 'how.1': 'Choisissez un poste', 'how.1p': 'Parcourez les offres et choisissez celle qui vous convient.', 'how.2': 'Écrivez-nous', 'how.2p': 'Touchez Postuler et laissez votre nom et votre numéro. Vous pouvez aussi nous appeler.', 'how.3': 'Envoyez votre CV et commencez', 'how.3p': 'Nous vous demandons votre CV, organisons un entretien et vous mettons en contact avec l’employeur.',
    'emp.h': 'Besoin de personnel ? Dites-nous qui vous cherchez.', 'emp.1': 'Personnel de bar, restaurant, hôtel, bureau, vente et chauffeurs', 'emp.2': 'Nous trouvons et vérifions les candidats, puis vous envoyons une sélection', 'emp.3': 'Une personne ou une équipe entière, à Kigali et dans tout le Rwanda', 'emp.wa': 'Demander du personnel sur WhatsApp', 'emp.mail': 'Nous écrire',
    'c.h': 'Parlons-en', 'c.p': 'Écrivez, appelez ou envoyez un e-mail. Nous répondons aux heures de bureau, du lundi au samedi.', 'c.call': 'Appeler', 'c.email': 'Envoyer votre CV', 'c.cv': 'Envoyer votre CV',
    'job.what': 'Le poste', 'job.need': 'Ce qu’il faut', 'job.more': 'Postes similaires', 'job.apply': 'Postuler à ce poste', 'job.applyp': 'Postulez en 4 courtes étapes. Nous vous rappelons — pas besoin de WhatsApp.',
    'off.h2': 'Vous êtes hors ligne.', 'off.p2': 'Elite Jobs a besoin d’internet pour montrer les nouvelles offres et envoyer les candidatures. Les pages déjà ouvertes fonctionnent encore — elles sont ci-dessous.', 'off.retry': 'Réessayer', 'off.saved': 'Enregistré sur cet appareil', 'off.auto': 'Cette page se reconnecte toute seule quand internet revient.', 'off.h': 'Vous êtes hors ligne', 'off.p': 'Les pages déjà ouvertes fonctionnent. Connectez-vous pour voir les dernières offres.',
    'sheet.wa': 'Choisissez un numéro WhatsApp', 'sheet.call': 'Choisissez un numéro à appeler'
  }
};
const EN = { 'bo.badge': 'Urgent', 'bo.apply': 'Apply now', 'bo.until': 'closes {d}', 'bo.banner': 'This position is hiring urgently', 'bo.places': '{n} places', 'u.full': 'Full', 'u.fullp': 'This job has all the applicants it needs. Look at the other jobs.', 'sheet.wa': 'Choose a WhatsApp number', 'sheet.call': 'Choose a number to call', 'match.r': 'Roles to look at first:', close: 'Close' };
const LANGS = ['en', 'rw', 'fr'];
// /rw/… and /fr/… pages are in that language; elsewhere the visitor's last choice is used
const PATH_LANG = (location.pathname.match(/^\/(rw|fr)(?=\/)/) || [])[1];
let lang = PATH_LANG || (LANGS.includes(store.get('ej-lang')) ? store.get('ej-lang') : 'en');
if (PATH_LANG) store.set('ej-lang', PATH_LANG);
// the address of a page in the current language (only pages that have a translated copy)
const LOC_OK = /^\/((jobs|careers|guides|employers|contact|privacy)\/.*)?$/;
const bare = p => p.replace(/^\/(rw|fr)(?=\/)/, '') || '/';
function loc(href) {
  const u = new URL(href, location.href); if (u.origin !== location.origin) return href;
  const p = bare(u.pathname); u.pathname = lang !== 'en' && LOC_OK.test(p) ? '/' + lang + p : p; return u.href;
}
const t = k => (lang !== 'en' && T[lang][k]) || EN[k] || k;
function applyLang(root = document) {
  document.documentElement.lang = lang === 'rw' ? 'rw' : lang;
  $$('[data-i18n]', root).forEach(el => {
    if (el.dataset.en == null) el.dataset.en = el.textContent;
    const k = el.dataset.i18n; el.textContent = lang === 'en' ? el.dataset.en : (T[lang][k] || el.dataset.en);
  });
  $$('[data-lang-btn]').forEach(b => { b.innerHTML = lang.toUpperCase() + '<span class="sr"> — change language</span>' });
  try { stPaint(); acPaint() } catch (e) {}
}

// ---------------- theme ----------------
function toggleTheme() {
  const cur = document.documentElement.dataset.theme || 'light';
  const next = cur === 'dark' ? 'light' : 'dark';
  const go = () => { document.documentElement.dataset.theme = next; store.set('ej-mode', next); const m = document.querySelector('[data-theme-color]'); if (m) m.content = next === 'dark' ? '#0B1120' : '#F5F5F7' };
  vt(go);
}

// ---------------- sheet: choose a number ----------------
const waText = title => title ? `Hello Elite Jobs Rwanda, I would like to apply for the ${title} position.` : 'Hello Elite Jobs Rwanda, I am reaching out about job opportunities.';
const WA_ICON = '<svg viewBox="0 0 24 24" fill="#1C4B9B" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z"/></svg>';
const PH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 7 7L16 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/></svg>';
let lastFocus = null;
function openSheet(title, items) {
  const sh = $('#sheet'); if (!sh) return;
  lastFocus = document.activeElement;
  $('#sheet-t').textContent = title;
  $('#sheet-list').innerHTML = items.map(i => i.href ? `<a class="opt" href="${esc(i.href)}" ${i.ext ? 'target="_blank" rel="noopener"' : ''}><span>${esc(i.label)}</span>${i.icon}</a>` : `<div class="opt"><span>${esc(i.label)}</span></div>`).join('');
  sh.classList.add('on'); sh.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
  setTimeout(() => { const f = $('a.opt', sh) || $('.close', sh); f && f.focus() }, 30);
}
function closeSheet() {
  const sh = $('#sheet'); if (!sh || !sh.classList.contains('on')) return;
  sh.classList.remove('on'); sh.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  lastFocus && lastFocus.focus && lastFocus.focus();
}
function whatsapp(text) {
  const items = S.whatsapp.map(n => ({ label: n.display, href: `https://wa.me/${n.raw}?text=${encodeURIComponent(text)}`, ext: true, icon: WA_ICON }));
  items.length === 1 ? window.open(items[0].href, '_blank', 'noopener') : openSheet(t('sheet.wa'), items);
}
function call() { openSheet(t('sheet.call'), S.phones.map(n => ({ label: n.display, href: `tel:${n.raw}`, icon: PH_ICON }))) }

// ---------------- jobs: filter and search ----------------
function initJobs(root) {
  const grid = $('[data-grid]', root); if (!grid || !$('[data-search]', root)) return;
  let cat = 'all', q = '';
  const run = () => {
    let n = 0;
    $$('.job', grid).forEach(c => { const ok = (cat === 'all' || c.dataset.cat === cat) && (!q || c.dataset.text.includes(q)); c.hidden = !ok; if (ok) n++ });
    const e = $('[data-empty]', root); if (e) e.hidden = n > 0;
  };
  $$('[data-filter]', root).forEach(b => b.addEventListener('click', () => {
    buzz(); cat = b.dataset.filter;
    $$('[data-filter]', root).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    vt(run);
  }));
  $('[data-search]', root).addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); run() });
}

// ---------------- match finder ----------------
function initMatch(root) {
  const res = $('[data-result]', root); if (!res) return;
  const titles = Object.fromEntries($$('.job', root).map(c => { const a = $('h3 a', c); return [a.getAttribute('href').split('/')[2], a.textContent] }));
  $$('[data-pick]', root).forEach(b => b.addEventListener('click', () => {
    buzz(10);
    $$('[data-pick]', root).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const ids = b.dataset.pick.split(',').filter(id => titles[id]);
    res.innerHTML = `<span style="font-weight:600;margin-right:4px">${esc(t('match.r'))}</span>` + ids.map(id => `<a class="role" href="/jobs/${id}/">${esc(titles[id])}</a>`).join('');
    res.classList.remove('on'); void res.offsetWidth; res.classList.add('on');
  }));
}

// ---------------- how it works: steps light up as you scroll ----------------
function initSteps(root) {
  const steps = $$('[data-step]', root); if (!steps.length) return;
  const msgs = $$('.msg', root);
  const show = i => { steps.forEach((s, k) => s.classList.toggle('on', k <= i)); msgs.forEach(m => m.classList.toggle('show', +m.dataset.m <= i)) };
  if (reduce || !('IntersectionObserver' in window)) return show(2);
  show(0);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) show(+e.target.dataset.step) }), { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach(s => io.observe(s));
}

// ---------------- saved jobs (kept on this device) ----------------
const getSaved = () => { try { return JSON.parse(store.get('ej-saved') || '[]') } catch (e) { return [] } };
function setSaved(list) { store.set('ej-saved', JSON.stringify(list)); syncSaved() }
function syncSaved(root = document) {
  const saved = getSaved();
  $$('[data-save]').forEach(b => { const on = saved.includes(b.dataset.save); b.setAttribute('aria-pressed', String(on)) });
  $$('[data-saved-count]').forEach(c => c.textContent = saved.length || '');
  const g = $('[data-saved-grid]'); if (!g) return; jbSavedList(saved);
  // the Saved page: fields, kinds of work and jobs, newest first inside each group
  let nj = 0; $$('.job', g).forEach(c => { const id = $('h3 a', c).getAttribute('href').split('/')[2]; c.hidden = !saved.includes(id); if (!c.hidden) nj++ });
  let nf = 0; $$('[data-sv-f]').forEach(a => { a.hidden = !saved.includes('f:' + a.dataset.svF); if (!a.hidden) nf++ });
  let F = {}; try { F = JSON.parse($('#sv-fields').textContent) } catch (e) {}
  const pos = saved.filter(x => x.startsWith('p:')).map(x => { const [slug, t] = x.slice(2).split('|'); return { x, slug, t } }).filter(p => F[p.slug] && p.t);
  const list = $('[data-sv-poslist]');
  list.innerHTML = pos.map(p => `<div class="kf-cell"><button type="button" class="kf-pos" data-inq="${esc(p.t)}" data-inq-kind="position"><span class="kf-pic" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${F[p.slug][1]}</svg></span><b>${esc(p.t)}</b><span class="kf-go"><span>${esc(F[p.slug][0])}</span></span></button><button type="button" class="kf-heart" data-save="${esc(p.x)}" aria-pressed="true" aria-label="Remove ${esc(p.t)}">${HEART}</button></div>`).join('');
  $('[data-sv-fields]').hidden = !nf; $('[data-sv-pos]').hidden = !pos.length; $('[data-sv-jobs]').hidden = !nj;
  $('[data-saved-empty]').hidden = (nf + nj + pos.length > 0) || saved.some(x => x.startsWith('v:'));
}
const HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-8.7C1.3 8.2 3.1 4.8 6.6 4.5c2-.2 3.6 1 5.4 3 1.8-2 3.4-3.2 5.4-3 3.5.3 5.3 3.7 3.8 6.8C19 15.6 12 20 12 20Z"/></svg>';
const SV_MSG = { saved: { en: ' saved', rw: ' byabitswe', fr: ' enregistré' }, gone: { en: 'Removed from Saved', rw: 'Byakuwe mu byabitswe', fr: 'Retiré des favoris' } };
function toggleSave(btn) {
  const id = btn.dataset.save, saved = getSaved(), on = !saved.includes(id);
  buzz(on ? [10, 30, 14] : 8);
  setSaved(on ? [id, ...saved] : saved.filter(x => x !== id));
  btn.classList.remove('pop'); void btn.offsetWidth; if (on) btn.classList.add('pop');
  if (on) flyToSaved(btn);
  let name;
  if (id.startsWith('p:')) name = id.slice(2).split('|')[1];
  else if (id.startsWith('f:')) { const h = $('.kf-title'); name = h ? h.textContent : 'Field' }
  else { const j = (window.JOBS || []).find(j => j.id === id); name = j ? j.t : 'Job' }
  const L = document.documentElement.lang in SV_MSG.saved ? document.documentElement.lang : 'en';
  toast(on ? name + SV_MSG.saved[L] : SV_MSG.gone[L], on ? 'ok' : 'off');
}

// a saved item flies into Saved: a small heart leaves the button and lands on the Saved tab (or the top bar on wide screens)
function flyToSaved(btn) {
  if (reduce || !btn.animate) return;
  const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== 'hidden' };
  const target = [...$$('.tabbar a[data-tab="saved"]'), ...$$('a[href="/saved/"]')].find(vis);
  const a = btn.getBoundingClientRect(); if (!a.width) return;
  let bx, by; if (target) { const t = target.getBoundingClientRect(); bx = t.left + t.width / 2; by = t.top + Math.min(t.height / 2, 18) } else { const h = $('header') ; const t = h ? h.getBoundingClientRect() : { right: innerWidth - 40, top: 10, height: 50 }; bx = t.right - 60; by = t.top + t.height / 2 }
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2, dx = bx - ax, dy = by - ay;
  const h = document.createElement('div'); h.className = 'sv-fly'; h.innerHTML = HEART; h.style.left = ax + 'px'; h.style.top = ay + 'px';
  document.body.append(h);
  const lift = Math.min(-60, dy * .35 - 80);
  const anim = h.animate([
    { transform: 'translate(-50%,-50%) translate(0,0) scale(.6)', opacity: 0 },
    { transform: `translate(-50%,-50%) translate(${dx * .18}px,${lift * .55}px) scale(1.25)`, opacity: 1, offset: .22 },
    { transform: `translate(-50%,-50%) translate(${dx * .55}px,${lift + dy * .3}px) scale(1)`, opacity: 1, offset: .58 },
    { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.35)`, opacity: .9 }
  ], { duration: 820, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
  anim.onfinish = () => { h.remove(); if (target) { target.classList.remove('sv-land'); void target.offsetWidth; target.classList.add('sv-land'); setTimeout(() => target.classList.remove('sv-land'), 700) } };
  anim.oncancel = () => h.remove();
}

// ---------------- motion pack (ideas from premium store sites, made for jobs) ----------------
// Everything here is motion only: no content changes. Urgent adverts are never touched. Calm mode (reduced motion) skips it all.
const MO = { fine: matchMedia('(hover:hover) and (pointer:fine)').matches };
const isUrgent = el => !!el.closest('.urgent,.u-all,.u-pinbar,.ushare,.usheet,.ua,.uj');
function afterIntro(fn) {
  const h = document.documentElement; if (!h.classList.contains('intro') || h.classList.contains('intro-done')) return fn();
  const mo = new MutationObserver(() => { if (!h.classList.contains('intro') || h.classList.contains('intro-done')) { mo.disconnect(); fn() } });
  mo.observe(h, { attributes: true, attributeFilter: ['class'] });
}
// reveals as you scroll (taken from hice, done our way): section titles rise in, line icons draw themselves once
function initReveal(root) {
  if (reduce || !('IntersectionObserver' in window)) return;
  const io = initReveal.io || (initReveal.io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { initReveal.io.unobserve(e.target); e.target.classList.add('rv-in') } }), { rootMargin: '0px 0px -8% 0px', threshold: .15 }));
  const vh = innerHeight;
  $$('main .h2', root).forEach(h => { if (h.dataset.rv || h.getBoundingClientRect().top < vh * .9) return; h.dataset.rv = 'up'; io.observe(h) });
  $$('main .ico', root).forEach(s => { if (s.dataset.rv || s.closest('a.btn,button,.nav,.tabbar') || s.getBoundingClientRect().width < 22 || s.getBoundingClientRect().top < vh * .9) return;
    $$('path,line,polyline,circle,rect,ellipse,polygon', s).forEach(p => p.setAttribute('pathLength', '1')); s.dataset.rv = 'draw'; io.observe(s) });
}
// the navbar tucks in a little while you read down the page, and comes back as soon as you scroll up
(() => { let last = scrollY, tk = false; addEventListener('scroll', () => { const y = scrollY, d = y - last; if (Math.abs(d) < 6) return; const t = d > 0 && y > 160; if (t !== tk) { tk = t; document.documentElement.classList.toggle('nav-tuck', t) } last = y }, { passive: true }) })();
// vibration on/off in the menu (only on phones that can vibrate or tick)
function hxRow() { $$('[data-hx-row]').forEach(r => { if (!HX.kind) return; r.hidden = false; const b = $('[data-hx-tg]', r); b.setAttribute('aria-checked', String(HX.on)); $('[data-hx-l]', r).textContent = lang === 'fr' ? 'Vibrations' : lang === 'rw' ? 'Kunyeganyega' : 'Vibration' }) }
document.addEventListener('click', e => { const b = e.target.closest('[data-hx-tg]'); if (!b) return; HX.set(!HX.on); b.setAttribute('aria-checked', String(HX.on)); if (HX.on) buzz(8) });
// ---- visit statistics (Google Analytics) — only after the visitor says yes; no ads features; the choice is kept in their browser ----
const GA_ID = 'G-FYW3WNZS9C';
const STATS_T = { en: { q: 'Help us make this site better?', p: 'Allow Google Analytics to measure visits in full detail, with cookies. It never tells us who you are. No ads, nothing sold.', y: 'Allow', n: 'No thanks', l: 'Privacy' },
  fr: { q: 'Nous aider à améliorer le site ?', p: 'Autorisez Google Analytics à mesurer les visites en détail, avec des cookies. Il ne nous dit jamais qui vous êtes. Pas de publicité, rien n’est vendu.', y: 'Accepter', n: 'Non merci', l: 'Confidentialité' },
  rw: { q: 'Udufashe kunoza uru rubuga?', p: 'Emerera Google Analytics gupima uko abasura bakoresha urubuga mu buryo burambuye, ikoresheje cookies. Ntitumenya uwo uri we. Nta matangazo, nta kugurisha amakuru.', y: 'Yego', n: 'Oya, urakoze', l: 'Ibanga' } };
// Consent Mode ("privacy mode"): Google Analytics loads for every visitor with cookies OFF, so each visit is counted without
// identifying anyone; full detail (cookies) only after the visitor taps Allow. Ads features always off.
function statsLoad() {
  if (window.__ga || !GA_ID) return; window.__ga = 1;
  window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments) };
  const yes = store.get('ej-stats') === 'yes';
  gtag('consent', 'default', { analytics_storage: yes ? 'granted' : 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('js', new Date()); gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID; document.head.append(s);
}
function statsOn() { statsLoad(); try { gtag('consent', 'update', { analytics_storage: 'granted' }) } catch (e) {} }
function statsAsk(force) {
  let c = store.get('ej-stats'); if (c === 'yes') return statsOn(); if (c === 'no' && !force) return; if ($('#st-ask')) return;
  const L = STATS_T[lang] || STATS_T.en, d = document.createElement('div'); d.id = 'st-ask'; d.className = 'st-ask'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', L.q);
  d.innerHTML = `<div class="st-t"><b></b><span></span> <a href="${lang === 'en' ? '' : '/' + lang}/privacy/"></a></div><div class="st-b"><button type="button" class="st-n"></button><button type="button" class="st-y"></button></div>`;
  $('b', d).textContent = L.q; $('.st-t span', d).textContent = L.p; $('.st-t a', d).textContent = L.l; $('.st-y', d).textContent = L.y; $('.st-n', d).textContent = L.n;
  const done = v => { store.set('ej-stats', v); buzz(8); d.classList.remove('open'); setTimeout(() => d.remove(), 450); if (v === 'yes') statsOn(); else { try { gtag('consent', 'update', { analytics_storage: 'denied' }) } catch (e) {} } };
  $('.st-y', d).onclick = () => done('yes'); $('.st-n', d).onclick = () => done('no');
  document.body.append(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('open')));
}
// ask once, a few seconds after the visitor starts looking around (never on the very first paint)
(() => { statsLoad(); const c = store.get('ej-stats'); if (c === 'yes' || c === 'no') return;
  let t = 0; const go = () => { if (t) return; t = setTimeout(() => statsAsk(), 2500) }; ['scroll', 'pointerdown', 'keydown'].forEach(k => addEventListener(k, go, { once: true, passive: true })); setTimeout(go, 6000) })();
document.addEventListener('click', e => { if (e.target.closest('[data-stats-change]')) { e.preventDefault(); store.del ? store.del('ej-stats') : store.set('ej-stats', ''); statsAsk(true) } });
function initMotion(root) {
  if (reduce) return;
  moWeather(root); moCards(root); moPins(root); moThrow(root);
}
// type that moves like weather: the home headline settles letter by letter, like snow
function moWeather(root) {
  const h = $('.hero .display', root); if (!h || h.querySelector('.mo-c')) return;
  const txt = h.textContent.trim(); let i = 0;
  h.innerHTML = `<span class="sr">${esc(txt)}</span><span aria-hidden="true">` + txt.split(/(\s+)/).map(w => /^\s+$/.test(w) ? ' ' :
    `<span class="mo-w">${[...w].map(ch => `<span class="mo-c" style="--i:${i++};--x:${(Math.random() * 2 - 1).toFixed(2)}">${esc(ch)}</span>`).join('')}</span>`).join('') + '</span>';
  afterIntro(() => requestAnimationFrame(() => requestAnimationFrame(() => h.classList.add('mo-go'))));
}
// every card sells on hover: the photo tilts toward the pointer and catches the light
function moCards(root) {
  if (!MO.fine) return;
  $$('.job .ph, .kc', root).forEach(c => {
    if (c.dataset.mo || isUrgent(c)) return; c.dataset.mo = 1; c.classList.add('mo-card');
    if (!c.querySelector(':scope > .mo-sheen')) c.insertAdjacentHTML('beforeend', '<span class="mo-sheen" aria-hidden="true"></span>');
    const host = c.closest('.job') || c;
    host.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      c.style.setProperty('--rx', ((.5 - y) * 7).toFixed(2) + 'deg'); c.style.setProperty('--ry', ((x - .5) * 9).toFixed(2) + 'deg') });
    host.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg') });
  });
}
// specs pin on: on a job page the photo settles, then each requirement pins on and its tick draws itself
function moPins(root) {
  const cover = $('.jcover', root); if (cover && !cover.dataset.mo) { cover.dataset.mo = 1; cover.classList.add('mo-cover') }
  const items = $$('.reqs li', root).filter(li => !li.dataset.mo); if (!items.length || !('IntersectionObserver' in window)) return;
  items.forEach((li, k) => { li.dataset.mo = 1; li.classList.add('mo-pin'); li.style.setProperty('--k', k); $$('path,circle', li).forEach(p => p.setAttribute('pathLength', '1')) });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('on') } }), { threshold: .6 });
  items.forEach(li => io.observe(li));
}
// grab and throw: the roles orbiting the logo can be grabbed, thrown, and they spring back into orbit
function moThrow(root) {
  if (!MO.fine) return;
  $$('.orbit .chip a', root).forEach(a => {
    if (a.dataset.mo) return; a.dataset.mo = 1;
    let dx = 0, dy = 0, vx = 0, vy = 0, sx = 0, sy = 0, lx = 0, ly = 0, lt = 0, drag = false, moved = false, raf = 0;
    const chips = a.closest('.chips'), put = () => { a.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px` };
    a.addEventListener('dragstart', e => e.preventDefault());
    a.addEventListener('pointerdown', e => { if (e.button) return; cancelAnimationFrame(raf); drag = true; moved = false; vx = vy = 0;
      sx = e.clientX - dx; sy = e.clientY - dy; lx = e.clientX; ly = e.clientY; lt = performance.now(); try { a.setPointerCapture(e.pointerId) } catch (x) {} chips.classList.add('mo-hold') });
    a.addEventListener('pointermove', e => { if (!drag) return; dx = e.clientX - sx; dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) > 6) { moved = true; a.classList.add('mo-drag'); buzz(4) }
      const t = performance.now(), k = Math.max(8, t - lt); vx = (e.clientX - lx) / k * 16; vy = (e.clientY - ly) / k * 16; lx = e.clientX; ly = e.clientY; lt = t; put() });
    const up = () => { if (!drag) return; drag = false; chips.classList.remove('mo-hold'); if (!moved) { dx = dy = 0; a.style.translate = ''; return }
      const step = () => { vx = (vx - dx * .045) * .9; vy = (vy - dy * .045) * .9; dx += vx; dy += vy; put();
        if (Math.abs(dx) + Math.abs(dy) + Math.abs(vx) + Math.abs(vy) > .4) raf = requestAnimationFrame(step); else { dx = dy = 0; a.style.translate = ''; a.classList.remove('mo-drag') } };
      raf = requestAnimationFrame(step) };
    a.addEventListener('pointerup', up); a.addEventListener('pointercancel', up);
    a.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false } }, true);
  });
}

// ---------------- spotlight search ----------------
const PAGES = [{ t: 'Home', u: '/', s: 'Start page' }, { t: 'All open jobs', u: '/jobs/', s: 'Browse and filter' }, { t: 'For employers', u: '/employers/', s: 'Request staff' }, { t: 'Contact', u: '/contact/', s: 'WhatsApp, call, email' }, { t: 'Training', u: '/training/', s: 'Courses' }, { t: 'Saved', u: '/saved/', s: 'Jobs, fields and kinds of work' }, { t: 'Privacy', u: '/privacy/', s: 'How we use your information' }];
let spotSel = 0, spotItems = [];
const hl = (text, q) => { const s = esc(text); if (!q) return s; const i = text.toLowerCase().indexOf(q); return i < 0 ? s : esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length)) };
function spotRender() {
  const q = $('#spot-q').value.trim().toLowerCase();
  const jobs = (window.JOBS || []).map(j => ({ t: j.t, s: j.c + ' \u2014 ' + j.s, u: `/jobs/${j.id}/`, score: !q ? 1 : j.t.toLowerCase().startsWith(q) ? 3 : j.t.toLowerCase().includes(q) ? 2 : (j.c + ' ' + j.s).toLowerCase().includes(q) ? 1 : 0 }));
  const pages = PAGES.map(p => ({ ...p, score: !q ? 0 : p.t.toLowerCase().includes(q) ? 2 : p.s.toLowerCase().includes(q) ? 1 : 0 }));
  const fields = (window.CAREERS || []).map(c => ({ t: c.n, s: 'Career field', u: `/jobs/field/${c.u}/`, score: !q ? 0 : c.n.toLowerCase().includes(q) ? 2 : 0 }));
  const poss = q.length < 2 ? [] : Object.entries(EJ_POS).flatMap(([field, l]) => { const c = (window.CAREERS || []).find(x => x.n === field); return l.split('|').filter(p => p.toLowerCase().includes(q)).map(p => ({ t: p, s: 'Position in ' + field, u: `/jobs/field/${c ? c.u : 'other'}/`, score: p.toLowerCase().startsWith(q) ? 1.5 : .5 })) });
  spotItems = jobs.concat(pages, fields, poss).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);
  spotSel = 0;
  $('#spot-list').innerHTML = spotItems.length ? spotItems.map((x, i) => `<li role="option" id="so-${i}" aria-selected="${i === spotSel}"><a href="${x.u}"><b>${hl(x.t, q)}</b><span>${hl(x.s, q)}</span></a></li>`).join('')
    : `<li class="none">Nothing called \u201c${esc(q)}\u201d yet. Message us on WhatsApp and tell us what you\u2019re looking for.</li>`;
  $('#spot-q').setAttribute('aria-activedescendant', spotItems.length ? 'so-0' : '');
}
function spotMove(d) { if (!spotItems.length) return; spotSel = (spotSel + d + spotItems.length) % spotItems.length; $$('#spot-list li').forEach((li, i) => li.setAttribute('aria-selected', String(i === spotSel))); $('#spot-q').setAttribute('aria-activedescendant', 'so-' + spotSel); const el = $('#so-' + spotSel); el && el.scrollIntoView({ block: 'nearest' }) }
function openSpot() { const s = $('#spot'); if (!s) return; lastFocus = document.activeElement; s.classList.add('on'); s.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; $('#spot-q').value = ''; spotRender(); setTimeout(() => $('#spot-q').focus(), 20); buzz() }
function closeSpot() { const s = $('#spot'); if (!s || !s.classList.contains('on')) return; s.classList.remove('on'); s.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; lastFocus && lastFocus.focus && lastFocus.focus() }
document.addEventListener('input', e => { if (e.target.id === 'spot-q') spotRender() });
document.addEventListener('keydown', e => {
  const spotOn = $('#spot') && $('#spot').classList.contains('on');
  if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); spotOn ? closeSpot() : openSpot(); return }
  if (e.key === '/' && !spotOn && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openSpot(); return }
  if (!spotOn) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); spotMove(1) }
  if (e.key === 'ArrowUp') { e.preventDefault(); spotMove(-1) }
  if (e.key === 'Enter' && spotItems[spotSel]) { e.preventDefault(); const u = spotItems[spotSel].u; closeSpot(); go(loc(new URL(u, location.href).href)) }
});
document.addEventListener('click', e => { if (e.target.closest('#spot-list a')) closeSpot() }, true);

// ---------------- career paths map ----------------
function initPaths(root) {
  const box = $('[data-paths]', root); if (!box) return;
  const edges = JSON.parse(box.dataset.edges), svg = $('.links', box), nodes = $$('[data-node]', box);
  const name = id => { const n = $(`[data-node="${id}"]`, box); return n ? n.textContent : id };
  const up = id => edges.filter(e => e[1] === id).flatMap(e => [e[0], ...up(e[0])]);
  const down = id => edges.filter(e => e[0] === id).flatMap(e => [e[1], ...down(e[1])]);
  const draw = () => {
    const b = box.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.scrollWidth} ${box.scrollHeight}`); svg.style.width = box.scrollWidth + 'px'; svg.style.height = box.scrollHeight + 'px';
    svg.innerHTML = edges.map(([a, z]) => { const A = $(`[data-node="${a}"]`, box).getBoundingClientRect(), Z = $(`[data-node="${z}"]`, box).getBoundingClientRect();
      const x1 = A.right - b.left + box.scrollLeft, y1 = A.top + A.height / 2 - b.top, x2 = Z.left - b.left + box.scrollLeft, y2 = Z.top + Z.height / 2 - b.top, m = (x1 + x2) / 2;
      return `<path data-e="${a}>${z}" d="M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}"/>` }).join('');
  };
  const pick = id => {
    const chain = new Set([id, ...up(id), ...down(id)]);
    nodes.forEach(n => { n.setAttribute('aria-pressed', String(n.dataset.node === id)); n.classList.toggle('lit', chain.has(n.dataset.node) && n.dataset.node !== id) });
    $$('path', svg).forEach(p => { const [a, z] = p.dataset.e.split('>'); p.classList.toggle('on', chain.has(a) && chain.has(z)) });
    // one clear route: the longest path back to a start, then forward to the top
    const back = []; let c = id; while (true) { const e = edges.find(x => x[1] === c); if (!e) break; back.unshift(e[0]); c = e[0] }
    const fwd = []; c = id; while (true) { const e = edges.find(x => x[0] === c); if (!e) break; fwd.push(e[1]); c = e[1] }
    const route = [...back, id, ...fwd];
    $('[data-trail]', root).innerHTML = route.map(r => `<a href="/jobs/${r}/">${esc(name(r))}</a>`).join('<span aria-hidden="true">\u2192</span>');
  };
  nodes.forEach(n => n.addEventListener('click', () => { buzz(); pick(n.dataset.node) }));
  let drawn = false; const first = () => { if (drawn) return; drawn = true; draw(); pick(nodes[0].dataset.node) };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); first() } }, { rootMargin: '300px' }); io.observe(box) } else first();
  addEventListener('resize', () => drawn && draw()); box.addEventListener('scroll', draw, { passive: true });
  if (document.fonts) document.fonts.ready.then(draw);
}

// ---------------- job page: checklist + share ----------------
function initChecklist(root) {
  const box = $('[data-checklist]', root); if (!box) return;
  const key = 'ej-check-' + box.dataset.checklist, inputs = $$('input', box);
  let done = []; try { done = JSON.parse(store.get(key) || '[]') } catch (e) {}
  const bar = () => { const n = inputs.filter(i => i.checked).length; $('.progress i', box).style.width = (n / inputs.length * 100) + '%'; return n };
  inputs.forEach(i => { i.checked = done.includes(+i.dataset.k); i.addEventListener('change', () => {
    buzz(i.checked ? [8, 20, 8] : 6); store.set(key, JSON.stringify(inputs.filter(x => x.checked).map(x => +x.dataset.k)));
    if (bar() === inputs.length) toast('All set \u2014 you\u2019re ready to apply'); }) });
  bar();
}
async function share(title) {
  // people apply on the website now, so the message sends them there (in the visitor's language)
  const W = { en: [`${title} job in Kigali. See it and apply on Elite Jobs Rwanda:`, 'Share this job', 'Send on WhatsApp', 'Copy link'], fr: [`Emploi de ${title} à Kigali. Voir et postuler sur Elite Jobs Rwanda :`, 'Partager cet emploi', 'Envoyer sur WhatsApp', 'Copier le lien'], rw: [`Akazi ka ${title} i Kigali. Reba kandi usabe kuri Elite Jobs Rwanda:`, 'Sangiza aka kazi', 'Ohereza kuri WhatsApp', 'Koporora umurongo'] }[lang] || [];
  const data = { title: title + ' \u2014 Elite Jobs Rwanda', text: W[0], url: location.href.split('#')[0] };
  try { if (navigator.share) { await navigator.share(data); return } } catch (e) { if (e && e.name === 'AbortError') return }
  openSheet(W[1], [
    { label: W[2], href: `https://wa.me/?text=${encodeURIComponent(data.text + ' ' + data.url)}`, ext: true, icon: WA_ICON },
    { label: W[3], href: data.url, icon: '', copy: true }
  ]);
  const c = $('#sheet-list a[href="' + data.url + '"]'); if (c) c.addEventListener('click', ev => { ev.preventDefault(); navigator.clipboard && navigator.clipboard.writeText(data.url).then(() => { closeSheet(); toast('Link copied') }, () => {}) }, { once: true });
}

// ---------------- employer request builder ----------------
function initBuilder(root) {
  const box = $('[data-builder]', root); if (!box) return;
  const search = $('[data-role-search]', box);
  const copy = $('[data-copy-brief]', box);
  if (copy) copy.onclick = async () => {
    const status = $('[data-copy-status]', box);
    try { await navigator.clipboard.writeText(msg()); status.textContent = 'Request copied.' }
    catch { status.textContent = 'Select the preview text to copy it manually.' }
  };
  search?.addEventListener('input', () => {
    const rows = Array.from(box.querySelectorAll('.role-row'));
    rows.forEach(row => row.hidden = !row.querySelector('span').textContent.toLowerCase().includes(search.value.trim().toLowerCase()));
    $('[data-role-none]', box).hidden = rows.some(row => !row.hidden);
  });
  const counts = Object.create(null);
  const val = n => ($(`[name="${n}"]`, box)?.value || '').trim();
  const msg = () => {
    const roles = Object.entries(counts).filter(([, n]) => n > 0);
    if (!roles.length) return '';
    const when = val('when') ? new Date(val('when') + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return ['Hello Elite Jobs Rwanda,', '', `${val('biz') || 'Our business'} needs staff:`, ...roles.map(([r, n]) => `\u2022 ${n} \u00d7 ${r}`), '',
      val('where') ? `Location: ${val('where')}` : '', when ? `Start date: ${when}` : '', val('contract') ? 'Contract: ' + val('contract') : '', val('pay') ? 'Pay: ' + val('pay') : '', val('notes') ? `Notes: ${val('notes')}` : '', '', 'Please send us suitable candidates. Thank you.'].filter((l, i, a) => l || (a[i - 1] && a[i - 1] !== '')).join('\n').trim();
  };
  const render = () => {
    const m = msg(), pv = $('[data-preview]', box), wa = $('[data-send="wa"]', box), ml = $('[data-send="mail"]', box);
    if (copy) { copy.disabled = !m; $('[data-copy-status]', box).textContent = '' }
    const total = Object.values(counts).reduce((n, v) => n + v, 0);
    const count = $('[data-headcount]', box);
    if (count) count.textContent = total ? ' · ' + total : '';
    pv.textContent = m || 'Your message will appear here as you choose roles.';
    pv.style.opacity = m ? 1 : .6; wa.disabled = !m; ml.setAttribute('aria-disabled', String(!m));
    ml.href = m ? `mailto:${S.email}?subject=${encodeURIComponent('Staff request' + (val('biz') ? ' \u2014 ' + val('biz') : ''))}&body=${encodeURIComponent(m)}` : '#';
    $('[data-b-hint]', box).hidden = !!m;
    keepSoon('emp', () => KEEP.set('emp', { counts, biz: val('biz'), where: val('where'), when: val('when'), contract: val('contract'), pay: val('pay'), notes: val('notes') }));   // the employer's request is kept on this phone until sent
  };
  { const kd = KEEP.get('emp'); if (kd) { Object.assign(counts, kd.counts || {}); for (const n of ['biz', 'where', 'when', 'contract', 'pay', 'notes']) { const el = $(`[name="${n}"]`, box); if (el && kd[n]) el.value = kd[n] }
      for (const [r, n] of Object.entries(counts)) { const c = $(`[data-count="${CSS.escape(r)}"]`, box); if (c) { c.textContent = n; c.closest('.role-row') && c.closest('.role-row').classList.toggle('on', n > 0) } } } }
  $$('[data-step-role]', box).forEach(b => b.addEventListener('click', () => {
    const r = b.dataset.stepRole; counts[r] = Math.max(0, Math.min(50, (counts[r] || 0) + (+b.dataset.d)));
    $(`[data-count="${CSS.escape(r)}"]`, box).textContent = counts[r]; b.closest('.role-row').classList.toggle('on', counts[r] > 0); buzz(6); render();
  }));
  box.querySelectorAll('input:not([data-role-search]),textarea,select').forEach(i => i.addEventListener('input', render));
  $('[data-send="wa"]', box).addEventListener('click', () => { const m = msg(); if (m) { buzz(10); whatsapp(m) } });
  $('[data-send="mail"]', box).addEventListener('click', e => { if (!msg()) e.preventDefault() });
  const d = $('[name="when"]', box); d.min = new Date().toISOString().slice(0, 10);
  render();
}

// ---------------- depth: cards tilt toward the pointer ----------------
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.job'); $$('.job.tilt').forEach(x => { if (x !== c) { x.classList.remove('tilt'); x.style.transform = '' } });
    if (!c) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.classList.add('tilt'); c.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-4px)`;
  }, { passive: true });
}

// ---------------- urgent hiring (live from the website back-end) ----------------
let URG = null, ABR = [], urgT = null, urgIdx = 0, urgTimer = null, urgRot = null, urgFr = null, urgPaused = false, urgDay = -1;
const CT = () => window.EJCTRY || { BY: {}, LIST: [], cur: () => 'RWF', name: () => '' };
const ctry = c => !!CT().BY[c], ctryCur = c => CT().cur(c), ctryName = c => CT().name(c, lang === 'rw' || lang === 'fr' ? lang : 'en');
const curOf = m => (m && m.cur) || 'RWF';
const leftTxt = ms => { if (ms <= 0) return 'Closed'; const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4); return h >= 48 ? Math.floor(h / 24) + ' days' : h ? `${h} h ${m} min` : `${m} min` };
async function vacancyFeed(closed = false) {
  const posts = new Map();
  let offset = 0, total;
  do {
    const query = new URLSearchParams();
    if (closed) query.set('closed', '1');
    if (offset) query.set('offset', offset);
    const r = await fetch('/api/urgent' + (query.size ? '?' + query : ''), { cache: 'no-store' });
    if (!r.ok) throw new Error('Vacancies unavailable');
    const page = await r.json();
    if (!Array.isArray(page.posts)) throw new Error('Invalid vacancy data');
    total = page.total ?? page.posts.length;
    const before = posts.size;
    for (const p of page.posts) {
      if (!p.id) throw new Error('Missing post ID');
      p.country = ctry(p.country) ? p.country : 'RW';
      if (p.meta) p.meta.cur ||= ctryCur(p.country);
      posts.set(p.id, p);
    }
    offset += page.posts.length;
    if (posts.size === before && offset < total) throw new Error('Incomplete vacancy feed');
  } while (offset < total);
  return [...posts.values()].sort((a, b) => b.created - a.created);
}
let feedPending, feedError = false;
const accepting = p => !p.full && !p.removed && p.expires > Date.now();
async function loadUrgent(force) {
  if (!force && URG && !feedError && Date.now() - urgT < 20000) return URG;
  if (!feedPending) feedPending = vacancyFeed().then(posts => {
    const active = posts.filter(accepting);
    URG = active.filter(p => p.country === 'RW');
    ABR = active.filter(p => p.country !== 'RW');
    feedError = false;
    urgT = Date.now();
  }).catch(() => { feedError = true; URG = []; ABR = [] })
    .finally(() => { feedPending = null });
  await feedPending;
  return URG;
}
// 0 = Monday … 6 = Sunday. Each day has its own way of advertising; it changes by itself at 00:00 and loops every week.
// ?stage=0…6 in the address previews another day.
function urgMotion() { const q = new URLSearchParams(location.search).get('stage'); return q !== null && /^[0-7]$/.test(q) ? +q : 7 }   // 7: the liquid glass lens, every day
const UST_NAMES = ['Duo', 'Cinema', 'Deck', 'Poster', 'Orbit', 'Bento', 'Spotlight'];
// the picture of a post, for backgrounds and the cards beside the main one
function urgPic(p) { if (!p) return ''; if (p.kind !== 'card') return p.img || ''; const ph = ejPhotos(EJ_TPL[p.tpl] ? p.tpl : 'gen', p.title, p.meta); return ph[0] ? ph[0].u : '' }
function urgNb(p) {
  if (!p) return ''; const u = urgPic(p), T = EJ_TPL[p.tpl] || EJ_TPL.gen;
  return u ? `<img src="${esc(u)}" alt="" loading="lazy" onerror="this.remove()">` : `<span class="u-nb-art" style="--a:${T.c[0]};--b:${T.c[1]}">${ejIco(T.g)}</span>`;
}
// ---- the stages (one per weekday). Every stage shares the same hooks, so the same engine drives all of them ----
const U_MEDIA = `<div class="u-media" role="button" tabindex="0" data-u-open data-mm="z"><span class="sr">Apply: </span><img data-u-img alt="" width="1080" height="1350"><div class="u-card" data-u-card hidden></div></div>`;
const U_META = mm => `<div class="u-meta" data-mm="${mm}"><span data-u-place></span><span class="u-left" data-u-left></span></div>`;
const U_TITLE = (mm, c = '') => `<h3 class="${c}" data-u-title data-mm="${mm}"></h3>`;
const U_TEXT = mm => `<p data-u-text data-mm="${mm}"></p>`;
const U_APPLY = mm => `<button class="btn btn-p liquid-sm" type="button" data-u-open data-mm="${mm}"><span data-i18n="u.apply">Apply now</span></button>`;
const U_DOTS = `<div class="u-dots" role="tablist" aria-label="Urgent jobs" data-u-dots></div>`;
const U_CLOCK = mm => `<div class="u-clk" data-mm="${mm}"><small data-i18n="u.ends">Ends in</small><b data-u-clock>—</b></div>`;
const UST = [
  null, // Monday: the laptop + folding phone, written in the page itself
  // Tuesday — Cinema: a wide screen with the job’s own picture as a soft backdrop and a film strip of the other jobs
  () => `<div class="ust ust-1"><div class="u-bg" data-u-bg aria-hidden="true"></div>
    <div class="c1-media">${U_MEDIA}</div>
    <div class="c1-info"><span class="u-idx" data-u-idx data-mm="l"></span>${U_META('t')}${U_TITLE('r')}${U_TEXT('b')}<div class="c1-row">${U_APPLY('l')}${U_CLOCK('r')}</div>${U_DOTS}</div>
    <ul class="c1-strip" data-u-list aria-label="All urgent jobs"></ul></div>`,
  // Wednesday — Deck: a hand of job cards; the top one flies away and the next steps up
  () => `<div class="ust ust-2"><div class="d2-deck"><div class="d2-c d2-c3" data-u-nb="2" aria-hidden="true"></div><div class="d2-c d2-c2" data-u-nb="1" aria-hidden="true"></div><div class="d2-c d2-c1">${U_MEDIA}</div></div>
    <div class="d2-info"><span class="u-idx" data-u-idx data-mm="t"></span>${U_META('l')}${U_TITLE('r')}${U_TEXT('b')}<div class="c1-row">${U_APPLY('b')}${U_CLOCK('r')}</div>${U_DOTS}</div>
    <ul class="d2-list" data-u-list aria-label="All urgent jobs"></ul></div>`,
  // Thursday — Poster: a magazine cover, a huge title and a big running number
  () => `<div class="ust ust-3"><div class="p3-left">${U_MEDIA}<span class="p3-num" data-u-idx data-mm="t" aria-hidden="true"></span></div>
    <div class="p3-right">${U_META('l')}${U_TITLE('r', 'p3-title')}${U_TEXT('b')}<div class="c1-row">${U_APPLY('l')}${U_CLOCK('r')}</div>${U_DOTS}
    <ol class="p3-list" data-u-list aria-label="All urgent jobs"></ol></div></div>`,
  // Friday — Orbit: the job in the middle, the one before and after turned in 3D at its sides
  () => `<div class="ust ust-4"><div class="o4-row"><div class="o4-side o4-l" data-u-nb="-1" data-mm="l" aria-hidden="true"></div><div class="o4-main">${U_MEDIA}</div><div class="o4-side o4-r" data-u-nb="1" data-mm="r" aria-hidden="true"></div></div>
    <div class="o4-info">${U_META('t')}${U_TITLE('b')}${U_TEXT('b')}<div class="c1-row">${U_APPLY('l')}${U_CLOCK('r')}</div>${U_DOTS}</div><ul data-u-list hidden></ul></div>`,
  // Saturday — Bento: tiles that fly in from every side and click together
  () => `<div class="ust ust-5"><div class="b5-media">${U_MEDIA}</div>
    <div class="b5-t b5-title" data-mm="r"><span class="u-idx" data-u-idx></span><h3 data-u-title></h3></div>
    <div class="b5-t b5-text" data-mm="b"><div class="u-meta"><span data-u-place></span><span class="u-left" data-u-left></span></div><p data-u-text></p>${U_APPLY('')}${U_DOTS}</div>
    <div class="b5-t b5-clock" data-mm="t"><small data-i18n="u.ends">Ends in</small><b data-u-clock>—</b></div>
    <div class="b5-t b5-list" data-mm="l"><ul data-u-list aria-label="All urgent jobs"></ul></div></div>`,
  // Sunday — Spotlight: a dark stage, one light, the job floating with its reflection
  () => `<div class="ust ust-6"><div class="s6-light" aria-hidden="true"></div>
    <div class="s6-top">${U_META('t')}${U_TITLE('t', 's6-title')}</div><div class="s6-media">${U_MEDIA}</div>
    <div class="s6-bottom">${U_TEXT('b')}<div class="c1-row">${U_APPLY('l')}${U_CLOCK('r')}</div>${U_DOTS}</div>
    <ul class="s6-ring" data-u-list aria-label="All urgent jobs"></ul></div>`
];

// ---- the liquid glass lens (every day): a row of every urgent job, a glass lens lands on one, and everything about it shows below ----
const UL_T = {
  en: { duty: 'What you will do', pay: 'Pay', a: { month: 'a month', day: 'a day', week: 'a week', hour: 'an hour' }, neg: 'negotiable', atInt: 'At interview', negot: 'Negotiable', place: 'Place', left: 'Time left to apply', d1: 'day', dN: 'days', who: 'Who can apply', women: 'Women', men: 'Men', any: 'Anyone', need: 'Needed', nneed: 'Not needed', ppl1: 'person', pplN: 'people', needed: 'Needed', work: 'Work', cv: 'CV', dip: 'Diploma', exp: 'Experience', edu: 'Education', get: 'You also get', ask: 'They ask for', poster: 'See the full poster', prev: 'Previous', next: 'Next', listen: 'Listen to this job', call: 'Call us', of: 'of', snd: 'Click sound' },
  fr: { duty: 'Ce que vous ferez', pay: 'Salaire', a: { month: 'par mois', day: 'par jour', week: 'par semaine', hour: 'de l’heure' }, neg: 'négociable', atInt: 'À l’entretien', negot: 'Négociable', place: 'Lieu', left: 'Temps pour postuler', d1: 'jour', dN: 'jours', who: 'Qui peut postuler', women: 'Femmes', men: 'Hommes', any: 'Tout le monde', need: 'Demandé', nneed: 'Pas demandé', ppl1: 'personne', pplN: 'personnes', needed: 'Recherchées', work: 'Travail', cv: 'CV', dip: 'Diplôme', exp: 'Expérience', edu: 'Études', get: 'Vous recevez aussi', ask: 'Ils demandent', poster: 'Voir l’affiche entière', prev: 'Précédent', next: 'Suivant', listen: 'Écouter cette offre', call: 'Nous appeler', of: 'sur', snd: 'Son des clics' },
  rw: { duty: 'Ibyo uzakora', pay: 'Umushahara', a: { month: 'ku kwezi', day: 'ku munsi', week: 'ku cyumweru', hour: 'ku isaha' }, neg: 'biraganirwaho', atInt: 'Mu kiganiro', negot: 'Biraganirwaho', place: 'Aho ari', left: 'Igihe gisigaye cyo gusaba', d1: 'umunsi', dN: 'iminsi', who: 'Abemerewe gusaba', women: 'Abagore', men: 'Abagabo', any: 'Bose', need: 'Irakenewe', nneed: 'Ntikenewe', ppl1: 'umuntu', pplN: 'abantu', needed: 'Bakenewe', work: 'Akazi', cv: 'CV', dip: 'Impamyabumenyi', exp: 'Uburambe', edu: 'Amashuri', get: 'Uzabona kandi', ask: 'Basaba', poster: 'Reba ifoto yose y’itangazo', prev: 'Ibanza', next: 'Ikurikira', listen: 'Umva aka kazi', call: 'Duhamagare', of: 'kuri', snd: 'Ijwi rito' } };
const ulT = () => UL_T[lang] || UL_T.en;
const UL_I = { pay: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5v5M17.5 9.5v5"/>', pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', ppl: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.8 14.2c2.4.2 4 1.8 4.5 4.8"/>',
  clk: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', who: '<circle cx="12" cy="7.5" r="3.2"/><path d="M5.5 20c.8-4 3.3-6 6.5-6s5.7 2 6.5 6"/>', doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 12h5M9.5 15.5h5"/>', cap: '<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5V16c1.6 1.4 3.4 2 5.5 2s3.9-.6 5.5-2v-4.5"/>',
  food: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16.5 3c-1.7 1.4-2.5 3.6-2.5 6.5h3V21"/>', star: '<path d="M12 4l2.3 5 5.2.5-4 3.5 1.2 5.2L12 15.6 7.3 18.2 8.5 13l-4-3.5 5.2-.5z"/>', chk: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', spk: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  tel: '<path d="M6.5 3.5l3 .5 1.3 4-2 1.5a11 11 0 0 0 5.7 5.7l1.5-2 4 1.3.5 3a2 2 0 0 1-2 2.3A17 17 0 0 1 4.2 5.5a2 2 0 0 1 2.3-2z"/>', spark: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>', bag: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V6a3 3 0 0 1 6 0v1.5M3.5 12.5h17"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', l: '<path d="M15 6l-6 6 6 6"/>', r: '<path d="M9 6l6 6-6 6"/>', snd: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9a4 4 0 0 1 0 6"/>' };
const ulIc = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UL_I[k]}</svg>`;
const ulNice = t => String(t || '').toLowerCase().replace(/(^|[\s(/-])(\p{L})/gu, (a, b, c) => b + c.toUpperCase());
const ulDays = p => Math.max(0, Math.ceil((p.expires - Date.now()) / 864e5));
const ulPlace = p => (p.kind === 'card' && p.meta && p.meta.loc) || p.place || 'Kigali';
const ulPic = p => p.kind === 'card' ? urgPic(p) : (p.thumb || p.img || '');
function ulPay(p) {
  const L = ulT(), m = p.meta;
  if (!m || (!m.salMin && !m.salMax)) return { b: /negot/i.test(p.text || '') ? L.negot : L.atInt, s: L.pay };
  const f = n => n.toLocaleString('en-US');
  return { b: (m.salMin && m.salMax ? f(m.salMin) + '–' + f(m.salMax) : f(m.salMin || m.salMax)) + ' ' + curOf(m), s: L.pay + ', ' + (L.a[m.per] || L.a.month) + (m.neg ? ', ' + L.neg : '') };
}
function ulFacts(p) {
  const L = ulT(), m = p.meta || {}, r = p.rules || {}, d = ulDays(p), pay = ulPay(p), out = [];
  out.push(['pay', esc(pay.b), pay.s, 'yes']);
  out.push(['pin', esc(ulNice(ulPlace(p))), L.place]);
  out.push(['clk', `<span class="ul-ring"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle class="z" cx="12" cy="12" r="9" stroke-dasharray="56.5" stroke-dashoffset="${(56.5 * (1 - Math.min(1, d / 30))).toFixed(1)}"/></svg>${d} ${d === 1 ? L.d1 : L.dN}</span>`, L.left, d <= 3 ? 'warn' : '']);
  out.push(['who', r.gender === 'f' ? L.women : r.gender === 'm' ? L.men : L.any, L.who]);
  if (m.openings) out.push(['ppl', m.openings + ' ' + (m.openings === 1 ? L.ppl1 : L.pplN), L.needed]);
  if (m.type) out.push(['bag', esc(m.type), L.work]);
  out.push(['doc', r.cv ? L.need : L.nneed, L.cv, r.cv ? 'yes' : 'no']);
  out.push(['cap', r.dip ? L.need : L.nneed, L.dip, r.dip ? 'yes' : 'no']);
  if (m.exp) out.push(['spark', esc(m.exp), L.exp]);
  if (m.edu) out.push(['cap', esc(m.edu), L.edu]);
  return out;
}
function ulSay(p) {
  const r = p.rules || {}, m = p.meta || {}, pay = ulPay(p), d = ulDays(p), fr = lang === 'fr';
  if (fr) return [ulNice(p.title) + ', à ' + ulNice(ulPlace(p)) + '.', /\d/.test(pay.b) ? 'Le salaire est de ' + pay.b.replace('–', ' à ').replace(/\bRWF\b/, 'francs rwandais') + ', ' + pay.s.replace(/^[^,]*, /, '') + '.' : 'Le salaire se décide à l’entretien.',
    r.gender === 'f' ? 'Seules les femmes peuvent postuler.' : r.gender === 'm' ? 'Seuls les hommes peuvent postuler.' : 'Tout le monde peut postuler.', r.cv ? 'Apportez votre CV.' : 'Aucun CV demandé.', r.dip ? 'Un diplôme est demandé.' : '',
    'Il reste ' + d + ' jours pour postuler. Appuyez sur Postuler.'].filter(Boolean).join(' ');
  const pe = ulPay(Object.assign({}, p)), en = (() => { const L = UL_T.en, mm = p.meta; if (!mm || (!mm.salMin && !mm.salMax)) return 'The pay is agreed at the interview.'; const f = n => n.toLocaleString('en-US'); return 'The pay is ' + (mm.salMin && mm.salMax ? f(mm.salMin) + ' to ' + f(mm.salMax) : f(mm.salMin || mm.salMax)) + (curOf(mm) === 'RWF' ? ' Rwandan francs ' : ' ' + curOf(mm) + ' ') + (L.a[mm.per] || L.a.month) + (mm.neg ? ', negotiable' : '') + '.' })(); void pe;
  return [ulNice(p.title) + ', in ' + ulNice(ulPlace(p)) + '.', en, r.gender === 'f' ? 'Only women can apply.' : r.gender === 'm' ? 'Only men can apply.' : 'Anyone can apply.', r.cv ? 'Bring your CV.' : 'No CV is needed.', r.dip ? 'A diploma is needed.' : '',
    (m.ben || []).length ? 'You also get: ' + m.ben.join(', ') + '.' : '', m.openings > 1 ? m.openings + ' people are needed.' : '', 'You have ' + d + ' days left to apply. Press Apply now.'].filter(Boolean).join(' ');
}
// a soft click, like the iPhone picker (it also works on iPhones, which don't let websites vibrate)
let ulAC = null, ulSound = true; try { ulSound = localStorage.getItem('ej-ul-snd') !== '0' } catch (e) {}
const ulClick = (v = 1) => { if (!ulSound || reduce) return; try { if (!ulAC || ulAC.state !== 'running') return; const o = ulAC.createOscillator(), g = ulAC.createGain(); o.type = 'square'; o.frequency.value = 1700; g.gain.setValueAtTime(.04 * v, ulAC.currentTime); g.gain.exponentialRampToValueAtTime(.0001, ulAC.currentTime + .018); o.connect(g).connect(ulAC.destination); o.start(); o.stop(ulAC.currentTime + .02) } catch (e) {} };
addEventListener('pointerdown', () => { try { ulAC = ulAC || new (window.AudioContext || window.webkitAudioContext)(); ulAC.resume() } catch (e) {} }, { once: true });
const UL_STAGE = () => `<div class="ust ust-7"><div class="ul-stage" data-ul-stage><div class="ul-top"><span class="ul-count" data-ul-count></span></div>
  <div class="ul-track" data-ul-track aria-hidden="true"></div><div class="ul-shadow" data-ul-shadow aria-hidden="true"></div>
  <div class="ul-lens" data-ul-lens><div class="ul-core" role="button" tabindex="0" data-u-open><span class="sr">Apply: </span><div class="ul-ph ul-a"></div><div class="ul-ph ul-b"></div><div class="ul-lt" data-ul-lt></div></div><div class="ul-spec" aria-hidden="true"></div><div class="ul-rim" aria-hidden="true"></div><span class="ul-urg" data-i18n="u.tag">Hiring today</span></div>
  <div class="ul-nav"><button type="button" class="ul-btn" data-ul-step="-1">${ulIc('l')}<span data-ul-l="prev"></span></button><button type="button" class="ul-btn" data-ul-step="1"><span data-ul-l="next"></span>${ulIc('r')}</button><button type="button" class="ul-btn ul-snd" data-ul-snd aria-pressed="${ulSound}">${ulIc('snd')}</button></div></div>
  <div class="ul-body" data-ul-body aria-live="polite"></div></div>`;
let ulPos = 0, ulFlip = 0, ulSpeaking = false;
function ulBuild(box) {
  const tr = $('[data-ul-track]', box); if (!tr || !URG) return;
  const all = URG.concat(URG).concat(URG);
  tr.innerHTML = all.map(p => { const u = ulPic(p); return `<div class="ul-cd"${u ? ` style="background-image:url('${String(u).replace(/'/g, '%27')}')"` : ''}><b>${esc(ulNice(p.title))}</b></div>` }).join('');
  ulPos = URG.length + urgIdx; ulMove(box, false);
}
function ulMove(box, anim) {
  const tr = $('[data-ul-track]', box); if (!tr || !tr.children.length) return;   // the place is worked out by CSS (--p), so nothing waits for the page to be measured
  tr.style.transition = anim && !reduce ? 'transform 1.05s cubic-bezier(.3,1.22,.4,1)' : 'none'; tr.style.setProperty('--p', ulPos);
  const k = tr.children; for (let q = Math.max(0, ulPos - 3); q < Math.min(k.length, ulPos + 4); q++) k[q].classList.toggle('near', Math.abs(q - ulPos) === 1);
}
function ulPaint(box, p) {
  const L = ulT(), lens = $('[data-ul-lens]', box), body = $('[data-ul-body]', box); if (!lens || !body) return;
  const a = $('.ul-ph.on', lens) || $('.ul-ph.ul-a', lens), b = a.classList.contains('ul-a') ? $('.ul-ph.ul-b', lens) : $('.ul-ph.ul-a', lens), u = urgPic(p);
  b.style.backgroundImage = u ? `url("${String(u).replace(/"/g, '%22')}")` : ''; a.classList.remove('on'); b.classList.add('on'); lens.classList.toggle('ul-flyer', p.kind !== 'card');
  $('[data-ul-lt]', box).innerHTML = `<small>${esc(String(ulPlace(p)).toUpperCase())}</small><b>${esc(ulNice(p.title))}</b>`;
  $('[data-ul-count]', box).textContent = (urgIdx + 1) + ' ' + L.of + ' ' + URG.length;
  $$('[data-ul-l]', box).forEach(el => el.textContent = L[el.dataset.ulL]);
  const m = p.meta || {}, desc = [m.desc, p.kind !== 'card' ? p.text : ''].filter(Boolean).join(' ').trim();
  body.innerHTML = `<div class="ul-swap">${p.kind !== 'card' && p.img ? `<div><button type="button" class="ul-chip" data-ul-poster>${ulIc('full')}${L.poster}</button></div>` : ''}
    <div class="ul-title"><h3>${esc(ulNice(p.title))}</h3><p>${ulIc('pin')}${esc(ulNice(ulPlace(p)))}</p></div>
    <div class="ul-facts">${ulFacts(p).map(f => `<div class="ul-fact ${f[3] || ''}"><span class="ul-ic">${ulIc(f[0])}</span><span><b>${f[1]}</b><small>${f[2]}</small></span></div>`).join('')}</div>
    ${(m.ben || []).length ? `<div class="ul-sec"><h4>${L.get}</h4><div class="ul-ticks">${m.ben.map(x => `<span>${ulIc(/meal|food|lunch|ifunguro/i.test(x) ? 'food' : 'star')}${esc(x)}</span>`).join('')}</div></div>` : ''}
    ${(m.duties || []).length ? `<div class="ul-sec"><h4>${L.duty || 'What you will do'}</h4><div class="ul-ticks">${m.duties.map(x => `<span>${ulIc('chk')}${esc(x)}</span>`).join('')}</div></div>` : ''}
    ${(m.req || []).length ? `<div class="ul-sec"><h4>${L.ask}</h4><div class="ul-ticks">${m.req.map(x => `<span>${ulIc('chk')}${esc(x)}</span>`).join('')}</div></div>` : ''}
    ${desc ? `<p class="ul-desc">${esc(desc)}</p>` : ''}
    <div class="ul-bar"><button class="btn btn-p ul-apply" type="button" data-ul-apply><span data-i18n="u.apply">Apply now</span></button><button type="button" class="ul-round" data-ul-listen aria-label="${L.listen}">${ulIc('spk')}</button><a class="ul-round" href="tel:+250782091442" aria-label="${L.call}">${ulIc('tel')}</a></div></div>`;
  applyLang(body);
  if (ulSpeaking) { try { speechSynthesis.cancel() } catch (e) {} ulSpeaking = false }
}
function ulGo(box, from, to, animate) {
  const n = URG.length; let step = to - from; if (step > n / 2) step -= n; if (step < -n / 2) step += n;
  const lens = $('[data-ul-lens]', box); if (!lens) return;
  if (!$('[data-ul-track]', box).children.length) ulBuild(box);
  if (animate && step && !reduce && lens.animate) {
    ulPos += step; buzz(5); ulClick(.8);
    lens.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.07,.93) translateY(6px)', offset: .25 }, { transform: 'scale(.96,1.05) translateY(-4px)', offset: .55 }, { transform: 'scale(1.015,.99)', offset: .8 }, { transform: 'scale(1,1)' }], { duration: 1000, easing: 'cubic-bezier(.3,.9,.3,1)' });
    const sh = $('[data-ul-shadow]', box); sh && sh.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25,.8)' }, { transform: 'scale(1)' }], { duration: 1000 });
    ulFlip ^= 1; $('.ul-spec', lens).style.setProperty('--sx', ulFlip ? '340%' : '0%');
    ulMove(box, true);
    setTimeout(() => { ulPaint(box, URG[urgIdx]); buzz(14); ulClick(1.4); if (ulPos < n || ulPos >= 2 * n) { ulPos = ((ulPos % n) + n) % n + n; setTimeout(() => ulMove(box, false), 750) } }, 380);
  } else { ulPos = n + urgIdx; ulMove(box, false); ulPaint(box, URG[urgIdx]) }
}
function ulWire(box) {
  if (box.__ul) return; box.__ul = true;
  let sx = 0, sy = 0;
  box.addEventListener('pointerdown', e => { if (e.target.closest('[data-ul-stage]')) { sx = e.clientX; sy = e.clientY } });
  box.addEventListener('pointerup', e => { if (!e.target.closest('[data-ul-stage]') || e.target.closest('button')) return; const d = e.clientX - sx; if (Math.abs(d) > 30 && Math.abs(d) > Math.abs(e.clientY - sy)) { urgPaused = false; showUrgent(document, urgIdx + (d < 0 ? 1 : -1), true) } });
  box.addEventListener('click', e => {
    const st = e.target.closest('[data-ul-step]'); if (st) { showUrgent(document, urgIdx + +st.dataset.ulStep, true); return }
    if (e.target.closest('[data-ul-snd]')) { ulSound = !ulSound; try { localStorage.setItem('ej-ul-snd', ulSound ? '1' : '0') } catch (x) {} e.target.closest('[data-ul-snd]').setAttribute('aria-pressed', String(ulSound)); return }
    if (e.target.closest('[data-ul-apply]')) { const p = URG[urgIdx]; jvOpen({ kind: 'urgent', post: p }, () => openApply(p)); return }
    if (e.target.closest('[data-ul-poster]')) { const p = URG[urgIdx]; ulPoster(p.img); return }
    const ls = e.target.closest('[data-ul-listen]'); if (ls) {
      if (!('speechSynthesis' in window)) return;
      if (ulSpeaking) { speechSynthesis.cancel(); ulSpeaking = false; ls.classList.remove('on'); return }
      const u = new SpeechSynthesisUtterance(ulSay(URG[urgIdx])); u.lang = lang === 'fr' ? 'fr-FR' : 'en-GB'; u.rate = .92; u.onend = () => { ulSpeaking = false; ls.classList.remove('on') };
      speechSynthesis.speak(u); ulSpeaking = true; ls.classList.add('on'); urgPaused = true; buzz(10);
    }
  });
  
}
function ulPoster(src) {
  let el = $('#ulposter'); if (!el) { el = document.createElement('div'); el.id = 'ulposter'; el.className = 'ul-poster'; el.innerHTML = '<img alt="">'; el.addEventListener('click', () => el.classList.remove('on')); document.body.append(el) }
  $('img', el).src = src; el.classList.add('on');
}
UST[7] = UL_STAGE;
let urgDuoHTML = null;
function urgStage(box, d) {
  const st = $('.stage', box); if (!st) return;
  if (urgDuoHTML === null) urgDuoHTML = st.innerHTML;
  st.innerHTML = d === 0 || !UST[d] ? urgDuoHTML : UST[d]();
  st.dataset.ust = d; box.dataset.ust = d;
  // Monday: the phone is exactly as tall as the laptop screen, so both stand side by side, level
  if (d === 0 && 'ResizeObserver' in window) { const scr = $('.fold-screen', st), ph = $('.duo-ph', st); if (scr && ph) { const ro = new ResizeObserver(() => { if (!ph.isConnected) return ro.disconnect(); ph.style.height = scr.offsetHeight + 'px' }); ro.observe(scr) } }
  if (d === 0) { // Monday: tag the pieces so they magic-move too
    const tag = (s, v) => { const el = $(s, st); if (el) el.dataset.mm = v };
    tag('.pane-l', 'z'); tag('.pane-r .u-meta', 't'); tag('.pane-r h3', 'r'); tag('.pane-r p', 'b'); tag('.pane-r .btn', 'l');
  }
  applyLang(st);
}
// ---- Magic Move: every piece leaves towards its own side, the new job’s pieces arrive from different places and lock together ----
const MMV = { l: [-1, 0, 0], r: [1, 0, 0], t: [0, -1, 0], b: [0, 1, 0], z: [0, 0, 1] };
function mmT(dir, k) { const v = MMV[dir] || MMV.b, s = 1 + v[2] * -.14 * k; return `perspective(900px) translate3d(${v[0] * 56 * k}px,${v[1] * 38 * k}px,${-40 * Math.abs(k)}px) scale(${s}) rotateY(${v[0] * 6 * k}deg) rotateX(${v[1] * -4 * k}deg)` }
function mmSwap(box, fill, glide) {
  if (reduce || !box.animate) { fill(); return }
  const vis = el => el.offsetParent !== null;
  const olds = $$('[data-mm]', box).filter(vis);
  const outs = olds.map((el, i) => el.animate([{ transform: 'none', opacity: 1, filter: 'blur(0)' }, { transform: mmT(el.dataset.mm, .5), opacity: 0, filter: 'blur(10px)' }], { duration: 700, delay: i * 45, easing: 'cubic-bezier(.55,0,.7,.35)', fill: 'forwards' }));
  // the thumbnail of the next job (in the list) flies into the big picture — the shared element of the move
  const th = glide && glide.querySelector('img,.pcw'), med = $('.u-media', box) || $('.pane-l', box);
  if (th && med && vis(th) && vis(med)) {
    const a = th.getBoundingClientRect(), b = med.getBoundingClientRect(), g = th.cloneNode(true);
    Object.assign(g.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, zIndex: 60, pointerEvents: 'none', borderRadius: '10px', objectFit: 'cover', overflow: 'hidden', transformOrigin: 'top left' });
    document.body.append(g);
    g.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width},${b.height / a.height})`, opacity: .0 }], { duration: 1500, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' }).onfinish = () => g.remove();
  }
  Promise.all(outs.map(a => a.finished.catch(() => {}))).then(() => {
    fill(); outs.forEach(a => a.cancel());
    $$('[data-mm]', box).filter(vis).forEach((el, i) => el.animate([{ transform: mmT(el.dataset.mm, -1), opacity: 0, filter: 'blur(14px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: 1600, delay: 120 + i * 140, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    setTimeout(() => buzz([3, 120, 3, 120, 6]), 900); // the soft “click” when everything locks together
  });
}
function mmIn(box) { if (reduce || !box.animate) return; $$('[data-mm]', box).filter(el => el.offsetParent !== null).forEach((el, i) => el.animate([{ transform: mmT(el.dataset.mm, -1), opacity: 0, filter: 'blur(14px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: 1600, delay: 120 + i * 140, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' })) }
// the next ad comes after 2 s (flyer) or 15 s (Endover card), then the same again — forever
function urgPlan(root) {
  clearTimeout(urgRot); const p = URG && URG[urgIdx]; if (!p || URG.length < 2 || reduce || urgPinned) return;
  urgRot = setTimeout(function go() {
    const box = $('[data-urgent]', root); if (!box || !box.isConnected) return;
    if (urgPaused || document.hidden || $('#ua').classList.contains('on') || ($('#usheet') && $('#usheet').classList.contains('on')) || ($('#ushare') && $('#ushare').classList.contains('on'))) { urgRot = setTimeout(go, 300); return }
    showUrgent(root, urgIdx + 1, true); buzz(4);
  }, urgDay === 7 ? 5000 : p.kind === 'card' ? 15000 : 2000);
}
// a job that reached its applicant limit: blurred, marked Full, and its Apply buttons switched off until it ends
function urgFull(box, p) {
  box.classList.toggle('u-isfull', !!p.full);
  $$('[data-ul-apply],[data-u-open]', box).forEach(b => { if (b.tagName === 'BUTTON') b.disabled = !!p.full; b.setAttribute('aria-disabled', String(!!p.full)) });
  $$('[data-u-fullnote]', box).forEach(x => x.remove());
  $$('.ul-urg', box).forEach(x => x.dataset.full = t('u.full'));
  if (p.full) { const bar = $('.ul-bar', box), card = $('[data-u-card]', box) || $('[data-u-img]', box), note = `<p class="u-fullnote" data-u-fullnote role="status"><b>${esc(t('u.full'))}</b> ${esc(t('u.fullp'))}</p>`;
    if (bar && bar.offsetParent) bar.insertAdjacentHTML('beforebegin', note); else if (card && card.parentNode) card.insertAdjacentHTML('afterend', note) }
}
function showUrgent(root, i, animate) {
  const box = $('[data-urgent]', root); if (!box || !URG.length) return;
  urgIdx = (i + URG.length) % URG.length; const p = URG[urgIdx], n = URG.length;
  const fill = () => {
    const cardKind = p.kind === 'card', im = $('[data-u-img]', box), cd = $('[data-u-card]', box);
    if (im && cd) { im.hidden = cardKind; cd.hidden = !cardKind; if (cardKind) cd.innerHTML = ejPhotoCard(p); else im.src = p.img }
    const set = (s, v) => $$(s, box).forEach(el => el.textContent = v);
    set('[data-u-title]', p.title); set('[data-u-text]', cardKind ? (p.meta && p.meta.desc || '') : (p.text || ''));
    set('[data-u-place]', [p.role, p.place].filter(Boolean).join(' in ') || (cardKind && p.meta ? p.meta.loc || '' : ''));
    set('[data-u-idx]', String(urgIdx + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'));
    $$('[data-u-nb]', box).forEach(el => { el.innerHTML = urgNb(URG[(urgIdx + +el.dataset.uNb + n * 2) % n]) });
    const bg = $('[data-u-bg]', box); if (bg) { const u = urgPic(p); bg.style.backgroundImage = u ? `url("${u.replace(/"/g, '%22')}")` : '' }
    $$('[data-u-dots] button', box).forEach((b, k) => b.setAttribute('aria-selected', String(k === urgIdx)));
    $$('[data-u-list] button', box).forEach((b, k) => b.setAttribute('aria-current', String(k === urgIdx)));
    tickUrgent(box); urgFull(box, p);
    $$('[data-u-island]', box).forEach(is => { $('.ip-la-l', is).textContent = p.title; is.classList.remove('live'); void is.offsetWidth; is.classList.add('live') });
    // Endover cards: the two photos take turns every 3.5 s, and the next card comes after 15 s. Flyers change every 2 s.
    clearInterval(urgFr);
    if (cardKind && !reduce) { let f = 0; urgFr = setInterval(() => { const c = $('[data-u-card]', box); if (!c || !c.isConnected) return clearInterval(urgFr); f = 1 - f; ejPhotoSwap(c, f); buzz(2) }, 3500) }
  };
  box.style.setProperty('--dw', (p.kind === 'card' ? 15 : 2) + 's');
  if (urgDay === 7) { const was = box.__ulIdx === undefined ? urgIdx : box.__ulIdx; box.__ulIdx = urgIdx; fill(); ulWire(box); ulGo(box, was, urgIdx, animate); urgPlan(root); if (urgPinned) urgPinBar(box); return }
  if (animate && !reduce) {
    document.documentElement.dataset.uMotion = String(urgDay);
    const li = $$('[data-u-list] button', box)[urgIdx];
    mmSwap(box, fill, li);
  } else fill();
  urgPlan(root);
  if (urgPinned) urgPinBar(box);
}
function tickUrgent(box) {
  const p = URG && URG[urgIdx]; if (!p) return; const t = leftTxt(p.expires - Date.now());
  $$('[data-u-left]', box).forEach(el => el.textContent = 'Ends in ' + t); $$('[data-u-clock]', box).forEach(el => el.textContent = t);
  const d = new Date(), hm = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); $$('[data-u-time]', box).forEach(el => el.textContent = hm);
  const dt = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); $$('[data-u-date]', box).forEach(el => el.textContent = dt);
  $$('[data-u-island] .ip-la-r', box).forEach(el => el.textContent = t);
}

// ---- phones only: "See all" → a lock-screen of job notifications → tap one → the advertising phone rewinds to it ----
let urgPinned = false;
function urgAllBtn(box) {
  let b = $('[data-u-all]', box); if (!b) { const head = $('.sec-head', box); b = document.createElement('button'); b.type = 'button'; b.className = 'u-all'; b.dataset.uAll = ''; head.after(b) }
  const th = URG.slice(0, 3).map(p => `<span class="u-all-th">${urgNb(p)}</span>`).join('');
  b.innerHTML = `<span class="u-all-ths" aria-hidden="true">${th}</span><span class="u-all-t"><b><i class="live" aria-hidden="true"></i>${URG.length} urgent ${URG.length === 1 ? 'job' : 'jobs'}</b><small data-i18n="u.pick">Tap the job you want</small></span><span class="u-all-go"><span data-i18n="u.see">See all</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
  b.removeAttribute('aria-label');
  applyLang(b);
}
function urgSheetEl() {
  let el = $('#usheet'); if (el) return el;
  el = document.createElement('div'); el.id = 'usheet'; el.className = 'usheet'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="usheet-wall" data-us-wall aria-hidden="true"></div><div class="usheet-in" role="dialog" aria-modal="true" aria-label="All urgent jobs">
    <button class="us-x" type="button" data-us-close aria-label="Close">✕</button>
    <div class="us-lock" aria-hidden="true"><img src="/img/logo-mark.svg" alt="" width="20" height="20"><p class="us-date" data-us-date></p><p class="us-time" data-us-time></p></div>
    <p class="us-head"><b data-i18n="u.all">All urgent jobs</b><span data-i18n="u.pick">Tap the job you want</span></p>
    <ul class="usheet-list" data-us-list></ul><i class="us-home" aria-hidden="true"></i></div>`;
  document.body.append(el); applyLang(el);
  el.addEventListener('click', e => { if (e.target.closest('[data-us-close]')) { buzz(); urgSheetClose() } });
  // swipe down to close, like a phone
  const inn = $('.usheet-in', el); let y0 = null, dy = 0;
  inn.addEventListener('touchstart', e => { if ($('.usheet-list', el).scrollTop > 0 && !e.target.closest('.us-lock,.us-head')) { y0 = null; return } y0 = e.touches[0].clientY; dy = 0 }, { passive: true });
  inn.addEventListener('touchmove', e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); inn.style.transform = `translateY(${dy}px)`; inn.style.opacity = String(1 - Math.min(dy / 500, .5)) }, { passive: true });
  inn.addEventListener('touchend', () => { if (y0 === null) return; inn.style.transform = ''; inn.style.opacity = ''; if (dy > 110) urgSheetClose(); y0 = null });
  return el;
}
let usFocus = null;
function urgSheetOpen() {
  const el = urgSheetEl(); usFocus = document.activeElement;
  const d = new Date();
  $('[data-us-time]', el).textContent = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
  $('[data-us-date]', el).textContent = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const u = urgPic(URG[urgIdx]); $('[data-us-wall]', el).style.backgroundImage = u ? `url("${u.replace(/"/g, '%22')}")` : '';
  $('[data-us-list]', el).innerHTML = URG.map((p, k) => `<li style="--i:${Math.min(k, 12)}"${p.full ? ' class="u-full"' : ''}><button type="button" class="us-n" data-us-pick="${k}"${k === urgIdx ? ' aria-current="true"' : ''}>${p.full ? `<b class="u-fullchip">${esc(t('u.full'))}</b>` : ''}
    <span class="us-app"><img src="/img/logo.svg?v=b2" alt="" width="38" height="38"></span>
    <span class="us-t"><span class="us-top"><b>Elite Jobs</b><em>${esc(leftTxt(p.expires - Date.now()))} left</em></span>
      <strong>${esc(p.title)}</strong><small>${esc([p.role, p.place || (p.meta && p.meta.loc)].filter(Boolean).join(' · ') || 'Urgent job')} · Tap to see the job</small></span>
    <span class="us-th">${urgNb(p)}</span></button></li>`).join('');
  el.classList.add('on'); el.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; buzz([3, 40, 3]);
  try { history.pushState({ usheet: 1 }, '') } catch (e) {} // the phone's Back button closes it
  setTimeout(() => { const c = $('[aria-current="true"]', el) || $('[data-us-pick]', el); c && c.focus({ preventScroll: true }) }, 80);
}
function urgSheetClose(fromBack) {
  const el = $('#usheet'); if (!el || !el.classList.contains('on')) return;
  el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  if (!fromBack) { try { if (history.state && history.state.usheet) { usBack = true; history.back() } } catch (e) {} }
  usFocus && usFocus.focus && usFocus.focus({ preventScroll: true });
}
// show only the job that was tapped; the advertising phone rewinds to it
function urgPin(k) {
  const box = $('[data-urgent]'); if (!box) return;
  urgPinned = true; clearTimeout(urgRot);
  const dev = $('.fold-screen', box) || $('.u-media', box) || box;
  (dev.closest('.fold') || dev).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  setTimeout(() => {
    if (!reduce) { dev.classList.remove('u-rewind'); void dev.offsetWidth; dev.classList.add('u-rewind') }
    if (k !== urgIdx) showUrgent(document, k, true); else urgPlan(document);
    urgPinBar(box);
  }, reduce ? 0 : 380);
}
function urgPinBar(box) {
  let b = $('[data-u-pinbar]', box);
  if (!urgPinned) { b && b.remove(); return }
  if (!b) { b = document.createElement('div'); b.className = 'u-pinbar'; b.dataset.uPinbar = ''; $('.stage', box).after(b) }
  b.innerHTML = `<span>Showing only <b>${esc(URG[urgIdx].title)}</b></span><button type="button" data-u-share aria-label="Share this urgent job">${SH_ICO.share}<span data-i18n="u.share">Share</span></button><button type="button" data-u-unpin>▶ Show all jobs</button>`; applyLang(b);
}
let usBack = false;
addEventListener('popstate', () => { const el = $('#usheet'); if (usBack || (el && el.classList.contains('on'))) window.__usPop = true; usBack = false; urgSheetClose(true) });
document.addEventListener('keydown', e => { if (e.key === 'Escape') urgSheetClose() });

// ---------------- share one urgent job ----------------
// Every urgent job has its own link (/j/ID). Pasted anywhere it shows the job's picture, title, place and pay,
// and opens the site on that job. The card picture (1080×1350) is drawn here on the device, for statuses and stories.
const shEnc = encodeURIComponent;
const SH_G = {
  fb: '<path fill="#fff" d="M13.4 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.7v3h2.6V21z"/>',
  x: '<path fill="#fff" d="M17.8 3.5h3l-6.6 7.5 7.8 9.5h-6.1l-4.8-6-5.5 6H2.6l7-8L2.2 3.5h6.2l4.3 5.5zm-1 15.3h1.7L7.3 5.1H5.5z"/>',
  in: '<path fill="#fff" d="M6.9 8.8H3.8V20h3.1zM5.3 3.5a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM20.2 13.6c0-3-1.6-5-4.3-5-1.4 0-2.4.8-2.8 1.5V8.8H10V20h3.1v-5.8c0-1.5.6-2.6 2-2.6s1.9 1.1 1.9 2.6V20h3.2z"/>',
  tg: '<path fill="#fff" d="M20.6 4.2 3.4 10.8c-1.1.5-1.1 1.1-.2 1.4l4.4 1.4 1.7 5.2c.2.6.4.8.8.8s.6-.2.9-.5l2.1-2 4.4 3.2c.8.5 1.4.2 1.6-.8l2.9-13.6c.3-1.2-.4-1.7-1.4-1.3zM9 13.3l9.3-5.9c.4-.3.8-.1.5.2l-7.7 7-.3 3.2z"/>',
  sms: '<path fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 6.5c0-1.1.9-2 2-2h12c1.1 0 2 .9 2 2v8c0 1.1-.9 2-2 2h-6.5L7 20v-3.5H6c-1.1 0-2-.9-2-2z"/><path stroke="#fff" stroke-width="2.2" stroke-linecap="round" d="M8.5 10.5h0M12 10.5h0M15.5 10.5h0"/>',
  ml: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.4" fill="none" stroke="#fff" stroke-width="1.8"/><path d="m4.5 7 7.5 6 7.5-6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
};
const SH_APPS = [
  ['wa', 'WhatsApp', '#25D366', (u, t) => `https://wa.me/?text=${shEnc(t + '\n' + u)}`],
  ['fb', 'Facebook', '#1877F2', u => `https://www.facebook.com/sharer/sharer.php?u=${shEnc(u)}`],
  ['x', 'X', '#111', (u, t) => `https://x.com/intent/post?text=${shEnc(t)}&url=${shEnc(u)}`],
  ['in', 'LinkedIn', '#0A66C2', u => `https://www.linkedin.com/sharing/share-offsite/?url=${shEnc(u)}`],
  ['tg', 'Telegram', '#229ED9', (u, t) => `https://t.me/share/url?url=${shEnc(u)}&text=${shEnc(t)}`],
  ['sms', 'SMS', '#34B35A', (u, t) => `sms:?&body=${shEnc(t + ' ' + u)}`],
  ['ml', 'Email', '#6E5BB3', (u, t, s) => `mailto:?subject=${shEnc(s)}&body=${shEnc(t + '\n\n' + u)}`]
];
const SH_ICO = {
  share: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14.5V3.5M8 7.2l4-3.7 4 3.7"/><path d="M8.5 10H7a2 2 0 0 0-2 2v6.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V12a2 2 0 0 0-2-2h-1.5"/></svg>',
  link: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1.2 1.2"/><path d="M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1.2-1.2"/></svg>',
  save: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.8 12 15.2l4.5-4.4"/><path d="M4.5 16.5v1.8c0 1.2 1 2.2 2.2 2.2h10.6c1.2 0 2.2-1 2.2-2.2v-1.8"/></svg>',
  more: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/></svg>'
};
const shUrl = p => location.origin + '/j/' + shEnc(p.id);
const shPlace = p => [p.role, p.place || (p.meta && p.meta.loc)].filter(Boolean).join(' in ');
function shText(p) {
  const pay = p.kind === 'card' && p.meta ? ejPay(p.meta) : null, pl = shPlace(p);
  return `Urgent hiring: ${p.title}${pl ? ' — ' + pl : ''}${pay && pay.u ? '. ' + pay.v + ' ' + pay.u.split(' · ')[0] : ''}. Apply before it closes:`;
}
// ---- the card picture ----
const SH_BLOB = {};
function shImg(u) {
  return new Promise(res => { if (!u) return res(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async'; let done = false;
    const end = v => { if (!done) { done = true; res(v) } }; i.onload = () => end(i); i.onerror = () => end(null); setTimeout(() => end(null), 9000); i.src = u });
}
let shLogo = null;
async function shLogoImg() {
  if (shLogo) return shLogo;
  try { const t = await (await fetch('/img/logo-mark.svg')).text(); shLogo = await shImg('data:image/svg+xml;charset=utf-8,' + shEnc(t.replace('<svg ', '<svg width="300" height="300" '))) } catch (e) { shLogo = null }
  return shLogo;
}
function shCover(x, im, X, Y, W, H) { const s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s; x.drawImage(im, X + (W - w) / 2, Y + (H - h) / 2, w, h) }
function shRR(x, X, Y, W, H, r) { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, W, H, r); else { x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r) } x.closePath() }
function shWrap(x, s, max, lines) {
  const out = []; let cur = '';
  for (const w of String(s).split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width <= max || !cur) cur = t; else { out.push(cur); cur = w } }
  if (cur) out.push(cur);
  if (out.length > lines) { out.length = lines; let l = out[lines - 1]; while (l && x.measureText(l + '…').width > max) l = l.slice(0, -1); out[lines - 1] = l.trim() + '…' }
  return out;
}
async function shCard(p) {
  if (SH_BLOB[p.id]) return SH_BLOB[p.id];
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  try { await Promise.all([document.fonts.load('800 80px Geist'), document.fonts.load('600 40px Geist')]) } catch (e) {}
  const F = (w, s) => `${w} ${s}px Geist, system-ui, -apple-system, sans-serif`;
  const card = p.kind === 'card', m = p.meta || {}, id = EJ_TPL[p.tpl] ? p.tpl : 'gen', T = EJ_TPL[id];
  const ph = card ? (ejPhotos(id, p.title, m)[0] || {}).u : p.img;
  const [im, logo] = await Promise.all([shImg(ph ? (card ? ph.replace(/([?&])w=\d+/, '$1w=1080').replace(/([?&])q=\d+/, '$1q=82') : ph) : ''), shLogoImg()]);
  x.fillStyle = '#120E26'; x.fillRect(0, 0, W, H);
  let y;
  if (card) {
    const PH = 860;
    if (im) shCover(x, im, 0, 0, W, PH);
    else { const g = x.createLinearGradient(0, 0, W, PH); g.addColorStop(0, T.c[0]); g.addColorStop(1, T.c[1]); x.fillStyle = g; x.fillRect(0, 0, W, PH);
      const gi = await shImg('data:image/svg+xml;charset=utf-8,' + shEnc(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="360" height="360" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${EJ_GLYPH[T.g] || EJ_GLYPH.bolt}</svg>`));
      if (gi) x.drawImage(gi, (W - 360) / 2, 230, 360, 360) }
    let g = x.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, 'rgba(10,8,22,.62)'); g.addColorStop(1, 'rgba(10,8,22,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 260);
    g = x.createLinearGradient(0, PH - 420, 0, PH); g.addColorStop(0, 'rgba(18,14,38,0)'); g.addColorStop(1, '#120E26'); x.fillStyle = g; x.fillRect(0, PH - 420, W, 420);
    g = x.createRadialGradient(0, H, 0, 0, H, 900); g.addColorStop(0, T.c[0] + '55'); g.addColorStop(1, T.c[0] + '00'); x.fillStyle = g; x.fillRect(0, PH - 300, W, H);
    y = 700;
    // field chip
    x.font = F(600, 30); const cat = (EJ_CATS.find(k => k[0] === (m.cat && m.cat !== 'gen' ? m.cat : id)) || [0, T.n])[1];
    const cw = x.measureText(cat).width + 48; shRR(x, 64, y, cw, 54, 27); x.fillStyle = 'rgba(255,255,255,.16)'; x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(cat, 88, y + 28); y += 96;
    x.font = F(800, 88); x.textBaseline = 'alphabetic'; let ls = shWrap(x, p.title, W - 128, 3);
    if (ls.length > 2) { x.font = F(800, 72); ls = shWrap(x, p.title, W - 128, 3) }
    const lh = ls.length > 2 ? 78 : 92; x.fillStyle = '#fff'; ls.forEach((l, i) => x.fillText(l, 64, y + 64 + i * lh)); y += 64 + (ls.length - 1) * lh + 30;
    const pl = shPlace(p); if (pl) { x.font = F(500, 38); x.fillStyle = 'rgba(255,255,255,.78)'; x.fillText(shWrap(x, pl, W - 128, 1)[0], 64, y + 40); y += 64 }
    const pay = ejPay(m); x.font = F(700, 50); x.fillStyle = '#fff'; x.fillText(pay.v, 64, y + 56);
    if (pay.u) { const pw = x.measureText(pay.v).width; x.font = F(500, 32); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillText(pay.u.split(' · ')[0], 64 + pw + 16, y + 56) }
  } else {
    if (im) { x.save(); x.filter = 'blur(48px) brightness(.5) saturate(1.2)'; shCover(x, im, -80, -80, W + 160, H + 160); x.restore();
      const bw = W - 160, bh = H - 470, s = Math.min(bw / im.width, bh / im.height), w = im.width * s, h = im.height * s, X = (W - w) / 2, Y = 170 + (bh - h) / 2;
      x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 60; x.shadowOffsetY = 24; shRR(x, X, Y, w, h, 36); x.fillStyle = '#000'; x.fill(); x.restore();
      x.save(); shRR(x, X, Y, w, h, 36); x.clip(); x.drawImage(im, X, Y, w, h); x.restore() }
    x.font = F(800, 62); x.fillStyle = '#fff'; const ls = shWrap(x, p.title, W - 128, 2); ls.forEach((l, i) => x.fillText(l, 64, H - 236 + i * 66 - (ls.length - 1) * 66));
    y = 0;
  }
  // urgent pill, top left; brand, top right
  const left = leftTxt(p.expires - Date.now()), pillT = `Urgent hiring · ends in ${left}`;
  x.font = F(600, 32); x.textBaseline = 'middle'; const pw = x.measureText(pillT).width + 86;
  shRR(x, 64, 64, pw, 68, 34); x.fillStyle = 'rgba(14,10,30,.62)'; x.fill();
  x.beginPath(); x.arc(64 + 38, 98, 9, 0, 7); x.fillStyle = '#FF4D4D'; x.fill(); x.beginPath(); x.arc(64 + 38, 98, 17, 0, 7); x.fillStyle = 'rgba(255,77,77,.28)'; x.fill();
  x.fillStyle = '#fff'; x.fillText(pillT, 64 + 64, 99);
  // footer: the link to apply
  const fy = H - 140; shRR(x, 48, fy, W - 96, 96, 48); x.fillStyle = 'rgba(255,255,255,.1)'; x.fill();
  if (logo) x.drawImage(logo, 76, fy + 22, 52, 52);
  x.font = F(700, 32); x.fillStyle = '#fff'; x.fillText('Elite Jobs Rwanda', 144, fy + 49);
  const link = location.host.replace(/^www\./, '') + '/j/' + p.id; x.font = F(600, 28); const lw = x.measureText(link).width;
  shRR(x, W - 76 - lw - 44, fy + 18, lw + 44, 60, 30); x.fillStyle = '#fff'; x.fill(); x.fillStyle = '#3A2C6E'; x.fillText(link, W - 76 - lw - 22, fy + 49);
  let blob = null; try { blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)) } catch (e) { blob = null }
  return (SH_BLOB[p.id] = blob);
}
// ---- the share panel ----
let shFocus = null, shPost = null;
function shEl() {
  let el = $('#ushare'); if (el) return el;
  el = document.createElement('div'); el.id = 'ushare'; el.className = 'ushare'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="ush-bg" data-sh-close></div><div class="ush-in" role="dialog" aria-modal="true" aria-labelledby="ush-t"><i class="ush-grab" aria-hidden="true"></i>
    <button class="ush-x" type="button" data-sh-close aria-label="Close"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>
    <div class="ush-prev" data-sh-prev aria-hidden="true"><i class="ush-load"></i></div>
    <div class="ush-side"><h2 id="ush-t" data-i18n="sh.h">Share this job</h2><p class="ush-job" data-sh-job></p>
    <div class="ush-apps" data-sh-apps></div>
    <div class="ush-acts"><button type="button" class="ush-a" data-sh-copy>${SH_ICO.link}<span data-i18n="sh.copy">Copy link</span><small data-sh-url></small></button>
    <button type="button" class="ush-a" data-sh-save>${SH_ICO.save}<span data-i18n="sh.save">Save the job card</span><small data-i18n="sh.saveP">A picture for your status or story</small></button>
    <button type="button" class="ush-a" data-sh-more hidden>${SH_ICO.more}<span data-i18n="sh.more">More apps</span><small data-i18n="sh.moreP">Instagram, Snapchat and the rest</small></button></div></div></div>`;
  document.body.append(el); applyLang(el);
  el.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-sh-close]')) { buzz(); return shClose() }
    if (t.closest('[data-sh-copy]')) return shCopy();
    if (t.closest('[data-sh-save]')) return shSave();
    if (t.closest('[data-sh-more]') || t.closest('[data-sh-prev]')) return shNative();
    const a = t.closest('[data-sh-app]'); if (a) { buzz(4); setTimeout(shClose, 300) }
  });
  const inn = $('.ush-in', el); let y0 = null, dy = 0;
  inn.addEventListener('touchstart', e => { if (!e.target.closest('.ush-grab,.ush-prev,h2')) { y0 = null; return } y0 = e.touches[0].clientY; dy = 0 }, { passive: true });
  inn.addEventListener('touchmove', e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); inn.style.transform = `translateY(${dy}px)` }, { passive: true });
  inn.addEventListener('touchend', () => { if (y0 === null) return; inn.style.transform = ''; if (dy > 100) shClose(); y0 = null });
  return el;
}
function urgShare(p) {
  if (!p) return; shPost = p; const el = shEl(), u = shUrl(p), t = shText(p), s = p.title + ' — urgent job · Elite Jobs Rwanda';
  shFocus = document.activeElement;
  $('[data-sh-job]', el).textContent = p.title + (shPlace(p) ? ' · ' + shPlace(p) : '');
  $('[data-sh-url]', el).textContent = u.replace(/^https?:\/\/(www\.)?/, '');
  $('[data-sh-apps]', el).innerHTML = SH_APPS.map(([k, n, c, f]) => `<a class="ush-app" data-sh-app="${k}" href="${esc(f(u, t, s))}" ${k === 'sms' || k === 'ml' ? '' : 'target="_blank" rel="noopener"'}><span class="ush-ic" style="--c:${c}">${k === 'wa' ? WA_ICON.replace(/fill="[^"]*"/, 'fill="#fff"') : `<svg viewBox="0 0 24 24" aria-hidden="true">${SH_G[k]}</svg>`}</span><span>${n}</span></a>`).join('');
  $('[data-sh-more]', el).hidden = !navigator.share;
  const pv = $('[data-sh-prev]', el); pv.innerHTML = '<i class="ush-load"></i>'; pv.classList.toggle('tap', !!navigator.share);
  el.classList.add('on'); el.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; buzz([3, 40, 3]);
  try { history.pushState({ ushare: 1 }, '') } catch (e) {}
  setTimeout(() => { const f = $('.ush-app', el); f && f.focus({ preventScroll: true }) }, 60);
  shCard(p).then(b => { if (shPost !== p || !b) { if (!b) pv.innerHTML = urgNb(p); return } const im = new Image(); im.alt = ''; im.src = URL.createObjectURL(b); pv.innerHTML = ''; pv.append(im) });
}
let shBack = false;
function shClose(fromBack) {
  const el = $('#ushare'); if (!el || !el.classList.contains('on')) return;
  el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); if (!$('#usheet.on')) document.body.style.overflow = '';
  if (!fromBack) { try { if (history.state && history.state.ushare) { shBack = true; history.back() } } catch (e) {} }
  shFocus && shFocus.focus && shFocus.focus({ preventScroll: true });
}
const SH_MSG = { copied: { en: 'Link copied', rw: 'Umurongo wakoporowe', fr: 'Lien copié' }, saved: { en: 'Job card saved', rw: 'Ifoto y’akazi yabitswe', fr: 'Carte enregistrée' }, wait: { en: 'The card is still being made — try again in a moment', rw: 'Ifoto iracyategurwa — ongera ugerageze', fr: 'La carte est en préparation — réessayez' }, closed: { en: 'That urgent job has closed. Here are the ones open now.', rw: 'Ako kazi kihutirwa karafunze. Dore akandi gafunguye ubu.', fr: 'Cette offre urgente est fermée. Voici celles ouvertes maintenant.' } };
const shSay = k => toast((SH_MSG[k] || {})[lang] || SH_MSG[k].en);
async function shCopy() {
  const u = shUrl(shPost); buzz([6, 30, 6]);
  try { await navigator.clipboard.writeText(u) } catch (e) { const i = document.createElement('textarea'); i.value = u; document.body.append(i); i.select(); try { document.execCommand('copy') } catch (x) {} i.remove() }
  const b = $('[data-sh-copy]'); b.classList.add('done'); setTimeout(() => b.classList.remove('done'), 1600); shSay('copied');
}
async function shSave() {
  const b = SH_BLOB[shPost.id] || await shCard(shPost); if (!b) return shSay('wait');
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'elitejobs-' + String(shPost.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '.jpg';
  document.body.append(a); a.click(); a.remove(); buzz([6, 30, 6]); shSay('saved');
}
// the phone's own share sheet: with the card picture when the phone can take files, else the link
async function shNative() {
  if (!navigator.share) return; const p = shPost, u = shUrl(p), t = shText(p), b = SH_BLOB[p.id];
  const f = b && typeof File === 'function' ? new File([b], 'elitejobs-urgent-job.jpg', { type: 'image/jpeg' }) : null;
  try {
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], text: t + '\n' + u, title: p.title });
    else await navigator.share({ title: p.title, text: t, url: u });
    shClose();
  } catch (e) { if (e && e.name !== 'AbortError') { try { await navigator.share({ title: p.title, text: t, url: u }); shClose() } catch (x) {} } }
}
addEventListener('popstate', () => { const el = $('#ushare'); if (shBack || (el && el.classList.contains('on'))) window.__usPop = true; shBack = false; shClose(true) });
document.addEventListener('keydown', e => { if (e.key === 'Escape') shClose() });
document.addEventListener('click', e => { const b = e.target.closest('[data-u-share]'); if (!b) return; e.preventDefault(); buzz(); urgShare(URG[urgIdx]) });
// a share button next to every "Apply now" in the urgent section
function urgShareBtns(box) {
  $$('.btn[data-u-open]', box).forEach(a => { if (a.nextElementSibling && a.nextElementSibling.matches('[data-u-share]')) return;
    const s = document.createElement('button'); s.type = 'button'; s.className = 'btn btn-g liquid-sm u-share'; s.dataset.uShare = ''; if (a.dataset.mm) s.dataset.mm = a.dataset.mm;
    s.innerHTML = SH_ICO.share + '<span data-i18n="u.share">Share</span>'; s.setAttribute('aria-label', 'Share this urgent job'); a.after(s); applyLang(s) });
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-u-all]')) { urgSheetOpen(); return }
  if (e.target.closest('[data-u-unpin]')) { urgPinned = false; buzz(); const box = $('[data-urgent]'); urgPinBar(box); showUrgent(document, urgIdx + 1, true); return }
  const pick = e.target.closest('[data-us-pick]'); if (!pick) return;
  const k = +pick.dataset.usPick; pick.classList.add('tapped'); buzz([4, 60, 6]);
  setTimeout(() => { urgSheetClose(); urgPin(k) }, reduce ? 0 : 160);
});
async function initUrgent(root, force) {
  const box = $('[data-urgent]', root);
  if (!box) { await loadUrgent(force); setTimeout(ntCheck, 2200); return }
  const grid = $('[data-urgent-grid]', box), note = $('[data-urgent-note]', box);
  if (!grid || !note || box.__loading) return;
  box.hidden = false;
  box.__loading = true;
  grid.setAttribute('aria-busy', 'true');
  if (grid.__rendered === undefined) grid.innerHTML = '<div class="jb-card jb-sk" aria-hidden="true"></div>';
  await loadUrgent(force);
  box.__loading = false;
  grid.removeAttribute('aria-busy');
  if (!box.isConnected) return;
  const T = jbT();
  note.hidden = feedError || URG.length > 0;
  const html = feedError
    ? `<div role="alert" class="empty">${T.err} <button type="button" class="btn btn-g" data-feed-retry>${T.retry}</button></div>`
    : URG.map(jbCard).join('');
  if (grid.__rendered !== html) {
    grid.innerHTML = html;
    grid.__rendered = html;
    syncSaved(grid);
  }
  if (!grid.__jbBound) {
    grid.__jbBound = true;
    grid.addEventListener('click', e => {
      if (e.target.closest('[data-feed-retry]')) return initUrgent(root, true);
      const card = e.target.closest('[data-jb-id]');
      const p = card && URG.find(x => x.id === card.dataset.jbId);
      if (!p) return;
      if (e.target.closest('[data-jb-apply]')) openApply(p);
      else if (e.target.closest('[data-jb-details]')) jvOpen({ kind: 'urgent', post: p }, () => openApply(p));
      else if (e.target.closest('[data-jb-share]')) urgShare(p);
    });
    const timer = setInterval(() => {
      if (!box.isConnected) return clearInterval(timer);
      if (!document.hidden && !grid.contains(document.activeElement)) initUrgent(root, true);
    }, 60000);
    setTimeout(ntCheck, 2200);
  }
  const want = new URLSearchParams(location.search).get('job');
  if (want && !feedError && !box.__jobDone) {
    box.__jobDone = true;
    const p = URG.concat(ABR).find(x => x.id === want);
    if (p) jvOpen({ kind: 'urgent', post: p }, () => openApply(p));
    else shSay('closed');
  }
  if (location.hash === '#urgent' && !box.__urgScrolled) { box.__urgScrolled = true; box.scrollIntoView() }
}

// the 3-chapter application
const UA = { post: null, ch: 0, files: [null, null, null], docs: { cv: null, dip: null } };
const uaRules = () => Object.assign({ cv: false, dip: false, gender: 'any' }, (UA.post && UA.post.rules) || {});
// ---- position picker: one position only, grouped, with search ----
function posInit() {
  const box = $('[data-ua-pos-list]'); if (!box || box.dataset.ready) return; box.dataset.ready = '1';
  box.innerHTML = Object.entries(EJ_POS).map(([c, v]) => `<div class="pc" data-pc>${esc(c)}</div>` + v.split('|').sort().map(n => `<label class="pr" data-n="${esc(n.toLowerCase())}"><input type="radio" name="position" value="${esc(n)}"><span>${esc(n)}</span></label>`).join('')).join('');
  const q = $('[data-ua-pos-q]'), other = $('[data-ua-pos-other]'), pick = $('[data-ua-pos-pick]');
  const show = () => { const t = q.value.trim().toLowerCase(); let any = false; let cur = null, has = false;
    $$('.pc,.pr', box).forEach(el => { if (el.matches('.pc')) { if (cur) cur.hidden = !has; cur = el; has = false; el.hidden = false; return } const ok = !t || el.dataset.n.includes(t); el.hidden = !ok; if (ok) { has = true; any = true } });
    if (cur) cur.hidden = !has; $('[data-ua-pos-none]').hidden = any; };
  q.addEventListener('input', show);
  box.addEventListener('change', e => { if (e.target.name === 'position') { other.value = ''; pick.textContent = e.target.value; buzz(8) } });
  other.addEventListener('input', () => { if (other.value.trim()) { const r = $('input[name="position"]:checked', box); if (r) r.checked = false; pick.textContent = other.value.trim() } });
}
document.addEventListener('change', e => { if (e.target && e.target.name === 'member') { const b = $('[data-ua-memno]'); if (b) b.hidden = !e.target.checked } });
function posValue() { const r = $('[data-ua-form] input[name="position"]:checked'); return r ? r.value : ($('[data-ua-pos-other]').value || '').trim() }
function posPreset(p) {
  const q = $('[data-ua-pos-q]'), other = $('[data-ua-pos-other]'), pick = $('[data-ua-pos-pick]'); q.value = ''; other.value = ''; pick.textContent = ''; $$('[data-ua-pos-list] [hidden]').forEach(x => x.hidden = false); $('[data-ua-pos-none]').hidden = true;
  $$('[data-ua-pos-list] input').forEach(i => i.checked = false);
  if (p.kind === 'card') { // a job card is one job: choose the matching position for the person (they can change it)
    const t = ejNorm(p.title).split(' ').map(ejStem); let best = null;
    EJ_POS_ALL.forEach(x => { const w = ejNorm(x.n).split(' ').map(ejStem); if (w.every(k => t.includes(k)) && (!best || w.length > best.w)) best = { n: x.n, w: w.length } });
    if (best) { const r = $$('[data-ua-pos-list] input').find(i => i.value === best.n); if (r) { r.checked = true; pick.textContent = best.n } }
  }
}
// this phone remembers which jobs it already applied for (the website also checks the phone number and ID)
const UA_DONE = { get() { try { return JSON.parse(localStorage.getItem('ej-applied') || '{}') } catch (e) { return {} } },
  has(p, pos) { return !!this.get()[p.id + '|' + String(pos).toLowerCase()] },
  add(p, pos) { try { const m = this.get(); m[p.id + '|' + String(pos).toLowerCase()] = Date.now(); localStorage.setItem('ej-applied', JSON.stringify(m)) } catch (e) {} } };
const EJ_LIMIT = { fr: 'Vous n’avez plus de candidatures disponibles sur votre compte Elitejobs. Pour continuer à postuler, prenez un abonnement Elitejobs : passez à notre bureau à Kigali ou appelez le +250 782 091 442.',
  rw: 'Amahirwe yawe yo gusaba akazi yarangiye. Kugira ngo ukomeze gusaba, fata ifatabuguzi rya Elitejobs: sura ibiro byacu i Kigali cyangwa uhamagare +250 782 091 442.' };
const UA_DUP = { en: 'You already applied for this job. We have your application — please wait for our call.', rw: 'Wamaze gusaba aka kazi. Ubusabe bwawe twarabubonye — tegereza ko tuguhamagara.', fr: 'Vous avez déjà postulé à cette offre. Nous avons votre candidature — attendez notre appel.' };
function openApply(p) {
  if (!p) return; if (p.removed || p.expires <= Date.now()) return shSay('closed'); if (p.full) { buzz([10, 40, 10]); toast(t('u.fullp'), 'info'); return }
  if (!signedIn()) return needSignIn({ t: 'urgent', id: p.id }); UA.post = p; UA.ch = 0; UA.files = [null, null, null]; UA.docs = { cv: null, dip: null };
  const f = $('[data-ua-form]'); f.reset(); $$('.shot', f).forEach(s => { s.classList.remove('has'); $('.shot-img', s).style.backgroundImage = '' });
  { const cardKind = p.kind === 'card', im = $('[data-ua-img]'), mn = $('[data-ua-mini]'); im.hidden = cardKind; mn.hidden = !cardKind; if (cardKind) mn.innerHTML = ejPhotoCard(p, true); else im.src = p.thumb || p.img }
  posInit(); posPreset(p); $('[data-ua-memno]').hidden = true;
  { const R = uaRules(), fr = $('[data-ua-for]'); fr.hidden = R.gender === 'any'; fr.textContent = R.gender === 'f' ? 'This job is for women' : R.gender === 'm' ? 'This job is for men' : '';
    $$('[data-ua-doc]', f).forEach(d => { const k = d.dataset.uaDoc; d.classList.remove('has'); $('[data-ua-req]', d).textContent = R[k] ? ' *' : ' (optional)'; $('[data-ua-docname]', d).textContent = 'PDF, Word or a photo — up to 2 MB' }) }
  $('[data-ua-title]').textContent = p.title; $('[data-ua-left]').textContent = 'Urgent — ends in ' + leftTxt(p.expires - Date.now());
  $('[data-ua-done]').hidden = true; $('[data-ua-foot]').hidden = false; $('[data-ua-err]').textContent = p.kind === 'card' && UA_DONE.has(p, p.title) ? (UA_DUP[lang] || UA_DUP.en) : '';
  lastFocus = document.activeElement;
  const show = () => { const u = $('#ua'); u.classList.add('on'); u.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; $('.pane-l') && ($('.pane-l').style.viewTransitionName = 'none'); setChapter(0); afUrgent(); uaDraftLoad() };
  buzz(10); vt(show);
  setTimeout(() => { const i = $('[data-ua-form] [name="name"]'); i && i.focus() }, 350);
}
function closeApply() {
  const u = $('#ua'); if (!u.classList.contains('on')) return;
  const hide = () => { u.classList.remove('on'); u.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; $('.pane-l') && ($('.pane-l').style.viewTransitionName = '') };
  vt(hide);
  lastFocus && lastFocus.focus && lastFocus.focus();
}
function setChapter(n, back) {
  UA.ch = n; const f = $('[data-ua-form]');
  $$('.ua-ch', f).forEach(c => { const on = +c.dataset.ch === n; c.hidden = !on; c.classList.toggle('back', !!back) });
  $$('[data-ua-step]', f).forEach(li => { const k = +li.dataset.uaStep; li.toggleAttribute('aria-current', k === n); if (k === n) li.setAttribute('aria-current', 'step'); li.classList.toggle('done', k < n) });
  $('[data-ua-back]', f).hidden = n === 0; $('[data-ua-next]', f).hidden = n === 2; $('[data-ua-submit]', f).hidden = n !== 2;
  $('[data-ua-err]').textContent = ''; $('.ua-body', f).scrollTop = 0; if (UA.post) keepSoon('ua', uaDraft, 100);
}
function checkChapter(n) {
  const f = $('[data-ua-form]'), v = k => (f.elements[k].value || '').trim(), mark = k => { f.elements[k].setAttribute('aria-invalid', 'true'); f.elements[k].focus() };
  $$('[aria-invalid]', f).forEach(x => x.removeAttribute('aria-invalid'));
  if (n === 0) {
    if (v('name').length < 3) { mark('name'); return 'Please write your full name.' }
    if (!/^[+0-9 ()-]{9,16}$/.test(v('phone'))) { mark('phone'); return 'Check your phone number, for example 0788 123 456.' }
    if (v('lives').length < 2) { mark('lives'); return 'Please say where you live.' }
    { const g = (f.querySelector('[name="gender"]:checked') || {}).value, R = uaRules();
      if (!g) { f.querySelector('[name="gender"]').focus(); return 'Please choose your gender.' }
      if (R.gender !== 'any' && R.gender !== g) return `This job is for ${R.gender === 'f' ? 'women' : 'men'} only — that is the employer’s requirement. Look at the other jobs.` }
    if (v('email') && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v('email'))) { mark('email'); return 'Check your email address, or leave it empty.' }
    if (posValue().length < 2) { $('[data-ua-pos-q]').focus(); return 'Please choose the position you are applying for.' }
  }
  if (n === 1) {
    if (!v('experience')) { mark('experience'); return 'Choose how much experience you have.' }
    if (!v('start')) { mark('start'); return 'Choose when you can start.' }
  }
  if (n === 2) {
    const miss = UA.files.findIndex(x => !x); if (miss >= 0) { $(`[data-file="${miss}"]`, f).focus(); return 'Please add all 3 photos.' }
    const R = uaRules(); for (const [k, t] of [['cv', 'your CV'], ['dip', 'your diploma or certificate']]) if (R[k] && !UA.docs[k] && !(k === 'cv' && acHasCv())) { $(`[data-ua-docin="${k}"]`, f).focus(); return `This job needs ${t}. Add it, then send.` }
    if (!f.elements.consent.checked) return 'Please tick the box to agree, then send.';
  }
  return '';
}
// photos are made smaller on the phone before sending (faster on mobile data)
function shrink(file) {
  return new Promise(res => {
    if (!/^image\//.test(file.type)) return res(null);
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => res(b), 'image/jpeg', .82) };
    img.onerror = () => { URL.revokeObjectURL(url); res(/^image\/(jpeg|png|webp)$/.test(file.type) && file.size < 3e6 ? file : null) };
    img.src = url;
  });
}
document.addEventListener('change', e => {
  const d = e.target.closest && e.target.closest('[data-ua-docin]'); if (!d) return;
  const file = d.files[0], box = d.closest('[data-ua-doc]'), k = d.dataset.uaDocin, err = $('[data-ua-err]');
  if (!file) return;
  if (!/^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|image\/(jpeg|png|webp))$/.test(file.type)) { err.textContent = 'Send a PDF, a Word file or a photo.'; d.value = ''; return }
  if (file.size > 2e6) { err.textContent = 'That file is larger than 2 MB. Take a photo of it instead.'; d.value = ''; return }
  UA.docs[k] = file; box.classList.add('has'); $('[data-ua-docname]', box).textContent = file.name; err.textContent = ''; buzz(8);
  box.classList.remove('li-play'); void box.offsetWidth; box.classList.add('li-play'); setTimeout(() => buzz([6, 40, 10]), reduce ? 0 : 560); // the page writes itself, then the green tick
});
document.addEventListener('change', async e => {
  if (e.target.name === 'consent' && e.target.closest('[data-ua-form]')) $('[data-ua-err]').textContent = '';
  const inp = e.target.closest && e.target.closest('[data-file]'); if (!inp || !inp.files[0]) return;
  const n = +inp.dataset.file, blob = await shrink(inp.files[0]), slot = inp.closest('.shot');
  if (!blob) { $('[data-ua-err]').textContent = 'That file isn’t a photo we can use. Choose a JPG or PNG picture.'; return }
  UA.files[n] = blob; slot.classList.add('has'); $('.shot-img', slot).style.backgroundImage = `url(${URL.createObjectURL(blob)})`; buzz([8, 20, 8]); $('[data-ua-err]').textContent = '';
});
document.addEventListener('click', e => {
  if (e.target.closest('[data-ua-close]')) return closeApply();
  if (e.target.closest('[data-ua-next]')) { const err = checkChapter(UA.ch); if (err) { buzz([30, 40, 30]); $('[data-ua-err]').textContent = err; return } buzz(); setChapter(UA.ch + 1) }
  if (e.target.closest('[data-ua-back]')) { buzz(); setChapter(UA.ch - 1, true) }
});
document.addEventListener('submit', async e => {
  if (!e.target.matches('[data-ua-form]')) return; e.preventDefault();
  const f = e.target, err = checkChapter(2); if (err) { buzz([30, 40, 30]); { const sb = $('[data-ua-submit]', f); if (sb) { sb.classList.remove('shake'); void sb.offsetWidth; sb.classList.add('shake') } } $('[data-ua-err]').textContent = err; return }
  const btn = $('[data-ua-submit]', f); btn.disabled = true; btn.classList.add('busy'); $('.lq-t', btn).textContent = 'Sending…';
  const fd = new FormData();
  ['name', 'phone', 'whatsapp', 'email', 'idno', 'born', 'lives', 'experience', 'lastJob', 'education', 'start', 'about', 'website'].forEach(k => fd.append(k, (f.elements[k].value || '').trim()));
  fd.append('gender', (f.querySelector('[name="gender"]:checked') || {}).value || '');
  Object.entries(UA.docs).forEach(([k, file]) => { if (file) fd.append(k, file, file.name) });
  fd.append('position', posValue()); fd.append('member', f.elements.member.checked ? 'yes' : ''); fd.append('memberNo', f.elements.member.checked ? (f.elements.memberNo.value || '').trim() : '');
  fd.append('languages', $$('[data-langs] input:checked', f).map(i => i.value).join(', '));
  fd.append('consent', f.elements.consent.checked ? 'yes' : ''); fd.append('post', UA.post.id);
  UA.files.forEach((b, n) => fd.append('p' + n, b, `photo${n + 1}.jpg`));
  try {
    if (UA_DONE.has(UA.post, posValue())) throw new Error(UA_DUP[lang] || UA_DUP.en);
    const r = await fetch('/api/urgent/apply', { method: 'POST', body: fd }), j = await r.json().catch(() => ({}));
    if (j.needAccount) return needSignIn({ t: 'urgent', id: UA.post.id });
    if (j.limit) throw new Error(EJ_LIMIT[lang] || j.error);
    if (j.dup) { UA_DONE.add(UA.post, posValue()); throw new Error(lang === 'en' ? j.error : (UA_DUP[lang] || j.error)) }
    if (!r.ok) throw new Error(j.error || 'The application didn’t go through. Check your connection and try again.');
    UA_DONE.add(UA.post, posValue()); KEEP.del(uaKey());
    setTimeout(() => buzz([12, 40, 12, 40, 36]), reduce ? 0 : 960); $('[data-ua-err]').textContent = ''; // the success buzz lands with the 'sent' bubble
    $$('.ua-ch', f).forEach(c => c.hidden = true); $('[data-ua-foot]').hidden = true; $('[data-ua-done]').hidden = false;
    $$('[data-ua-step]', f).forEach(li => { li.classList.add('done'); li.removeAttribute('aria-current') });
    $('[data-ua-ref]').textContent = `Your reference: ${j.ref}`;
  } catch (x) { buzz([30, 40, 30]); btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake'); $('[data-ua-err]').textContent = x.message === 'Failed to fetch' ? 'You seem to be offline. Connect and press Submit again; your answers are still here.' : x.message }
  finally { btn.disabled = false; btn.classList.remove('busy'); $('.lq-t', btn).textContent = lang === 'en' ? 'Submit' : t('u.submit') }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeApply() });


// ---------- careers explorer + guides ----------
function initCareers(root) {
  const q = $('[data-cx-q]', root), out = $('[data-cx-results]', root);
  if (q && out) {
    const C = window.CAREERS || [], all = [];
    q.addEventListener('input', () => {
      if (!all.length) Object.entries(EJ_POS).forEach(([field, list]) => { const c = C.find(x => x.n === field); list.split('|').forEach(p => all.push({ p, field, u: c ? c.u : 'other' })) });
      const v = ejNorm(q.value); if (v.length < 2) { out.hidden = true; out.innerHTML = ''; return }
      const hit = all.filter(x => ejNorm(x.p).includes(v)).sort((a, b) => ejNorm(a.p).indexOf(v) - ejNorm(b.p).indexOf(v)).slice(0, 24);
      out.hidden = false;
      out.innerHTML = hit.length ? hit.map((x, i) => `<a class="cx-r" style="animation-delay:${i * 18}ms" href="/jobs/field/${x.u}/">${esc(x.p)} <small>${esc(x.field)}</small></a>`).join('')
        : `<p class="muted">Nothing called “${esc(q.value)}” yet. <button class="btn btn-p btn-s" type="button" data-inq="${esc(q.value)}" data-inq-kind="position" data-direct>Message us</button></p>`;
    });
  }
  const f = $('[data-cf-q]', root);
  if (f) f.addEventListener('input', () => {
    const v = f.value.trim().toLowerCase(); let any = false;
    $$('[data-cf-g]', root).forEach(g => { let n = 0; $$('[data-cf-p]', g).forEach(b => { const ok = !v || b.dataset.cfP.includes(v); b.hidden = !ok; n += ok }); g.hidden = !n; any = any || n > 0 });
    const none = $('[data-cf-none]', root); if (none) none.hidden = any;
  });
  // guide: reading progress + the section you're in
  const bar = $('[data-gp-progress]', root);
  if (bar) {
    const secs = $$('[data-gp-sec]', root), links = $$('[data-gp-link]', root);
    const on = () => {
      const body = $('.gp-body', root); if (!body || !body.isConnected) return removeEventListener('scroll', on);
      const r = body.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .4 - r.top) / r.height));
      bar.style.width = (p * 100).toFixed(1) + '%';
      let cur = secs[0]; secs.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .35) cur = s });
      links.forEach(a => a.classList.toggle('on', cur && a.dataset.gpLink === cur.id));
    };
    addEventListener('scroll', on, { passive: true }); on();
  }
}

// ---------- scroll scenes (Apple-style): progress 0→1 of each pinned section drives what happens inside ----------
let scenes = [], sceneRaf = 0;
function sceneTick() {
  sceneRaf = 0; const vh = innerHeight;
  for (const sc of scenes) {
    if (!sc.el.isConnected) continue;
    const r = sc.el.getBoundingClientRect(), span = Math.max(1, r.height - vh), p = Math.min(1, Math.max(0, -r.top / span));
    sc.el.style.setProperty('--p', p.toFixed(4));
    if (sc.track) { sc.track.style.transform = `translate3d(${(-p * sc.dx).toFixed(1)}px,0,0)`; if (sc.bar) sc.bar.style.transform = `scaleX(${p.toFixed(3)})` }
  }
  // stacking cards: a card shrinks and dims as the next one slides over it
  $$('[data-stack] .sk-card').forEach((c, i, all) => {
    // arrival: 0 when the card enters at the bottom of the screen, 1 when it reaches its resting place — its photos fly in and land
    const r = c.getBoundingClientRect(), rest = parseFloat(getComputedStyle(c).top) || 0, k = Math.min(1, Math.max(0, (innerHeight - r.top) / Math.max(1, innerHeight - rest)));
    const e = 1 - Math.pow(1 - Math.min(1, k / .9), 3);
    c.style.setProperty('--e', e.toFixed(3));
    const nx = all[i + 1]; if (!nx) return;
    const a = c.getBoundingClientRect(), b = nx.getBoundingClientRect(), cover = Math.min(1, Math.max(0, (a.bottom - b.top) / a.height));
    c.style.setProperty('--cover', cover.toFixed(3));
  });
}
function sceneOnScroll() { if (!sceneRaf) sceneRaf = requestAnimationFrame(sceneTick) }
function sceneMeasure() { scenes.forEach(sc => { if (sc.track) { sc.dx = Math.max(0, sc.track.scrollWidth - sc.track.parentElement.clientWidth + 24); sc.el.style.height = (innerHeight + sc.dx * 1.1) + 'px' } }); sceneTick() }
function initScenes(root) {
  if (reduce) return;
  scenes = $$('[data-scene]', root).map(el => ({ el, track: el.hasAttribute('data-hscroll') ? $('[data-track]', el) : null, bar: $('[data-gx-bar]', el), dx: 0 }));
  if (!initScenes.on) { initScenes.on = 1; addEventListener('scroll', sceneOnScroll, { passive: true }); addEventListener('resize', () => requestAnimationFrame(sceneMeasure)) }
  document.documentElement.classList.toggle('scenes-on', scenes.length > 0 || !!$('[data-stack]', root));
  requestAnimationFrame(sceneMeasure);
  // numbers roll up when they come into view
  const nums = $$('[data-count]', root).filter(el => !el.closest('[data-builder]') && !isNaN(+el.dataset.count));
  if (nums.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const el = e.target, to = +el.dataset.count, t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / 1400), v = Math.round(to * (1 - Math.pow(1 - k, 4))); el.textContent = v; if (k < 1) requestAnimationFrame(step); else buzz(4) }; el.textContent = '0'; requestAnimationFrame(step) }), { threshold: .6 });
    afterIntro(() => nums.forEach(n => io.observe(n)));
  }
}

// ---------------- Contact: a page that reacts ----------------
// words arrive one by one; light follows the pointer; the doors tilt like glass; beliefs take the stage one at a time;
// the closing question lights up word by word as you scroll. Everything is still and fully readable with reduced motion.
function cnSplit(el) {
  if (!el || el.querySelector('.cn-w')) return;
  const words = el.textContent.trim().split(/\s+/);
  const full = el.textContent.trim();
  if (el.dataset.i18n && el.dataset.en == null) el.dataset.en = full; // the language switch keeps the plain sentence, not the split one
  el.innerHTML = `<span class="sr">${esc(full)}</span>` + words.map((w, i) => `<span class="cn-w" aria-hidden="true" style="--i:${i}">${esc(w)}</span>`).join(' ');
  el.style.setProperty('--n', words.length);
}
function initContact(root) {
  const hero = $('[data-cn-hero]', root); if (!hero) return;
  $$('[data-cn-words]', root).forEach(el => {
    cnSplit(el);
    new MutationObserver(() => { if (!el.querySelector('.cn-w')) cnSplit(el) }).observe(el, { childList: true });   // after a language switch
  });
  requestAnimationFrame(() => hero.classList.add('in'));
  if (reduce) return;
  const fine = matchMedia('(pointer:fine)').matches;
  if (fine) {
    let raf = 0, mx = 0, my = 0;
    hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; if (!raf) raf = requestAnimationFrame(() => { raf = 0; hero.style.setProperty('--mx', mx + 'px'); hero.style.setProperty('--my', my + 'px') }) });
    $$('[data-cn-tilt]', root).forEach(c => {
      let r2 = 0;
      c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (r2) return; r2 = requestAnimationFrame(() => { r2 = 0; c.style.setProperty('--x', (x * 100).toFixed(1) + '%'); c.style.setProperty('--y', (y * 100).toFixed(1) + '%'); c.style.setProperty('--rx', ((0.5 - y) * 5).toFixed(2) + 'deg'); c.style.setProperty('--ry', ((x - 0.5) * 6).toFixed(2) + 'deg'); c.classList.add('lit') }) });
      c.addEventListener('pointerleave', () => { c.classList.remove('lit'); c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg') });
    });
  } else $$('[data-cn-tilt]', root).forEach(c => c.addEventListener('pointerdown', () => buzz(4), { passive: true }));
  // beliefs: the scene's progress picks which belief is on stage
  const bel = $('[data-cn-bel]', root);
  if (bel) {
    let cur = -1;
    const tick = () => { if (!bel.isConnected) return; const p = parseFloat(getComputedStyle(bel).getPropertyValue('--p')) || 0, n = Math.min(2, Math.floor(p * 3.2)); if (n !== cur) { cur = n; bel.dataset.on = n; if (p > 0 && p < 1) buzz(3) } };
    bel.dataset.on = 0; addEventListener('scroll', () => requestAnimationFrame(tick), { passive: true });
  }
}
// ---- the film on Home: plays once when it comes into view, then the last scene is a real search ----
function initFilm(root) {
  const f = $('[data-ejf]', root); if (!f || f.classList.contains('ejf-rec')) return;
  if (reduce) { f.classList.add('play', 'done'); return }
  let timer = null, left = 8500, started = 0;
  const finish = () => { f.classList.add('done'); timer = null };
  const run = () => { started = Date.now(); clearTimeout(timer); timer = setTimeout(finish, left) };
  const play = () => { f.classList.remove('done', 'paused'); f.classList.remove('play'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('play'))); left = 8500; run() };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!f.isConnected) { io.disconnect(); return }
    if (e.isIntersecting) { if (!f.classList.contains('play') || (f.classList.contains('done') && !f.contains(document.activeElement))) play(); else if (f.classList.contains('paused')) { f.classList.remove('paused'); run() } }
    else if (f.classList.contains('play') && !f.classList.contains('done')) { f.classList.add('paused'); clearTimeout(timer); left = Math.max(0, left - (Date.now() - started)) }
  }), { threshold: .45 });
  io.observe(f);
}
// ---- open jobs: living field cards (bento of example jobs, then the field name) ----
function initFields(root) {
  ejFpFill(root);
  const cards = $$('.kc[data-kc]', root), rows = $$('[data-fx-q]', root);
  const find = $('[data-kc-find]', root);
  if (find) { const none = $('[data-kc-none]', root); setTimeout(() => { const q0 = new URLSearchParams(location.search).get('q'); if (q0 && find.isConnected) { find.value = q0.slice(0, 60); find.dispatchEvent(new Event('input')) } }); find.addEventListener('input', () => { const q = find.value.trim().toLowerCase(); let n = 0; cards.forEach(c => { const ok = !q || c.dataset.kcQ.includes(q); c.hidden = !ok; if (ok) n++ }); rows.forEach(r => { const ok = !q || r.dataset.fxQ.includes(q); r.parentNode.hidden = !ok; if (ok) n++ }); if (none) none.hidden = n > 0 }) }
  const kf = $('[data-kf-q]', root);
  if (kf) { const none = $('[data-kf-none]', root); kf.addEventListener('input', () => { const q = kf.value.trim().toLowerCase(); let n = 0; $$('.kf-pos', root).forEach(b => { const ok = !q || b.dataset.kfP.includes(q); b.parentNode.hidden = !ok; if (ok) n++ }); if (none) none.hidden = n > 0 }) }
  if (kf) { const role = new URLSearchParams(location.search).get("role"); if (role) { kf.value = role; kf.dispatchEvent(new Event("input")); } }
  // photos further down wait until the person scrolls near them, so the first ones arrive first on a slow connection
  const later = $$('img[data-src]', root), wake = im => { im.src = im.dataset.src; im.removeAttribute('data-src') };
  if (later.length) { if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); wake(e.target) } }), { rootMargin: '300px 0px' }); later.forEach(im => io.observe(im)) } else later.forEach(wake) }
  $$('.kc-ph img, .kc-ph2 img, .kf-photos img, .uj-pic img, .sk-ph img, .fx-th img', root).forEach(im => { const gone = () => (im.closest('.uj-pic, .sk-ph span') || im).remove(); if (im.getAttribute('src') && im.complete && !im.naturalWidth) gone(); else im.addEventListener('error', gone) });
  if (!cards.length) return;
  cards.forEach(c => c.addEventListener('click', () => buzz(6)));
  if (reduce) { cards.forEach(c => c.classList.add('is-still')); return }
  const sz = '';
  const live = cards.map((c, i) => {
    let d; try { d = JSON.parse(c.dataset.kc) } catch (e) { d = { ex: [], ph: [] } }
    const a = $('[data-kc-a]', c), b = $('[data-kc-b]', c), img = $('.kc-ph img', c), img2 = $('.kc-ph2 img', c);
    const st = { c, k: 0, t: null, vis: false, hold: false, phase: 'bento' };
    const fill = () => {
      const n = d.ex.length; if (n > 1) { const first = d.ex[(st.k * 4) % n]; a.textContent = first; const rest = []; for (let o = 1; o < n && rest.length < 3; o++) { const x = d.ex[(st.k * 4 + o) % n]; if (x !== first && !rest.includes(x)) rest.push(x) } b.textContent = rest.join('\n') }
      const swap = (el, u) => { if (!el) return; const pre = new Image(); pre.onload = () => { if (c.isConnected && el.isConnected) el.src = u }; pre.src = u };
      if (d.ph.length > 1 && !slowNet() && ejLooked && img && !img.dataset.src && !img.dataset.fp) { const u1 = ejFp(d.ph[st.k % d.ph.length]), u2 = ejFp(d.ph[(st.k + 1) % d.ph.length]); if (u1) swap(img, u1); if (u2) swap(img2, u2) }
    };
    st.step = () => {
      st.t = null; if (!c.isConnected || !st.vis || st.hold) return;
      if (st.phase === 'bento') { c.classList.add('is-name'); st.phase = 'name'; st.t = setTimeout(st.step, 1900) }
      else { st.k++; fill(); c.classList.remove('is-name', 'is-in'); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('is-in'))); st.phase = 'bento'; st.t = setTimeout(st.step, 2200) }
    };
    st.go = (wait) => { if (!st.t) st.t = setTimeout(st.step, wait) };
    st.stop = () => { clearTimeout(st.t); st.t = null };
    const holdOn = () => { st.hold = true; st.stop(); if (st.phase === 'name') { c.classList.remove('is-name'); st.phase = 'bento' } };
    const holdOff = () => { st.hold = false; if (st.vis) st.go(1400) };
    c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') holdOn() }); c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') holdOff() });
    c.addEventListener('focus', holdOn); c.addEventListener('blur', holdOff);
    c.classList.add('is-in'); st.delay = 2000 + (i % 6) * 350;
    return st;
  });
  if (!('IntersectionObserver' in window)) { live.forEach(s => { s.vis = true; s.go(s.delay) }); return }
  const io = new IntersectionObserver(es => es.forEach(e => { const s = live.find(x => x.c === e.target); if (!s) return; s.vis = e.isIntersecting; if (s.vis) s.go(s.delay); else s.stop() }), { threshold: .25 });
  live.forEach(s => io.observe(s.c));
}
// ---------------- the opening (Home, once per visit) ----------------
(function intro() {
  const html = document.documentElement, box = document.querySelector('.in-box');
  if (!html.classList.contains('intro') || !box) { if (box) box.remove(); html.classList.remove('intro'); return }
  try { sessionStorage.setItem('ej-intro', '1') } catch (e) {}
  const coin = box.querySelector('.in-coin'), timers = [];
  let landed = false, ended = false;
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  const land = fast => {
    if (landed) return; landed = true;
    const hub = document.querySelector('.nav .brand-mark'), c = coin.getBoundingClientRect();
    const h = hub && hub.getBoundingClientRect(), seen = h && h.width && h.bottom > 0 && h.top < innerHeight;
    if (seen) {   // fly to the exact place and size of the logo in the hero
      const s = h.width / c.width, dx = h.left + h.width / 2 - (c.left + c.width / 2), dy = h.top + h.height / 2 - (c.top + c.height / 2);
      coin.style.setProperty('--lx', dx + 'px'); coin.style.setProperty('--ly', dy + 'px'); coin.style.setProperty('--ls', s.toFixed(4));
    } else coin.classList.add('away');   // on small screens the circle is further down: the coin settles and fades
    if (fast) box.classList.add('fast');
    box.classList.add('land'); html.classList.add('intro-land');
  };
  const end = () => {
    if (ended) return; ended = true; timers.forEach(clearTimeout);
    html.classList.add('intro-done'); box.classList.add('gone');
    setTimeout(() => { box.remove(); html.classList.remove('intro', 'intro-land', 'intro-done') }, 420);
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => removeEventListener(e, skip, true));
  };
  const skip = () => { if (ended) return; timers.forEach(clearTimeout); land(true); setTimeout(end, 380) };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, skip, { capture: true, passive: true }));
  requestAnimationFrame(() => box.classList.add('go'));
  at(2150, () => land(false));
  at(3000, end);
})();

// ---------------- loading, the calm way ----------------
// an activity indicator like the system one (8 spokes fading in turn)
const SPIN = '<span class="spin" aria-hidden="true">' + '<i></i>'.repeat(8) + '</span>';
// photos: a soft light sweeps over the space until the picture arrives
function initShimmer(root) {
  $$('.kc-ph img, .kc-ph2 img, .job .ph img, .kf-photos img, .uj-pic img, .sk-ph img', root).forEach(im => {
    if (im.complete && im.naturalWidth) return;
    const box = im.closest('.kc-ph, .kc-ph2, .ph, .uj-pic, .sk-ph span') || im; const tgt = box === im ? im : box;
    tgt.classList.add('is-ld'); const done = () => tgt.classList.remove('is-ld');
    im.addEventListener('load', done, { once: true }); im.addEventListener('error', done, { once: true });
  });
}
// page changes: a thin bar at the top, only when the next page takes a moment
const NAVBAR = (() => { let el = null, t = null; return {
  start() { clearTimeout(t); t = setTimeout(() => { if (!el) { el = document.createElement('div'); el.className = 'navbar-ld'; el.setAttribute('aria-hidden', 'true'); document.body.append(el) } el.className = 'navbar-ld'; void el.offsetWidth; el.classList.add('go') }, 120) },
  done() { clearTimeout(t); if (el && el.classList.contains('go')) { el.classList.add('end'); setTimeout(() => el && (el.className = 'navbar-ld'), 420) } }
} })();
// the one-sentence statement under the film lights up word by word in about 1.5 s when it comes into view
function initStatement(root) {
  const el = $('[data-st]', root); if (!el) return;
  if (reduce || !('IntersectionObserver' in window)) { el.classList.add('in'); return }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect() } }), { threshold: .4 });
  io.observe(el);
}
// "Open now" — from our real hours (Mon–Sat 9:00–17:00, Kigali time), never a guess
const OPEN_MSG = { en: ['Open now · until 17:00', 'Closed now · we open Monday–Saturday at 9:00'], rw: ['Turi ku kazi ubu · kugeza 17:00', 'Twafunze · dufungura ku wa Mbere–Gatandatu saa 9:00'], fr: ['Ouvert · jusqu’à 17:00', 'Fermé · ouvert du lundi au samedi dès 9:00'] };
function initOpenNow(root) {
  const el = $('[data-open-now]', root); if (!el) return;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Kigali', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const open = p.weekday !== 'Sun' && +p.hour >= 9 && +p.hour < 17, m = OPEN_MSG[lang] || OPEN_MSG.en;
  el.textContent = open ? m[0] : m[1]; el.classList.toggle('on', open); el.hidden = false;
}
// Employers: the job photos rearrange themselves — the next one glides into the big place (magic move)
function initEms(root) {
  const box = $('[data-ems]', root); if (!box || box.__on) return; box.__on = 1;
  $$('img', box).forEach(im => { const gone = () => im.closest('.ems-t').remove(); if (im.complete && !im.naturalWidth) gone(); else im.addEventListener('error', gone) });
  if (reduce) return;
  let vis = false, hold = false, t = null;
  const step = () => {
    const tiles = $$('.ems-t', box); if (tiles.length < 7) return;
    const shown = tiles.slice(0, 7), before = new Map(shown.map(el => [el, el.getBoundingClientRect()]));
    box.append(tiles[0]);                       // the big photo goes to the back of the queue; every other photo moves up one place
    $$('.ems-t', box).slice(0, 6).forEach(el => {
      const a = before.get(el), b = el.getBoundingClientRect();
      if (!a) { el.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' }); return }
      el.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 850, easing: 'cubic-bezier(.65,0,.15,1)' });
      const im = el.querySelector('img');     // the photo counter-scales so it never looks stretched while its frame changes size
      im.animate([{ transform: `scale(${b.width / a.width},${b.height / a.height})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 850, easing: 'cubic-bezier(.65,0,.15,1)' });
    });
  };
  const loop = () => { clearTimeout(t); if (vis && !hold && !document.hidden) t = setTimeout(() => { step(); loop() }, 2600) };
  new IntersectionObserver(es => { vis = es[0].isIntersecting; loop() }, { threshold: .3 }).observe(box);
  box.addEventListener('pointerenter', () => { hold = true; clearTimeout(t) }); box.addEventListener('pointerleave', () => { hold = false; loop() });
  document.addEventListener('visibilitychange', loop);
}

// ---------- "Where is my application?" ----------
const ST_T = {
  en: { steps: ['Received', 'Call', 'Interview', 'Result', 'Placed'], received: 'Received. Our team will call you — keep your phone on.', noanswer: 'We called but couldn’t reach you. Keep your phone on; we’ll try again.', invited: 'You were invited to come on site. Come at the time we gave you on the call.', closed: 'Closed after our call. Look at the other open jobs — you can apply again.', sms: 'We replied by SMS. Check your messages.', interview: 'Your interview is going on.', interviewed: 'Interviewed. The result comes soon.', qualified: 'Qualified! We’ll call you to meet the employer.', notselected: 'Not selected this time. Keep applying — your details stay with us.', meet: 'Invited to meet the employer. Come early and bring your documents.', placed: 'Placed — congratulations!', notplaced: 'Not placed this time. We keep your details for the next job.', none: 'No application found for this phone number and code. Check both, or apply now.', applied: 'Applied', updated: 'Updated', apply: 'See open jobs' },
  fr: { steps: ['Reçue', 'Appel', 'Entretien', 'Résultat', 'Placé'], received: 'Reçue. Notre équipe va vous appeler — gardez votre téléphone allumé.', noanswer: 'Nous avons appelé sans vous joindre. Gardez votre téléphone allumé ; nous rappellerons.', invited: 'Vous êtes invité à venir sur place, à l’heure donnée au téléphone.', closed: 'Clôturée après notre appel. Regardez les autres offres — vous pouvez postuler à nouveau.', sms: 'Nous avons répondu par SMS. Regardez vos messages.', interview: 'Votre entretien est en cours.', interviewed: 'Entretien passé. Le résultat arrive bientôt.', qualified: 'Retenu ! Nous vous appellerons pour rencontrer l’employeur.', notselected: 'Non retenu cette fois. Continuez à postuler — nous gardons votre dossier.', meet: 'Invité à rencontrer l’employeur. Venez tôt avec vos documents.', placed: 'Placé — félicitations !', notplaced: 'Pas placé cette fois. Nous gardons votre dossier pour la prochaine offre.', none: 'Aucune candidature trouvée pour ce numéro et ce code. Vérifiez les deux, ou postulez maintenant.', applied: 'Envoyée le', updated: 'Mis à jour', apply: 'Voir les offres' },
  rw: { steps: ['Yakiriwe', 'Guhamagarwa', 'Ikiganiro', 'Igisubizo', 'Wabonye akazi'], received: 'Ubusabe bwakiriwe. Itsinda ryacu rizaguhamagara — gumana telefoni ifunguye.', noanswer: 'Twaraguhamagaye ntitwakubona. Gumana telefoni ifunguye; tuzongera.', invited: 'Watumiwe kuza aho dukorera, ku isaha twakubwiye kuri telefoni.', closed: 'Byarangiye nyuma yo kuguhamagara. Reba akandi kazi — ushobora kongera gusaba.', sms: 'Twagusubije kuri SMS. Reba ubutumwa bwawe.', interview: 'Ikiganiro cyawe kirakomeje.', interviewed: 'Wakoze ikiganiro. Igisubizo kiraza vuba.', qualified: 'Watsinze! Tuzaguhamagara uhure n’umukoresha.', notselected: 'Ntiwatoranyijwe iki gihe. Komeza usabe — amakuru yawe turayabika.', meet: 'Watumiwe guhura n’umukoresha. Ngwino kare uzane impapuro zawe.', placed: 'Wabonye akazi — turagushimiye!', notplaced: 'Ntiwabonye uyu mwanya. Tubika amakuru yawe ku kazi gakurikira.', none: 'Nta busabe bubonetse kuri iyi nimero n’iyi kode. Bigenzure, cyangwa usabe ubu.', applied: 'Byoherejwe', updated: 'Byavuguruwe', apply: 'Reba akazi gafunguye' } };
Object.assign(T.rw, { 'jr.h': 'Kuva ku busabe kugeza ku kazi', 'jr.p': 'Ibikurikira nyuma yo gusaba, intambwe ku yindi. Ushobora gukurikirana buri ntambwe ubwawe.', 'jr.s1': 'Saba', 'jr.s1p': 'Kuri interineti mu ntambwe enye ngufi, cyangwa kuri WhatsApp. Bifata iminota mike.', 'jr.s2': 'Turaguhamagara', 'jr.s2p': 'Umuntu nyawe wo mu ikipe yacu araguhamagara muganire ku kazi. Si imashini.', 'jr.s3': 'Ikiganiro cy’akazi', 'jr.s3p': 'Uhura n’ikipe yacu y’ibiganiro ku biro byacu, BK Arena i Kigali.', 'jr.s4': 'Igisubizo', 'jr.s4p': 'Tukubwira igisubizo, cyaba yego cyangwa oya kuri iyi nshuro.', 'jr.s5': 'Ushyirwa mu kazi', 'jr.s5p': 'Niba ubikwiye, tukakumenyekanisha ku mukoresha ugatangira.', 'jr.st': 'Ubusabe bwanjye bugeze he?', 'jr.ac': 'Fungura konti yanjye' });
Object.assign(T.fr, { 'jr.h': 'De la candidature à l’embauche', 'jr.p': 'Ce qui se passe après votre candidature, étape par étape. Vous pouvez suivre chaque étape vous-même.', 'jr.s1': 'Postulez', 'jr.s1p': 'En ligne en quatre courtes étapes, ou sur WhatsApp. Quelques minutes suffisent.', 'jr.s2': 'Nous vous appelons', 'jr.s2p': 'Une vraie personne de notre équipe vous appelle pour parler du poste. Pas un robot.', 'jr.s3': 'Entretien', 'jr.s3p': 'Vous rencontrez notre équipe d’entretien à notre bureau, BK Arena à Kigali.', 'jr.s4': 'Résultat', 'jr.s4p': 'Nous vous donnons le résultat, que ce soit oui ou pas cette fois.', 'jr.s5': 'Embauché', 'jr.s5p': 'Si cela correspond, nous vous présentons à l’employeur et vous commencez.', 'jr.st': 'Où en est ma candidature ?', 'jr.ac': 'Ouvrir mon compte' });
Object.assign(T.rw, { 'fx.open': 'irafunguye', 'fx.now': 'irafunguye ubu', 'fx.p': 'Imirimo y’ingeri zitandukanye i Kigali no mu Rwanda hose. Hitamo uwawe urebe imyanya yose n’abatanga akazi ubu.', 'nav.acct': 'Konti yanjye', 'nav.status': 'Ubusabe bwanjye', 'st.h': 'Ubusabe bwanjye bugeze he?', 'st.p': 'Andika nimero ya telefoni wasabishije. Kugira ngo ubusabe bwawe bukomeze kuba ibanga, ongeraho imibare 4 ya nyuma y’indangamuntu yawe — cyangwa umwaka wavutsemo niba utaratanze indangamuntu.', 'st.phone': 'Nimero ya telefoni', 'st.code': 'Imibare 4 ya nyuma y’indangamuntu cyangwa umwaka wavutsemo', 'st.go': 'Reba', 'st.note': 'Intambwe zivugururwa n’itsinda ryacu i Kigali, akenshi mu minota mike. Ubusabe bw’amezi 5 ashize ni bwo bugaragara.' });
Object.assign(T.fr, { 'fx.open': 'ouvert', 'fx.now': 'ouverts', 'fx.p': 'Des domaines de travail à Kigali et partout au Rwanda. Choisissez le vôtre pour voir chaque poste et qui recrute maintenant.', 'nav.acct': 'Mon compte', 'nav.status': 'Ma candidature', 'st.h': 'Où en est ma candidature ?', 'st.p': 'Tapez le numéro avec lequel vous avez postulé. Pour garder vos candidatures privées, ajoutez les 4 derniers chiffres de votre carte d’identité — ou votre année de naissance si vous n’avez pas donné de numéro d’identité.', 'st.phone': 'Numéro de téléphone', 'st.code': '4 derniers chiffres de l’ID ou année de naissance', 'st.go': 'Vérifier', 'st.note': 'Les étapes sont mises à jour par notre équipe à Kigali, en général en quelques minutes. Les candidatures des 5 derniers mois sont affichées.' });
let ST_LAST = null;
function stPaint() {
  const box = $('[data-st-res]'); if (!box || !ST_LAST) return; const L = ST_T[lang] || ST_T.en, d = t => new Date(t).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  if (!ST_LAST.list.length) { box.innerHTML = `<div class="st-none"><p>${L.none}</p><a class="btn btn-p" href="/jobs/">${L.apply}</a></div>`; return }
  box.innerHTML = ST_LAST.list.map(x => `<article class="st-card ${x.end ? 'is-end' : ''} ${x.c === 'placed' ? 'is-win' : ''}"><header><h2>${esc(x.p)}</h2><small>${L.applied} ${d(x.t)}</small></header>
    <ol class="st-track" aria-label="${L.steps.join(', ')}">${L.steps.map((s, i) => `<li class="${i < x.s ? 'done' : i === x.s ? 'now' : ''}" ${i === x.s ? 'aria-current="step"' : ''}><i></i><span>${s}</span></li>`).join('')}</ol>
    <p class="st-say">${L[x.c] || ''}</p></article>`).join('') + (ST_LAST.updated ? `<p class="muted st-up">${L.updated} ${new Date(ST_LAST.updated).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>` : '');
}
function initStatus(root = document) {
  const f = $('[data-st-form]', root); if (!f || f.dataset.on) return; f.dataset.on = 1;
  f.addEventListener('submit', async e => {
    e.preventDefault(); const err = $('[data-st-err]', f), b = $('button', f), v = Object.fromEntries(new FormData(f)); err.textContent = '';
    if (String(v.phone).replace(/\D/g, '').length < 9) { err.textContent = lang === 'rw' ? 'Andika nimero ya telefoni yuzuye.' : lang === 'fr' ? 'Écrivez un numéro de téléphone complet.' : 'Write your full phone number.'; return }
    if (!/^\d{4}$/.test(String(v.code).trim())) { err.textContent = lang === 'rw' ? 'Andika imibare 4.' : lang === 'fr' ? 'Écrivez 4 chiffres.' : 'Write 4 digits.'; return }
    b.disabled = true;
    try { const r = await fetch('/api/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: v.phone, code: String(v.code).trim() }) }), j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Try again in a minute.'); ST_LAST = j; stPaint(); buzz && buzz(8) }
    catch (x) { err.textContent = x.message === 'Failed to fetch' ? 'You seem to be offline.' : x.message } finally { b.disabled = false }
  });
}

// ---------- My account (job seekers): sign in with phone + password, SMS code from our office, one page with everything ----------
const AC_T = {
  en: { email_r: 'Email', email_rh: 'We send your 6-digit code here.', p_mail: 'We sent a 6-digit code to {to}. Check your inbox, and the Spam folder if it isn’t there.', h_mail: 'Check your email', email_o: 'Email (optional)', email_h: 'Only used to send you a code if you forget your password.', p_off: 'Call +250 782 091 442 or visit our office at BK Arena. Our team checks it is you and gives you a 6-digit code. Type it here with your new password.', p_offm: 'If your account has an email address, we sent a 6-digit code to it. No email? Call +250 782 091 442 or visit our office at BK Arena: our team checks it is you and gives you the code.', call: 'Call our office', lockH: 'See your applications', lockP: 'To keep them private, confirm it is you: the last 4 digits of your ID number, or your year of birth, as written when you applied.', lockL: 'Last 4 ID digits or year of birth', lockGo: 'Show my applications', lockNone: 'No applications found with these details. Check the 4 digits, or try your year of birth.', again: 'Send a new code in {s}s', pw_s: 'Choose a password', pw_h: '6 characters or more', show: 'Show password', hide: 'Hide password', caps: 'Caps Lock is on', weak: 'Too short', ok6: 'Good', strong: 'Strong', busy_in: 'Signing in…', busy_up: 'Creating your account…', busy_code: 'Checking…', busy_fg: 'Sending…', otp: 'Enter the 6-digit code', k1: 'Follow every application, step by step', k2: 'Keep your CV ready for every job', k3: 'Apply faster: your details fill in for you', in: 'Sign in', up: 'Create account', h_in: 'Welcome back', p_in: 'Sign in to see your applications, your plan and your profile.', h_up: 'Create your account', p_up: 'One account for everything: follow every application, keep your CV ready and apply faster.', name: 'First and last name', phone: 'Phone number', pass: 'Password', pass_new: 'Choose a password (6 characters or more)', go_in: 'Sign in', go_up: 'Create account', forgot: 'Forgot password?', h_code: 'Check your SMS', p_code: 'We sent a 6-digit code to {p}. It can take a minute to arrive.', code: '6-digit code', go_code: 'Confirm', resend: 'Send a new code', resent: 'A new code is on its way.', h_fg: 'Set a new password', p_fg: 'We’ll send a code to your phone. Then choose a new password.', go_fg: 'Send the code', back: 'Back to sign in', hello: 'Hello, {n}', out: 'Sign out', apps: 'My applications', appsP: 'Every application sent with your phone number, and how far it has gone.', none: 'No applications yet.', find: 'Find a job', plan: 'My applications left', left: 'left', freeOf: 'of {n} free applications', until: 'until {d}', unl: 'Unlimited', planNone: 'Apply as often as you like.', getPlan: 'To apply more, get a plan at our office in Kigali or call +250 782 091 442.', prof: 'My profile', profP: 'Used to fill your applications for you.', email: 'Email', district: 'Where you live', want: 'The work you want', skills: 'Your skills', about: 'About you', save: 'Save', saved: 'Saved', cv: 'My CV', cvNone: 'No CV yet. Add it once, keep it ready.', cvUp: 'Upload a CV', cvSee: 'Open', cvNew: 'Replace', sv: 'Saved jobs', svN: '{n} saved on this phone', svSee: 'See saved', del: 'Delete my account', delP: 'Your account and CV are deleted from the website. Applications already sent stay with our team.', delGo: 'Delete for good', since: 'Member since {d}', upd: 'Updated {d}', sent: 'applications sent', hub: 'CV made at our office', hubP: 'Our team made this CV with you on {d}. Open it to download, change or use it.', hubUse: 'Open this CV', new: 'New to Elite Jobs?', have: 'Already have an account?', b_in: 'Welcome back.', b_inp: 'Your applications, your plan and your CV — exactly where you left them.', b_up: 'Start your next job.', b_upp: 'One account for every application, every step and your CV. Free to open.' },
  fr: { email_r: 'E-mail', email_rh: 'Nous envoyons votre code à 6 chiffres ici.', p_mail: 'Nous avons envoyé un code à 6 chiffres à {to}. Regardez votre boîte de réception, et les spams s’il n’y est pas.', h_mail: 'Regardez vos e-mails', email_o: 'E-mail (facultatif)', email_h: 'Sert seulement à vous envoyer un code si vous oubliez votre mot de passe.', p_off: 'Appelez le +250 782 091 442 ou passez à notre bureau à BK Arena. Notre équipe vérifie que c’est bien vous et vous donne un code à 6 chiffres. Entrez-le ici avec votre nouveau mot de passe.', p_offm: 'Si votre compte a une adresse e-mail, nous y avons envoyé un code à 6 chiffres. Pas d’e-mail ? Appelez le +250 782 091 442 ou passez à notre bureau à BK Arena : notre équipe vérifie que c’est vous et vous donne le code.', call: 'Appeler notre bureau', lockH: 'Voir vos candidatures', lockP: 'Pour les garder privées, confirmez que c’est vous : les 4 derniers chiffres de votre numéro d’identité, ou votre année de naissance, comme écrit lors de la candidature.', lockL: '4 derniers chiffres de l’ID ou année de naissance', lockGo: 'Voir mes candidatures', lockNone: 'Aucune candidature trouvée avec ces informations. Vérifiez les 4 chiffres, ou essayez votre année de naissance.', again: 'Nouveau code dans {s} s', pw_s: 'Choisissez un mot de passe', pw_h: '6 caractères ou plus', show: 'Afficher le mot de passe', hide: 'Masquer le mot de passe', caps: 'Verr. Maj est activé', weak: 'Trop court', ok6: 'Bien', strong: 'Solide', busy_in: 'Connexion…', busy_up: 'Création du compte…', busy_code: 'Vérification…', busy_fg: 'Envoi…', otp: 'Entrez le code à 6 chiffres', k1: 'Suivez chaque candidature, étape par étape', k2: 'Gardez votre CV prêt pour chaque offre', k3: 'Postulez plus vite : vos informations se remplissent seules', in: 'Connexion', up: 'Créer un compte', h_in: 'Bon retour', p_in: 'Connectez-vous pour voir vos candidatures, votre forfait et votre profil.', h_up: 'Créez votre compte', p_up: 'Un compte pour tout : suivez chaque candidature, gardez votre CV prêt et postulez plus vite.', name: 'Prénom et nom', phone: 'Numéro de téléphone', pass: 'Mot de passe', pass_new: 'Choisissez un mot de passe (6 caractères ou plus)', go_in: 'Se connecter', go_up: 'Créer le compte', forgot: 'Mot de passe oublié ?', h_code: 'Regardez vos SMS', p_code: 'Nous avons envoyé un code à 6 chiffres au {p}. Il peut mettre une minute à arriver.', code: 'Code à 6 chiffres', go_code: 'Confirmer', resend: 'Envoyer un nouveau code', resent: 'Un nouveau code arrive.', h_fg: 'Nouveau mot de passe', p_fg: 'Nous envoyons un code sur votre téléphone. Ensuite, choisissez un nouveau mot de passe.', go_fg: 'Envoyer le code', back: 'Retour à la connexion', hello: 'Bonjour, {n}', out: 'Se déconnecter', apps: 'Mes candidatures', appsP: 'Chaque candidature envoyée avec votre numéro, et où elle en est.', none: 'Aucune candidature pour l’instant.', find: 'Trouver un emploi', plan: 'Candidatures restantes', left: 'restantes', freeOf: 'sur {n} candidatures gratuites', until: 'jusqu’au {d}', unl: 'Illimité', planNone: 'Postulez autant que vous voulez.', getPlan: 'Pour postuler davantage, prenez un forfait à notre bureau à Kigali ou appelez le +250 782 091 442.', prof: 'Mon profil', profP: 'Sert à remplir vos candidatures à votre place.', email: 'E-mail', district: 'Où vous habitez', want: 'Le travail que vous cherchez', skills: 'Vos compétences', about: 'À propos de vous', save: 'Enregistrer', saved: 'Enregistré', cv: 'Mon CV', cvNone: 'Pas encore de CV. Ajoutez-le une fois, gardez-le prêt.', cvUp: 'Ajouter un CV', cvSee: 'Ouvrir', cvNew: 'Remplacer', sv: 'Offres enregistrées', svN: '{n} enregistrées sur ce téléphone', svSee: 'Voir', del: 'Supprimer mon compte', delP: 'Votre compte et votre CV sont supprimés du site. Les candidatures déjà envoyées restent chez notre équipe.', delGo: 'Supprimer définitivement', since: 'Membre depuis {d}', upd: 'Mis à jour {d}', sent: 'candidatures envoyées', hub: 'CV fait à notre bureau', hubP: 'Notre équipe a fait ce CV avec vous le {d}. Ouvrez-le pour le télécharger, le modifier ou l’utiliser.', hubUse: 'Ouvrir ce CV', new: 'Nouveau chez Elite Jobs ?', have: 'Déjà un compte ?', b_in: 'Bon retour.', b_inp: 'Vos candidatures, votre forfait et votre CV — là où vous les avez laissés.', b_up: 'Commencez votre prochain emploi.', b_upp: 'Un compte pour chaque candidature, chaque étape et votre CV. Gratuit.' },
  rw: { email_r: 'Email', email_rh: 'Tukoherereza kode y’imibare 6 hano.', p_mail: 'Twohereje kode y’imibare 6 kuri {to}. Reba muri inbox, no muri Spam niba itarimo.', h_mail: 'Reba email yawe', email_o: 'Email (si ngombwa)', email_h: 'Ikoreshwa gusa kukoherereza kode niwibagirwa ijambo ry’ibanga.', p_off: 'Hamagara +250 782 091 442 cyangwa uze ku biro byacu kuri BK Arena. Ikipe yacu igenzura ko ari wowe ikaguha kode y’imibare 6. Yandike hano hamwe n’ijambo ry’ibanga rishya.', p_offm: 'Niba konti yawe ifite email, twayohereje kode y’imibare 6. Nta email? Hamagara +250 782 091 442 cyangwa uze ku biro byacu kuri BK Arena: ikipe yacu igenzura ko ari wowe ikaguha kode.', call: 'Hamagara ibiro byacu', lockH: 'Reba ubusabe bwawe', lockP: 'Kugira ngo bugume ari ibanga, emeza ko ari wowe: imibare 4 ya nyuma y’indangamuntu yawe, cyangwa umwaka wavutse, nk’uko wabyanditse usaba.', lockL: 'Imibare 4 ya nyuma y’indangamuntu cyangwa umwaka wavutse', lockGo: 'Erekana ubusabe bwanjye', lockNone: 'Nta busabe bubonetse n’ibi. Genzura imibare 4, cyangwa ugerageze umwaka wavutse.', again: 'Indi kode mu masegonda {s}', pw_s: 'Hitamo ijambo ry’ibanga', pw_h: 'Inyuguti 6 cyangwa zirenga', show: 'Erekana ijambo ry’ibanga', hide: 'Hisha ijambo ry’ibanga', caps: 'Inyuguti nkuru zafunguye (Caps Lock)', weak: 'Ni rigufi cyane', ok6: 'Ni byiza', strong: 'Rirakomeye', busy_in: 'Turakwinjiza…', busy_up: 'Turafungura konti yawe…', busy_code: 'Turagenzura…', busy_fg: 'Turohereza…', otp: 'Andika kode y’imibare 6', k1: 'Kurikirana ubusabe bwawe bwose, intambwe ku yindi', k2: 'Bika CV yawe yiteguye kuri buri kazi', k3: 'Saba vuba: amakuru yawe yiyuzuza ubwayo', in: 'Injira', up: 'Fungura konti', h_in: 'Murakaza neza', p_in: 'Injira urebe ubusabe bwawe, ifatabuguzi ryawe n’umwirondoro wawe.', h_up: 'Fungura konti yawe', p_up: 'Konti imwe kuri byose: kurikirana ubusabe bwawe bwose, bika CV yawe kandi usabe vuba.', name: 'Izina n’irindi zina', phone: 'Nimero ya telefoni', pass: 'Ijambo ry’ibanga', pass_new: 'Hitamo ijambo ry’ibanga (inyuguti 6 cyangwa zirenga)', go_in: 'Injira', go_up: 'Fungura konti', forgot: 'Wibagiwe ijambo ry’ibanga?', h_code: 'Reba SMS yawe', p_code: 'Twohereje kode y’imibare 6 kuri {p}. Ishobora gutinda umunota umwe.', code: 'Kode y’imibare 6', go_code: 'Emeza', resend: 'Ohereza indi kode', resent: 'Indi kode iraje.', h_fg: 'Shyiraho ijambo ry’ibanga rishya', p_fg: 'Turohereza kode kuri telefoni yawe. Hanyuma uhitemo ijambo ry’ibanga rishya.', go_fg: 'Ohereza kode', back: 'Subira ku kwinjira', hello: 'Muraho, {n}', out: 'Sohoka', apps: 'Ubusabe bwanjye', appsP: 'Ubusabe bwose woherejeje ukoresheje nimero yawe, n’aho bugeze.', none: 'Nta busabe urohereza.', find: 'Shaka akazi', plan: 'Ubusabe bunsigaye', left: 'busigaye', freeOf: 'kuri {n} bw’ubuntu', until: 'kugeza {d}', unl: 'Nta mupaka', planNone: 'Saba uko ushaka.', getPlan: 'Kugira ngo usabe byinshi, fata ifatabuguzi ku biro byacu i Kigali cyangwa uhamagare +250 782 091 442.', prof: 'Umwirondoro wanjye', profP: 'Ukoreshwa kuzuza ubusabe bwawe.', email: 'Email', district: 'Aho utuye', want: 'Akazi ushaka', skills: 'Ubumenyi bwawe', about: 'Ibikwerekeye', save: 'Bika', saved: 'Byabitswe', cv: 'CV yanjye', cvNone: 'Nta CV urashyiraho. Yishyireho rimwe, ihore yiteguye.', cvUp: 'Shyiraho CV', cvSee: 'Fungura', cvNew: 'Hindura', sv: 'Akazi wabitse', svN: '{n} wabitse kuri iyi telefoni', svSee: 'Reba', del: 'Siba konti yanjye', delP: 'Konti yawe na CV yawe bisibwa ku rubuga. Ubusabe wohereje busigara mu ikipe yacu.', delGo: 'Siba burundu', since: 'Umunyamuryango kuva {d}', upd: 'Byavuguruwe {d}', sent: 'ubusabe bwoherejwe', hub: 'CV yakorewe ku biro byacu', hubP: 'Ikipe yacu yagukoreye iyi CV ku wa {d}. Yifungure uyikuremo, uyihindure cyangwa uyikoreshe.', hubUse: 'Fungura iyi CV', new: 'Uri mushya kuri Elite Jobs?', have: 'Usanzwe ufite konti?', b_in: 'Murakaza neza.', b_inp: 'Ubusabe bwawe, ifatabuguzi ryawe na CV yawe — aho wabisize.', b_up: 'Tangira akazi gakurikira.', b_upp: 'Konti imwe ku busabe bwose, intambwe zose na CV yawe. Ni ubuntu.' } };
const AC = { method: 'phone', v: '', me: null, phone: '', err: '', ok: '', busy: false, why: 'signup' };
const acT = (k, o) => { let s = (AC_T[lang] || AC_T.en)[k] || AC_T.en[k] || k; for (const [a, b] of Object.entries(o || {})) s = s.replace('{' + a + '}', esc(b)); return s };
const acDay = t => new Date(t).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const acCache = d => { try { if (d) localStorage.setItem('ej-acct', JSON.stringify(d)); else localStorage.removeItem('ej-acct') } catch (e) {} if (d) setTimeout(() => jbSavedSync(), 300) };
async function acApi(path, body, method) {
  const r = await fetch('/api/account/' + path, { method: method || (body ? 'POST' : 'GET'), credentials: 'same-origin', headers: body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}, body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Try again in a minute.'), { status: r.status }); return j;
}
const acField = (n, l, type = 'text', extra = '') => `<label class="ac-f"><span>${l}</span><input name="${n}" type="${type}" ${extra}></label>`;
// the sign-in screens: floating labels, +250 phone box, show/hide password, a quiet strength bar, 6 code boxes
const acNine = v => { let d = String(v || '').replace(/\D/g, ''); if (d.startsWith('250')) d = d.slice(3); if (d.startsWith('0')) d = d.slice(1); return d.slice(0, 9) };
const acFmt = v => { const d = acNine(v); return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(' ') };
const acOkTel = v => /^7[2389]\d{7}$/.test(acNine(v));
const acTick = '<svg class="ac-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const acIn = (n, l, type, extra = '') => `<label class="ac-f2"><input name="${n}" type="${type}" placeholder=" " ${extra}><span>${l}</span></label>`;
const acTel = ph => `<label class="ac-f2 ac-tel ${acOkTel(ph) ? 'is-ok' : ''}"><b class="ac-cc" aria-hidden="true">+250</b><input name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder=" " value="${esc(acFmt(ph))}" maxlength="11" required data-ac-tel><span>${acT('phone')}</span>${acTick}</label>`;
const acPw = (l, fresh) => `<div class="ac-pwbox"><label class="ac-f2 ac-pw"><input name="password" type="password" placeholder=" " autocomplete="${fresh ? 'new-password' : 'current-password'}" ${fresh ? 'minlength="6"' : ''} required data-ac-pw${fresh ? '="new"' : ''}><span>${l}</span><button type="button" class="ac-eye" data-ac-eye aria-label="${acT('show')}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="e-o" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle class="e-o" cx="12" cy="12" r="3"/><path class="e-x" d="M4 4l16 16"/></svg></button></label><small class="ac-caps" hidden>${acT('caps')}</small>${fresh ? `<div class="ac-meter" data-s="0" aria-live="polite"><i></i><i></i><i></i><small>${acT('pw_h')}</small></div>` : ''}</div>`;
const acGo = (k, label) => `<button class="btn btn-p ac-go ${AC.busy === k ? 'is-busy' : ''}" ${AC.busy ? 'disabled' : ''}><span class="ac-gl">${AC.busy === k ? acT({ login: 'busy_in', signup: 'busy_up', verify: 'busy_code', reset: 'busy_code', forgot: 'busy_fg' }[k]) : label}</span><i class="ac-spin" aria-hidden="true"></i>${acTick}</button>`;
const acErr = () => `<p class="ac-err" role="alert">${AC.err ? `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.1"/></svg>${esc(AC.err)}` : ''}</p>${AC.ok ? `<p class="ac-ok">${esc(AC.ok)}</p>` : ''}`;
const acOtp = () => `<div class="ac-otp" data-otp role="group" aria-label="${acT('otp')}">${[0, 1, 2, 3, 4, 5].map(i => `<input inputmode="numeric" maxlength="1" aria-label="${i + 1}" ${i ? '' : 'autocomplete="one-time-code"'} data-otp-i="${i}">`).join('')}</div><input type="hidden" name="code">`;
// "Keep me signed in": ticked = 60 days on this phone; unticked = signed out when the browser closes (shared or café computers)
const acKeepMe = () => `<label class="ac-keep"><input type="checkbox" name="remember" ${AC.remember === false ? '' : 'checked'} data-ac-keep><span class="ac-keep-b" aria-hidden="true"></span><span><b>${kpT('keepMe')}</b><small>${kpT('keepMeP')}</small></span></label>`;
const acLastPh = () => { try { return localStorage.getItem('ej-lastph') || '' } catch (e) { return '' } };
const acFormIn = (err) => `<form data-acf="login" novalidate>${acTel(AC.phone || acLastPh())}${acPw(acT('pass'))}${acKeepMe()}${err ? acErr() : ''}${acGo('login', acT('go_in'))}</form>`;
const acFormUp = (err) => `<form data-acf="signup" novalidate>${acIn('name', acT('name'), 'text', `autocomplete="name" maxlength="60" required value="${esc(AC.name || '')}"`)}${acTel(AC.phone)}<div class="ac-pwbox">${acIn('email', acT(acMailReq() ? 'email_r' : 'email_o'), 'email', `autocomplete="email" inputmode="email" maxlength="120" value="${esc(AC.email || '')}"`)}<small class="ac-hint">${acT(acMailReq() ? 'email_rh' : 'email_h')}</small></div>${acPw(acT('pw_s'), 1)}${acKeepMe()}${err ? acErr() : ''}${acGo('signup', acT('go_up'))}</form>`;
const acMailReq = () => false;   // no hindrances: email is optional, the account opens at once
const meHome = (tab = '') => (lang === 'en' ? '' : '/' + lang) + '/me/' + (tab ? '#' + tab : '');
const acLogo = '<img class="ac-logo" src="/img/logo.svg?v=b2" alt="" width="56" height="56">';
const acApplyNote = () => /[?&]apply=1/.test(location.search) && (AC.v === 'login' || AC.v === 'signup') ? `<p class="ac-apply-note" data-ac-apply-note role="status">${({ en: 'Sign in or create your free account to apply. What you typed is kept.', rw: 'Injira cyangwa ufungure konti yawe y’ubuntu kugira ngo usabe. Ibyo wanditse birabitswe.', fr: 'Connectez-vous ou créez votre compte gratuit pour postuler. Ce que vous avez saisi est gardé.' })[lang]}</p>` : '';
// every application needs an account: a signed-out Apply goes to sign in first, and comes back to the same application afterwards
const signedIn = () => /(?:^|;\s*)ejin=1/.test(document.cookie);
function needSignIn(resume) { store.set('ej-resume', JSON.stringify({ ...resume, at: Date.now() })); buzz(8); location.href = (lang === 'en' ? '' : '/' + lang) + '/account/?apply=1' }
function acAuth() {
  const v = AC.v;
  const gq = new URLSearchParams(location.search).get('g');
  const gOn = !!(AC.cfg && AC.cfg.google);   // shown only when Google sign-in is configured
  const gSoonMsg = ({ en: 'Google sign-in is unavailable. Sign in by phone or email.', rw: 'Kwinjira na Google biraje vuba. Ubu koresha nimero yawe ya telefoni.', fr: 'La connexion Google arrive bientôt. Utilisez votre numéro pour l’instant.' })[lang] || '';
  let gb = gOn
    ? `<a class="btn ac-google" href="/api/account/google${AC.remember === false ? '?r=0' : ''}" data-ac-g><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg><span>${onT('g')}</span></a>`
    : `<button type="button" class="btn ac-google" data-ac-g data-soon><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg><span>${onT('g')}</span></button><p class="ac-gsoon" data-ac-gsoon role="status" hidden>${gSoonMsg}</p>`;
  if (!gOn) gb = gb.replace('</button>', '<small>' + ({en:'Unavailable',rw:'Ntibirakora',fr:'Indisponible'}[lang] || 'Unavailable') + '</small></button>');
  gb += `<p class="ac-or"><span>${onT('or')}</span></p>`;
  if (gq === 'fail' && !AC.err) AC.err = onT('gfail');
  let f = '';
  if (v === 'verify' || v === 'reset') f = `<h1>${acT(v === 'reset' ? 'h_fg' : AC.via === 'email' ? 'h_mail' : 'h_code')}</h1><p class="muted">${v === 'reset' && AC.office ? acT(AC.office.mail ? 'p_offm' : 'p_off') : AC.via === 'email' ? acT('p_mail', { to: AC.to || '' }) : acT('p_code', { p: AC.phone })}</p><form data-acf="${v}" novalidate>${acOtp()}${v === 'reset' ? acPw(acT('pw_s'), 1) : ''}${acErr()}${acGo(v, acT('go_code'))}</form>${v === 'reset' && AC.office ? `<p class="ac-sw"><a class="ac-link" href="tel:+250782091442">${acT('call')}</a>${AC.office.mail ? '' : ` · <button class="ac-link" data-ac="login">${acT('back')}</button>`}</p>` : ''}<p class="ac-sw" ${v === 'reset' && AC.office && !AC.office.mail ? 'hidden' : ''}><button class="ac-link" data-ac="resend" data-ac-wait ${AC.until > Date.now() ? 'disabled' : ''}>${AC.until > Date.now() ? acT('again', { s: Math.ceil((AC.until - Date.now()) / 1e3) }) : acT('resend')}</button> · <button class="ac-link" data-ac="login">${acT('back')}</button></p>`;
  const tr = (en,rw,fr) => ({en,rw,fr}[lang] || en);
  const email = AC.method === 'email', up = v === 'signup', login = v === 'login';
  const address = () => acIn('email',tr('Email address','Imeyili','Adresse e-mail'),'email',
    `autocomplete="email" maxlength="120" required value="${esc(AC.address || '')}"`);
  const chooser = `<div class="ej-method" role="group" aria-label="${tr('Sign-in method','Uburyo bwo kwinjira','Méthode de connexion')}">
    <button type="button" data-method="phone" aria-pressed="${!email}">${tr('Phone','Telefoni','Téléphone')}</button>
    <button type="button" data-method="email" aria-pressed="${email}">${tr('Email','Imeyili','E-mail')}</button></div>`;
  const back = `<button class="ac-link" data-ac="login">${acT('back')}</button>`;
  const recovery = `<a class="ac-link" href="https://accounts.google.com/signin/recovery" target="_blank" rel="noopener">${tr('Recover your Google account','Kugarura konti ya Google','Récupérer votre compte Google')} ↗</a>`;
  if (login || up || v === 'forgot') {
    const title = acT(login ? 'h_in' : up ? 'h_up' : 'h_fg');
    const unavailable = email && !login && !AC.cfg?.mail;
    const hint = unavailable ? tr('Email delivery is unavailable. Choose Phone to continue.', 'Imeyili ntirakora. Hitamo telefoni.', 'Envoi indisponible. Choisissez Téléphone.') :
      login ? tr('Sign in to track your applications.','Injira urebe ubusabe bwawe.','Connectez-vous pour suivre vos candidatures.') :
      up ? tr('Save vacancies and follow your applications.','Bika imyanya y’akazi ukurikire ubusabe bwawe.','Enregistrez des offres et suivez vos candidatures.') :
      email ? tr('Enter the email you registered with.','Andika imeyili wiyandikishijeho.','Saisissez votre adresse d’inscription.') : AC.cfg?.sms ? acT('p_fg') :
        tr('Enter your phone number for recovery instructions.', 'Andika nimero ya telefoni yawe kugira ngo ubone amabwiriza.', 'Saisissez votre numéro pour obtenir les instructions.');
    let form;
    if (email) form = `<form data-acf="${v}" novalidate>${address()}${login ? acPw(acT('pass'))+acKeepMe() : ''}${acErr()}
      ${unavailable ? '' : acGo(v,login ? acT('go_in') : tr('Send verification code','Ohereza kode','Envoyer le code'))}</form>`;
    else form = login ? acFormIn(true) : up ? acFormUp(true) :
      `<form data-acf="forgot" novalidate>${acTel(AC.phone)}${acErr()}${acGo('forgot',AC.cfg?.sms ? acT('go_fg') : tr('Continue','Komeza','Continuer'))}</form>`;
    const swap = `<p class="ej-switch">${up ? acT('have') : acT('new')} <button class="ac-link" data-ac="${up?'login':'signup'}">${acT(up?'in':'up')}</button></p>`;
    f = `<h1>${title}</h1><p class="muted">${hint}</p>${login||up ? gb : ''}${chooser}${form}
      ${login ? `<button class="ac-link" data-ac="forgot">${acT('forgot')}</button>` : ''}
      ${login||up ? swap : recovery+back}`;
  }
  if (v === 'mailcode') {
    const create = AC.purpose === 'signup';
    f = `<h1>${tr('Check your email','Reba imeyili yawe','Vérifiez votre boîte mail')}</h1>
      <p class="muted">${tr('If eligible, a six-digit code will arrive at','Niba byemewe, kode y’imibare itandatu iroherezwa kuri','Si la demande est valide, un code sera envoyé à')} <b>${esc(AC.address)}</b>. ${tr('Valid for 10 minutes.','Imara iminota 10.','Valable 10 minutes.')}</p>
      <form data-acf="mailcode" novalidate>${acIn('code',tr('Verification code','Kode','Code de vérification'),'text','required autocomplete="one-time-code" inputmode="numeric" maxlength="6"')}
      ${create ? acIn('name',acT('name'),'text','autocomplete="name" maxlength="60" required') : ''}
      ${acPw(acT('pw_s'),true).replace('minlength="6"','minlength="8"').replace('data-ac-pw="new"','data-ac-pw="email"')}<small class="muted">${tr('At least 8 characters','Nibura inyuguti 8','8 caractères minimum')}</small>${acKeepMe()}${acErr()}
      ${acGo('verify',create ? acT('go_up') : acT('go_code'))}</form>
      <button data-ac="email-again" data-ac-wait class="ac-link" ${AC.until>Date.now()?'disabled':''}>${acT('resend')}</button>${back}`;
  }
  const photo = up ? 'job-seekers' : 'bk-arena';
  return `${acApplyNote()}<div class="ej-access">
    <aside class="ej-scene"><img src="/img/hero/${photo}-${up?'1200':'1115'}.avif" alt="">
      <div><span class="ej-kicker">Elite Jobs Rwanda</span>
      <h2>${tr('Your job search,','Shaka akazi','Votre recherche,')} <em>${tr('in one place.','ahantu hamwe.','au même endroit.')}</em></h2>
      <p>${tr('Save jobs, apply and check your progress from your dashboard.','Bika imyanya, usabe akazi kandi ukurikirane ubusabe bwawe.','Enregistrez des offres, postulez et suivez vos candidatures.')}</p></div></aside>
    <div class="ac-auth" data-v="${v}">${f}</div></div>`;
}
// small reactions while typing: phone spacing and tick, caps lock, strength, show/hide, code boxes
function acReact(box) {
  box.addEventListener('input', e => {
    const t = e.target;
    if (t.matches('[data-ac-tel]')) { const at = t.selectionStart === t.value.length; t.value = acFmt(t.value); if (at) t.setSelectionRange(t.value.length, t.value.length); const ok = acOkTel(t.value), l = t.closest('.ac-tel'); if (ok && !l.classList.contains('is-ok')) buzz(6); l.classList.toggle('is-ok', ok) }
    if (t.matches('[data-ac-pw="new"]')) { const v = t.value, n = !v ? 0 : v.length < 6 ? 1 : (v.length >= 10 && /\d/.test(v) && /[^\d]/.test(v)) ? 3 : 2, m = t.closest('.ac-pwbox').querySelector('.ac-meter'); m.dataset.s = n; m.querySelector('small').textContent = n ? acT(['', 'weak', 'ok6', 'strong'][n]) : acT('pw_h') }
    if (t.matches('[data-otp-i]')) {
      const all = $$('[data-otp-i]', t.closest('[data-otp]')), d = t.value.replace(/\D/g, '');
      if (d.length > 1) { d.slice(0, 6).split('').forEach((c, i) => { if (all[i]) all[i].value = c }); (all[Math.min(d.length, 6) - 1] || t).focus() } else { t.value = d; if (d && all[+t.dataset.otpI + 1]) all[+t.dataset.otpI + 1].focus() }
      const code = all.map(x => x.value).join(''), f = t.closest('form'); f.querySelector('[name=code]').value = code; all.forEach(x => x.classList.toggle('has', !!x.value));
      if (code.length === 6) { buzz(8); if (f.dataset.acf === 'verify') setTimeout(() => f.requestSubmit(), 180); else { const p = f.querySelector('[name=password]'); p && p.focus() } }
    }
    if (t.closest('.ac-f2,.ac-otp')) { t.closest('.ac-f2,.ac-otp').classList.remove('is-bad'); const f = t.closest('form'), er = f && f.querySelector('.ac-err'); if (er && er.textContent && !f.querySelector('.is-bad')) { er.innerHTML = ''; AC.err = '' } }
  });
  box.addEventListener('keydown', e => {
    const t = e.target;
    if (t.matches('[data-ac-pw]') && e.getModifierState) { const c = t.closest('.ac-pwbox').querySelector('.ac-caps'); c.hidden = !e.getModifierState('CapsLock') }
    if (t.matches('[data-otp-i]') && e.key === 'Backspace' && !t.value) { const p = t.previousElementSibling; if (p) { p.value = ''; p.focus(); p.classList.remove('has') } }
  });
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-ac-eye]'); if (!b) return; e.preventDefault();
    const i = b.parentElement.querySelector('input'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.setAttribute('aria-pressed', String(show)); b.setAttribute('aria-label', acT(show ? 'hide' : 'show')); i.focus({ preventScroll: true }); buzz(5);
  });
}
// checked here first, so the person sees what to fix right away (the server checks everything again)
function acCheck(f) {
  const bad = (el, m) => { const l = el.closest('.ac-f2') || el.closest('.ac-otp'); l && l.classList.add('is-bad'); AC.err = m; return false };
  const k = f.dataset.acf, tel = f.querySelector('[data-ac-tel]'), pw = f.querySelector('[name=password]'), nm = f.querySelector('[name=name]'), code = f.querySelector('[name=code]');
  const L = { en: ['Write your first and last name.', 'Write a Rwandan mobile number, like 788 123 456.', 'Write your password.', 'Choose a password of 6 characters or more.', 'Enter the 6 digits from the SMS.'], fr: ['Écrivez votre prénom et votre nom.', 'Écrivez un numéro mobile rwandais, par exemple 788 123 456.', 'Écrivez votre mot de passe.', 'Choisissez un mot de passe de 6 caractères ou plus.', 'Entrez les 6 chiffres du SMS.'], rw: ['Andika izina ryawe n’irindi.', 'Andika nimero ya telefoni yo mu Rwanda, nka 788 123 456.', 'Andika ijambo ry’ibanga.', 'Hitamo ijambo ry’ibanga rifite inyuguti 6 cyangwa zirenga.', 'Andika imibare 6 yo muri SMS.'] }[lang] || [];
  if (nm && nm.value.trim().split(/\s+/).length < 2) return bad(nm, L[0]);
  if (tel && !acOkTel(tel.value)) return bad(tel, L[1]);
  const em = f.querySelector('[name=email]'); if (em && !em.value.trim() && acMailReq() && f.dataset.acf === 'signup') return bad(em, { en: 'Write your email address: we send your code there.', fr: 'Écrivez votre e-mail : nous y envoyons votre code.', rw: 'Andika email yawe: niho twohereza kode.' }[lang] || 'Write your email address: we send your code there.');
  if (em && em.value.trim() && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(em.value.trim())) return bad(em, { en: 'Check your email address, or leave it empty.', fr: 'Vérifiez votre adresse e-mail, ou laissez vide.', rw: 'Genzura email yawe, cyangwa uyireke ubusa.' }[lang] || 'Check your email address, or leave it empty.');
  if (k === 'forgot') {
    if (!tel || !tel.value || !acOkTel(tel.value)) return bad(tel, L[1]);
  }
  if (code && !/^\d{6}$/.test(code.value)) return bad(f.querySelector('[data-otp-i]'), L[4]);
  if (pw && !pw.value) return bad(pw, L[2]);
  if (pw && pw.minLength > 0 && pw.value.length < 6) return bad(pw, L[3]);
  return true;
}
// "Send a new code" waits a minute between codes (the server allows one a minute), with the seconds counting down
function acWait(sec) { AC.until = Date.now() + sec * 1e3; clearInterval(AC.tick); AC.tick = setInterval(() => { const b = $('[data-ac-wait]'); if (!b) return clearInterval(AC.tick); const left = Math.ceil((AC.until - Date.now()) / 1e3); if (left <= 0) { clearInterval(AC.tick); b.disabled = false; b.textContent = acT('resend') } else { b.disabled = true; b.textContent = acT('again', { s: left }) } }, 1000) }
function acShake(box) { const f = box.querySelector('.ac-pane:not([inert]) form, .ac-auth form'); if (!f || !AC.err) return; f.classList.remove('ac-shake'); void f.offsetWidth; f.classList.add('ac-shake'); buzz([12, 40, 12]) }
function acHome() {
  const D = AC.me, u = D.user, P = D.profile || {}, q = D.quota, L = ST_T[lang] || ST_T.en, ini = (u.name.match(/\b\p{L}/gu) || ['?']).slice(0, 2).join('').toUpperCase(), sv = getSaved().length;
  const lock = !D.proven ? `<div class="ac-lock"><h3>${acT('lockH')}</h3><p class="muted">${acT('lockP')}</p><form data-acf="unlock" class="ac-row" novalidate>${acIn('code', acT('lockL'), 'text', 'inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="off"')}<button class="btn btn-p">${acT('lockGo')}</button></form>${AC.lockErr ? `<p class="ac-err" role="alert">${esc(AC.lockErr)}</p>` : ''}</div>` : '';
  if (!D.proven && AC.unlocked) D.apps = AC.unlocked;
  const apps = !D.proven && !AC.unlocked ? lock : D.apps.length ? D.apps.map(x => `<article class="st-card ${x.end ? 'is-end' : ''} ${x.c === 'placed' ? 'is-win' : ''}"><header><h3>${esc(x.p)}</h3><small>${L.applied} ${acDay(x.t)}</small></header><ol class="st-track">${L.steps.map((s, i) => `<li class="${i < x.s ? 'done' : i === x.s ? 'now' : ''}" ${i === x.s ? 'aria-current="step"' : ''}><i></i><span>${s}</span></li>`).join('')}</ol><p class="st-say">${L[x.c] || ''}</p></article>`).join('')
    : `<div class="ac-empty"><p>${acT('none')}</p><a class="btn btn-p" href="/jobs/">${acT('find')}</a></div>`;
  const plan = !q ? `<b class="ac-big">${D.apps.length}</b><span>${acT('sent')}</span><small>${acT('planNone')}</small>`
    : q.unlimited ? `<b class="ac-big">∞</b><span>${acT('unl')}</span><small>${q.plan ? esc(q.plan.n) + ' · ' + acT('until', { d: acDay(q.plan.e) }) : ''}</small>`
    : `<b class="ac-big ${q.left ? '' : 'zero'}">${q.left}</b><span>${acT('left')}</span><small>${q.plan ? esc(q.plan.n) + ' · ' + acT('until', { d: acDay(q.plan.e) }) : acT('freeOf', { n: q.free })}</small>${q.left ? '' : `<p class="ac-note">${acT('getPlan')}</p>`}`;
  return `<header class="ac-hello"><span class="ac-av" aria-hidden="true">${esc(ini)}</span><div><h1>${acT('hello', { n: u.name.split(' ')[0] })}</h1><p class="muted">${esc(u.phone)} · ${acT('since', { d: acDay(u.since) })}</p></div><button class="btn btn-g" data-ac="logout">${acT('out')}</button></header>
  <div class="ac-grid">
    <div class="on-row">${onCards(D)}</div>
    <section class="ac-card ac-apps"><h2>${acT('apps')}</h2><p class="muted">${acT('appsP')}</p><div class="ac-list">${apps}</div>${D.updated ? `<p class="muted ac-small">${acT('upd', { d: new Date(D.updated).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })}</p>` : ''}</section>
    <aside class="ac-side">
      <section class="ac-card ac-plan"><h2>${q ? acT('plan') : (s => s[0].toUpperCase() + s.slice(1))(acT('sent'))}</h2><div class="ac-pl">${plan}</div></section>
      ${cpCard()}
      <section class="ac-card ac-own"><h2>${acT('cv')}</h2>${u.cv ? `<p class="ac-cvn">📄 ${esc(u.cv)}</p><div class="ac-row"><a class="btn btn-g" href="/api/account/cv" target="_blank" rel="noopener">${acT('cvSee')}</a><label class="btn btn-g">${acT('cvNew')}<input type="file" data-ac-cv accept=".pdf,.doc,.docx,image/*" hidden></label></div>` : `<p class="muted">${acT('cvNone')}</p><label class="btn btn-p">${acT('cvUp')}<input type="file" data-ac-cv accept=".pdf,.doc,.docx,image/*" hidden></label>`}</section>
      ${P.hubcv ? `<section class="ac-card ac-hub"><h2>${acT('hub')}</h2><p class="muted">${acT('hubP', { d: acDay(P.hubcv.t) })}</p><div class="ac-row"><button class="btn btn-p" data-cvb-hub>${acT('hubUse')}</button></div></section>` : ''}
      <section class="ac-card"><h2>${acT('sv')}</h2><p class="muted">${acT('svN', { n: sv })}</p><a class="btn btn-g" href="/saved/">${acT('svSee')}</a></section>
    </aside>
    <section class="ac-card ac-prof"><h2>${acT('prof')}</h2><p class="muted">${acT('profP')}</p><form data-acf="profile" class="ac-pf">
      ${acField('name', acT('name'), 'text', `value="${esc(u.name)}" maxlength="60" required autocomplete="name"`)}${acField('email', acT('email'), 'email', `value="${esc(P.email || '')}" autocomplete="email"`)}
      ${acField('district', acT('district'), 'text', `value="${esc(P.district || '')}" maxlength="80"`)}${acField('want', acT('want'), 'text', `value="${esc(P.want || '')}" maxlength="80"`)}
      <label class="ac-f ac-wide"><span>${acT('skills')}</span><input name="skills" value="${esc(P.skills || '')}" maxlength="300"></label>
      <label class="ac-f ac-wide"><span>${acT('about')}</span><textarea name="about" rows="3" maxlength="500">${esc(P.about || '')}</textarea></label>
      <p class="ac-err ac-wide" role="alert">${esc(AC.err)}</p><div class="ac-wide ac-row"><button class="btn btn-p" ${AC.busy ? 'disabled' : ''}>${acT('save')}</button>${AC.ok ? `<span class="ac-ok">✓ ${esc(AC.ok)}</span>` : ''}</div></form></section>
    <details class="ac-del"><summary>${acT('del')}</summary><p class="muted">${acT('delP')}</p><form data-acf="delete" class="ac-row">${acField('password', acT('pass'), 'password', 'autocomplete="current-password" required')}<button class="btn btn-g ac-danger">${acT('delGo')}</button></form></details>
  </div>`;
}

// ---------- after sign-up: a short, skippable profile so My account can show the jobs that fit. Applying never waits for it. ----------
const ON_T = {
  en: { g: 'Continue with Google', or: 'or', gfail: 'Google sign-in didn’t finish. Try again, or use your phone number.', glinked: 'Google is now linked to your account.', skip: 'Skip for now', next: 'Continue', back: 'Back', fin: 'Finish', step: 'Step {a} of {b}', free: 'You can apply to any job at any time. This only helps us show you the right jobs.',
    ph_h: 'Add your phone number', ph_p: 'Employers and our team call you on it, and it links your applications to this account.', ph_go: 'Save number',
    f_h: 'What work do you want?', f_p: 'Choose up to 3 fields.', r_h: 'Which jobs exactly?', r_p: 'Choose the jobs you would do. Up to 8.', r_none: 'Choose a field first.',
    w_h: 'Where and when?', w_p: 'So we only show jobs that fit your days.', where: 'Where you live', shift: 'When you can work', start: 'When you can start',
    a_h: 'A little about you', a_p: 'Employers ask these first.', exp: 'Work experience', edu: 'Education', langs: 'Languages you speak',
    D: { gasabo: 'Gasabo', kicukiro: 'Kicukiro', nyarugenge: 'Nyarugenge', other: 'Outside Kigali' }, S: { day: 'Day', night: 'Night', any: 'Day or night' }, ST: { now: 'Now', w2: 'In 2 weeks', m1: 'In a month' },
    E: { none: 'None yet', y1: 'Under 1 year', y3: '1 to 3 years', y4: 'More than 3 years' }, ED: { pri: 'Primary', sec: 'Secondary', tvet: 'TVET / certificate', dip: 'Diploma', deg: 'Degree' }, L: { rw: 'Kinyarwanda', en: 'English', fr: 'French', sw: 'Kiswahili' },
    jfy: 'Jobs for you', jfyP: 'Open now, matched to the work you chose.', jfyNone: 'No open job matches yet. They will appear here as soon as they open.', jfySet: 'Tell us the work you want, and the jobs that fit you will show here.', jfyGo: 'Choose my work', all: 'See all jobs', urg: 'Urgent', edit: 'Change my choices',
    comp: 'Profile {n}% complete', compGo: 'Finish my profile', compDone: 'Profile complete' },
  fr: { g: 'Continuer avec Google', or: 'ou', gfail: 'La connexion Google n’a pas abouti. Réessayez, ou utilisez votre numéro.', glinked: 'Google est maintenant lié à votre compte.', skip: 'Plus tard', next: 'Continuer', back: 'Retour', fin: 'Terminer', step: 'Étape {a} sur {b}', free: 'Vous pouvez postuler à tout moment. Ceci nous aide seulement à vous montrer les bonnes offres.',
    ph_h: 'Ajoutez votre numéro', ph_p: 'Les employeurs et notre équipe vous appellent dessus, et il relie vos candidatures à ce compte.', ph_go: 'Enregistrer',
    f_h: 'Quel travail voulez-vous ?', f_p: 'Choisissez jusqu’à 3 domaines.', r_h: 'Quels postes exactement ?', r_p: 'Choisissez les postes que vous feriez. Jusqu’à 8.', r_none: 'Choisissez d’abord un domaine.',
    w_h: 'Où et quand ?', w_p: 'Pour ne montrer que les offres qui vous conviennent.', where: 'Où vous habitez', shift: 'Quand vous pouvez travailler', start: 'Quand vous pouvez commencer',
    a_h: 'Un peu sur vous', a_p: 'Les employeurs demandent cela en premier.', exp: 'Expérience', edu: 'Études', langs: 'Langues parlées',
    D: { gasabo: 'Gasabo', kicukiro: 'Kicukiro', nyarugenge: 'Nyarugenge', other: 'Hors de Kigali' }, S: { day: 'Jour', night: 'Nuit', any: 'Jour ou nuit' }, ST: { now: 'Maintenant', w2: 'Dans 2 semaines', m1: 'Dans un mois' },
    E: { none: 'Pas encore', y1: 'Moins d’un an', y3: '1 à 3 ans', y4: 'Plus de 3 ans' }, ED: { pri: 'Primaire', sec: 'Secondaire', tvet: 'TVET / certificat', dip: 'Diplôme', deg: 'Licence' }, L: { rw: 'Kinyarwanda', en: 'Anglais', fr: 'Français', sw: 'Kiswahili' },
    jfy: 'Offres pour vous', jfyP: 'Ouvertes maintenant, selon le travail choisi.', jfyNone: 'Aucune offre ne correspond pour l’instant. Elles apparaîtront ici dès leur ouverture.', jfySet: 'Dites-nous le travail voulu, et les offres qui vous vont s’afficheront ici.', jfyGo: 'Choisir mon travail', all: 'Toutes les offres', urg: 'Urgent', edit: 'Modifier mes choix',
    comp: 'Profil complet à {n} %', compGo: 'Compléter mon profil', compDone: 'Profil complet' },
  rw: { g: 'Komeza na Google', or: 'cyangwa', gfail: 'Kwinjira na Google ntibyarangiye. Ongera ugerageze, cyangwa ukoreshe nimero yawe.', glinked: 'Google ubu ihujwe na konti yawe.', skip: 'Nyuma', next: 'Komeza', back: 'Subira inyuma', fin: 'Soza', step: 'Intambwe {a} kuri {b}', free: 'Ushobora gusaba akazi igihe cyose. Ibi bidufasha gusa kukwereka akazi kagukwiye.',
    ph_h: 'Ongeraho nimero ya telefoni', ph_p: 'Abakoresha n’ikipe yacu bakuhamagaraho, kandi ihuza ubusabe bwawe n’iyi konti.', ph_go: 'Bika nimero',
    f_h: 'Ni akahe kazi ushaka?', f_p: 'Hitamo ibyiciro bigera kuri 3.', r_h: 'Ni iyihe mirimo neza?', r_p: 'Hitamo imirimo wakora. Igera kuri 8.', r_none: 'Banza uhitemo icyiciro.',
    w_h: 'Hehe kandi ryari?', w_p: 'Kugira ngo tukwereke akazi gahuye n’igihe cyawe.', where: 'Aho utuye', shift: 'Igihe ushobora gukora', start: 'Igihe ushobora gutangira',
    a_h: 'Bike bikwerekeye', a_p: 'Abakoresha babanza kubaza ibi.', exp: 'Uburambe mu kazi', edu: 'Amashuri', langs: 'Indimi uvuga',
    D: { gasabo: 'Gasabo', kicukiro: 'Kicukiro', nyarugenge: 'Nyarugenge', other: 'Hanze ya Kigali' }, S: { day: 'Ku manywa', night: 'Nijoro', any: 'Ku manywa cyangwa nijoro' }, ST: { now: 'Ubu', w2: 'Mu byumweru 2', m1: 'Mu kwezi' },
    E: { none: 'Nta buramberambe', y1: 'Munsi y’umwaka 1', y3: 'Imyaka 1 kugeza kuri 3', y4: 'Irenga imyaka 3' }, ED: { pri: 'Amashuri abanza', sec: 'Ayisumbuye', tvet: 'TVET / impamyabushobozi', dip: 'Dipolome', deg: 'Kaminuza' }, L: { rw: 'Ikinyarwanda', en: 'Icyongereza', fr: 'Igifaransa', sw: 'Igiswahili' },
    jfy: 'Akazi kagukwiye', jfyP: 'Kafunguye ubu, gahuye n’akazi wahisemo.', jfyNone: 'Nta kazi kahuye nako karaboneka. Kazagaragara hano kakimara gufungura.', jfySet: 'Tubwire akazi ushaka, maze akazi kagukwiye kagaragare hano.', jfyGo: 'Hitamo akazi kanjye', all: 'Reba akazi kose', urg: 'Byihutirwa', edit: 'Hindura amahitamo', comp: 'Umwirondoro wuzuye kuri {n}%', compGo: 'Uzuza umwirondoro', compDone: 'Umwirondoro wuzuye' } };
const onT = (k, o) => { let v = (ON_T[lang] || ON_T.en)[k]; if (v === undefined) v = ON_T.en[k]; if (typeof v === 'string') for (const [a, b] of Object.entries(o || {})) v = v.replace('{' + a + '}', b); return v };
let MATCH = null; const matchData = async () => MATCH || (MATCH = await fetch('/match.json').then(r => r.json()).catch(() => ({ fields: [] })));
const ON = { st: 0, d: {} };
const onList = v => String(v || '').split(',').map(x => x.trim()).filter(Boolean);
const onChips = (name, opts, sel, max) => `<div class="on-chips" data-on-max="${max || 1}" data-on-name="${name}" role="group">${opts.map(([k, l]) => `<button type="button" class="on-chip" aria-pressed="${sel.includes(k)}" data-on-v="${esc(k)}">${acTick}<span>${esc(l)}</span></button>`).join('')}</div>`;
function onSteps() { const u = AC.me && AC.me.user; return (u && !u.phone ? ['phone'] : []).concat(['fields', 'roles', 'where', 'about']) }
function acSetup() {
  const steps = onSteps(), k = steps[Math.min(ON.st, steps.length - 1)], d = ON.d, M = MATCH || { fields: [] }, last = ON.st >= steps.length - 1;
  let body = '';
  if (k === 'phone') body = `<h1>${onT('ph_h')}</h1><p class="muted">${onT('ph_p')}</p><form data-acf="addphone" novalidate>${acTel('')}${acErr()}${acGo('addphone', onT('ph_go'))}</form>`;
  if (k === 'fields') body = `<h1>${onT('f_h')}</h1><p class="muted">${onT('f_p')}</p>${onChips('fields', M.fields.map(f => [f.s, f.n]), onList(d.fields), 3)}`;
  if (k === 'roles') { const fs = M.fields.filter(f => onList(d.fields).includes(f.s)), all = [...new Set(fs.flatMap(f => f.r.length ? f.r : f.j.map(j => j.t)))];
    body = `<h1>${onT('r_h')}</h1><p class="muted">${fs.length ? onT('r_p') : onT('r_none')}</p>${fs.map(f => `<h3 class="on-q">${esc(f.n)}</h3>${onChips('roles', (f.r.length ? f.r : f.j.map(j => j.t)).map(r => [r, r]), onList(d.roles), 8)}`).join('')}`; void all }
  if (k === 'where') { const D = onT('D'), S = onT('S'), ST = onT('ST');
    body = `<h1>${onT('w_h')}</h1><p class="muted">${onT('w_p')}</p><h3 class="on-q">${onT('where')}</h3>${onChips('district', Object.entries(D), [d.district || ''], 1)}<h3 class="on-q">${onT('shift')}</h3>${onChips('shift', Object.entries(S), [d.shift || ''], 1)}<h3 class="on-q">${onT('start')}</h3>${onChips('start', Object.entries(ST), [d.start || ''], 1)}` }
  if (k === 'about') { body = `<h1>${onT('a_h')}</h1><p class="muted">${onT('a_p')}</p><h3 class="on-q">${onT('exp')}</h3>${onChips('exp', Object.entries(onT('E')), [d.exp || ''], 1)}<h3 class="on-q">${onT('edu')}</h3>${onChips('edu', Object.entries(onT('ED')), [d.edu || ''], 1)}<h3 class="on-q">${onT('langs')}</h3>${onChips('langs', Object.entries(onT('L')), onList(d.langs), 4)}` }
  const nav = k === 'phone' ? '' : `<div class="on-nav">${ON.st ? `<button class="btn btn-g" data-on="back">${onT('back')}</button>` : '<span></span>'}<button class="btn btn-p ac-go ${AC.busy === 'setup' ? 'is-busy' : ''}" data-on="${last ? 'fin' : 'next'}" ${AC.busy ? 'disabled' : ''}><span class="ac-gl">${onT(last ? 'fin' : 'next')}</span><i class="ac-spin" aria-hidden="true"></i>${acTick}</button></div>`;
  return `<div class="on-card"><div class="on-top"><span class="on-step">${onT('step', { a: ON.st + 1, b: steps.length })}</span><button class="ac-link" data-on="skip">${onT('skip')}</button></div><div class="on-bar"><i style="width:${Math.round((ON.st + 1) / steps.length * 100)}%"></i></div><div class="on-body" data-k="${k}">${body}</div>${nav}<p class="on-free">${onT('free')}</p></div>`;
}
async function onStart(at) { await matchData(); let pr = (AC.me && AC.me.profile) || {}; ON.d = { fields: pr.fields || '', roles: pr.roles || '', district: pr.district || '', shift: pr.shift || '', start: pr.start || '', exp: pr.exp || '', edu: pr.edu || '', langs: pr.langs || '' }; ON.st = at || 0; AC.v = 'setup'; acPaint(); scrollTo({ top: 0, behavior: 'smooth' }) }
async function onSave(done) { AC.busy = 'setup'; acPaint(); try { await acApi('profile', { ...ON.d, done: done ? '1' : ((AC.me.profile || {}).done || '') }) } catch (x) {} AC.busy = false }
function onComplete(D) { const u = D.user, P = D.profile || {}; const parts = [!!u.phone, !!P.fields, !!P.roles, !!P.district, !!P.shift, !!P.start, !!P.exp, !!P.edu, !!P.langs, !!P.email, !!u.cv]; return Math.round(parts.filter(Boolean).length / parts.length * 100) }
function onJobs(D) {
  const P = D.profile || {}, fs = onList(P.fields), rs = onList(P.roles).map(x => x.toLowerCase()), M = MATCH || { fields: [] };
  if (!fs.length && !rs.length) return null;
  const words = [...new Set(rs.concat(M.fields.filter(f => fs.includes(f.s)).flatMap(f => f.j.map(j => j.t.toLowerCase()))))].filter(w => w.length > 2);
  const out = [], seen = new Set();
  for (const p of URG || []) { const hay = [p.title, ...(p.positions || [])].join(' ').toLowerCase(); if (words.some(w => hay.includes(w) || w.split(' ').some(x => x.length > 3 && hay.includes(x)))) out.push({ t: p.title, l: p.place || (p.meta && p.meta.loc) || 'Kigali', u: '/j/' + encodeURIComponent(p.id), urg: 1 }) }
  const fit = t => rs.some(r => t.toLowerCase().includes(r) || r.includes(t.toLowerCase()));   // the jobs they named come first, then the rest of their fields
  const mine = M.fields.filter(f => fs.includes(f.s) || f.j.some(j => fit(j.t))).flatMap(f => f.j).filter(j => !seen.has(j.id) && seen.add(j.id)).sort((a, b) => fit(b.t) - fit(a.t));
  for (const j of mine) out.push({ t: j.t, l: j.l || 'Kigali', u: '/jobs/' + j.id + '/' });
  return out.slice(0, 8);
}
function onCards(D) {
  const n = onComplete(D), jobs = onJobs(D);
  const comp = `<section class="ac-card on-comp"><div class="on-ring" style="--p:${n}"><b>${n}%</b></div><div><h2>${n >= 100 ? onT('compDone') : onT('comp', { n })}</h2>${n < 100 ? `<button class="btn btn-p" data-on="open">${onT('compGo')}</button>` : `<button class="ac-link" data-on="open">${onT('edit')}</button>`}</div></section>`;
  const list = jobs === null ? `<p class="muted">${onT('jfySet')}</p><button class="btn btn-p" data-on="open">${onT('jfyGo')}</button>`
    : jobs.length ? `<ul class="on-jobs">${jobs.map(j => `<li><a href="${esc(j.u)}"><span><b>${esc(j.t)}</b><small>${esc(j.l)}</small></span>${j.urg ? `<em>${onT('urg')}</em>` : ''}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a></li>`).join('')}</ul><p class="ac-sw"><a class="ac-link" href="/jobs/">${onT('all')}</a> · <button class="ac-link" data-on="open">${onT('edit')}</button></p>`
    : `<p class="muted">${onT('jfyNone')}</p><p class="ac-sw"><a class="ac-link" href="/jobs/">${onT('all')}</a> · <button class="ac-link" data-on="open">${onT('edit')}</button></p>`;
  return `<section class="ac-card on-jfy"><h2>${onT('jfy')}</h2>${jobs && jobs.length ? `<p class="muted">${onT('jfyP')}</p>` : ''}${list}</section>${comp}`;
}
function onWire(box) {
  box.addEventListener('click', async e => {
    const c = e.target.closest('.on-chip'); if (c) { const g = c.closest('.on-chips'), max = +g.dataset.onMax, name = g.dataset.onName; let sel = onList(ON.d[name]); const v = c.dataset.onV;
      if (max === 1) sel = sel[0] === v ? [] : [v]; else if (sel.includes(v)) sel = sel.filter(x => x !== v); else { if (sel.length >= max) { g.classList.remove('ac-shake'); void g.offsetWidth; g.classList.add('ac-shake'); buzz([8, 30, 8]); return } sel.push(v) }
      ON.d[name] = sel.join(', '); if (name === 'fields') { const M = MATCH || { fields: [] }, ok = new Set(M.fields.filter(f => sel.includes(f.s)).flatMap(f => f.r.length ? f.r : f.j.map(j => j.t))); ON.d.roles = onList(ON.d.roles).filter(r => ok.has(r)).join(', ') }
      $$(`.on-chips[data-on-name="${name}"] .on-chip`, box).forEach(b => b.setAttribute('aria-pressed', String(onList(ON.d[name]).includes(b.dataset.onV)))); buzz(5); return }
    const b = e.target.closest('[data-on]'); if (!b) return; const a = b.dataset.on;
    if (a === 'open') return onStart(0);
    if (a === 'skip') { await onSave(false); AC.v = 'home'; await acLoad(); return }
    if (a === 'back') { ON.st = Math.max(0, ON.st - 1); return acPaint() }
    if (a === 'next') { await onSave(false); ON.st++; acPaint(); const t = box.querySelector('.on-card'); t && t.scrollIntoView({ block: 'start', behavior: 'smooth' }); return }
    if (a === 'fin') { await onSave(true); const g = box.querySelector('.ac-go'); if (g) { g.classList.add('is-done'); buzz(10); await new Promise(r => setTimeout(r, 450)) } AC.v = 'home'; await acLoad(); scrollTo({ top: 0, behavior: 'smooth' }) }
  });
}
function acPaint() { const box = $('[data-acct]'); if (!box || !AC.v) return; box.innerHTML = AC.v === 'home' ? acHome() : AC.v === 'setup' ? acSetup() : AC.v === 'cv' && CVB.d ? cvbView() : AC.v === 'plans' && AC.me ? cpPlansView() : AC.v === 'letter' && AC.me ? clView() : AC.v === 'abroad' && AC.me ? abView() : AC.v === 'prep' && AC.me ? ipView() : acAuth(); if (AC.v === 'letter') clPreview(); if (AC.method !== 'email') acfDraftLoad(box); box.classList.toggle('is-home', AC.v === 'home' || AC.v === 'cv'); const f = box.querySelector('form input:not([type=hidden])'); if (AC.v !== 'home' && f && !AC.focused) { AC.focused = 1 } }
async function acLoad() { try { AC.me = await acApi('me'); if (!['cv', 'setup', 'plans', 'letter', 'abroad', 'prep'].includes(AC.v)) AC.v = 'home'; acCache({ name: AC.me.user.name, phone: AC.me.user.phone, email: (AC.me.profile || {}).email || '', cv: !!AC.me.user.cv }) } catch (e) { AC.v = AC.v && AC.v !== 'home' ? AC.v : 'login'; if (e.status === 401) acCache(null) } acPaint() }
function initAccount(root = document) {
  const box = $('[data-acct]', root); if (!box || box.dataset.on) return; box.dataset.on = 1; acReact(box); onWire(box);
  fetch('/api/account/cfg').then(r => r.json()).then(c => { AC.cfg = c; if (AC.v && !AC.busy && !box.querySelector('input:focus') && !box.querySelector('input[name=password]')?.value && ['login','signup','forgot'].includes(AC.v)) acPaint() }).catch(() => {});
  Promise.all([matchData(), loadUrgent()]).then(() => { if (AC.v === 'home') acPaint() });
  acLoad().then(() => { const g = new URLSearchParams(location.search).get('g'); if (!g) return; history.replaceState(null, '', '/account/'); if (g === 'new' && AC.v === 'home') onStart(0); else if (g === 'linked' && AC.v === 'home') { AC.ok = onT('glinked'); acPaint() } });
  box.addEventListener('click', async e => {
    if (AC.busy && e.target.closest('[data-method],[data-ac]')) return;
    const method = e.target.closest('[data-method]');
    if (method) {
      if (method.getAttribute('aria-pressed') === 'true') return;
      AC.method = method.dataset.method; AC.err = AC.ok = '';
      acPaint(); box.querySelector('[data-method="'+AC.method+'"]').focus({preventScroll:true}); return;
    }
    const gs = e.target.closest('[data-ac-g][data-soon]'); if (gs) { if (AC.cfg?.google) { acPaint(); return } const n = gs.parentElement.querySelector('[data-ac-gsoon]'); if (n) n.hidden = false; buzz(6); return }
    const b = e.target.closest('[data-ac]'); if (!b) return; const a = b.dataset.ac; AC.err = ''; AC.ok = '';
    if (a === 'email-again' && AC.v === 'mailcode') {
      b.disabled = true;
      try { await acApi('email/request',{email:AC.address,purpose:AC.purpose}); acWait(60) }
      catch (x) { b.disabled = false; box.querySelector('.ac-err').textContent = x.message }
      return;
    }
    if (['login', 'signup', 'forgot'].includes(a)) { AC.v = a; return acPaint() }
    if (a === 'home') { AC.v = 'home'; CVB.msg = ''; CP.msg = ''; CP.sheet = null; return acPaint() }
    if (['plans', 'letter', 'abroad', 'prep'].includes(a)) { if (a !== 'plans') CP.msg = ''; AC.v = a; CL.msg = ''; acPaint(); window.scrollTo({ top: 0, behavior: 'smooth' }); if (a === 'letter') clMain().then(d => { clD = d }); return }
    if (a === 'resend') { if (AC.until > Date.now()) return; try { const r = await acApi('resend', { phone: AC.phone, why: AC.v === 'reset' ? 'reset' : 'signup' }); if (r.sent !== false) AC.ok = acT('resent'); acWait(r.wait || 60) } catch (x) { AC.err = x.message } acPaint(); const o = box.querySelector('[data-otp-i]'); o && o.focus(); return }
    if (a === 'logout') { await acApi('logout', {}).catch(() => {}); acCache(null); AC.me = null; AC.v = 'login'; return acPaint() }
  });
  box.addEventListener('change', async e => {
    if (!e.target.matches('[data-ac-cv]') || !e.target.files[0]) return; const fd = new FormData(); fd.append('cv', e.target.files[0]);
    try { await acApi('cv', fd); await acLoad(); buzz(10) } catch (x) { AC.err = x.message; acPaint() }
  });
  box.addEventListener('submit', async e => {
    const f = e.target.closest('[data-acf]'); if (!f) return; e.preventDefault(); const k = f.dataset.acf, d = Object.fromEntries(new FormData(f));
    if (f.elements.remember) { d.remember = f.elements.remember.checked; AC.remember = d.remember }
    if (AC.busy) return;
    if (AC.method === 'email' && ['login','signup','forgot','mailcode'].includes(k)) {
      const verify = k === 'mailcode', button = f.querySelector('.ac-go'), error = f.querySelector('.ac-err');
      if (!f.reportValidity()) return;
      if (!verify) AC.address = d.email.trim();
      const purpose = verify ? AC.purpose : k === 'signup' ? 'signup' : 'reset';
      error.textContent = ''; AC.busy = k; button.disabled = true; button.setAttribute('aria-busy','true');
      button.classList.add('is-busy');
      try {
        await acApi('email/' + (verify ? 'verify' : k === 'login' ? 'login' : 'request'),
          {...d, email:AC.address, purpose, remember:AC.remember !== false});
        if (verify || k === 'login') { KEEP.del('acf:signup'); location.replace(meHome()); return }
        AC.v = 'mailcode'; AC.purpose = purpose; AC.err = ''; AC.busy = false; acWait(60); acPaint();
        box.querySelector('[name=code]').focus();
      } catch (x) { error.textContent = x.message }
      finally { AC.busy = false; button.disabled = false; button.classList.remove('is-busy'); button.removeAttribute('aria-busy') }
      return;
    }
    if (k === 'unlock') { const c = String(d.code || '').replace(/\D/g, ''); AC.lockErr = ''; if (c.length !== 4) { AC.lockErr = acT('lockL'); acPaint(); return acShake(box) }
      try { const r = await fetch('/api/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: AC.me.user.phone, code: c }) }), j = await r.json().catch(() => ({}));
        if (!r.ok) AC.lockErr = j.error || 'Try again in a minute.'; else if (!(j.list || []).length) AC.lockErr = acT('lockNone'); else { AC.unlocked = j.list; buzz(10) } } catch (x) { AC.lockErr = 'You seem to be offline.' }
      acPaint(); if (AC.lockErr) acShake(box); return }
    if (d.name !== undefined && f.closest('.ac-pane,.ac-auth')) { AC.name = d.name; AC.email = d.email || '' }
    if (d.phone) AC.phone = d.phone;
    if (['login', 'signup', 'forgot', 'verify', 'reset'].includes(k)) { AC.ok = ''; $$('.ac-f2.is-bad,.ac-otp.is-bad', f).forEach(x => x.classList.remove('is-bad')); if (!acCheck(f)) { const eb = f.querySelector('.ac-err'); if (eb) eb.outerHTML = acErr(); else f.querySelector('.ac-go').insertAdjacentHTML('beforebegin', acErr()); return acShake(box) } }
    AC.err = ''; AC.ok = ''; AC.busy = k; acPaint();
    const done = async () => { const g = box.querySelector('.ac-go.is-busy'); if (g) { g.classList.remove('is-busy'); g.classList.add('is-done'); buzz(10); await new Promise(r => setTimeout(r, 520)) } };
    try {
      if (k === 'login' || k === 'signup') { const r = await acApi(k, d); await done(); if (k === 'signup') KEEP.del('acf:signup'); try { if (d.remember !== false && d.phone) localStorage.setItem('ej-lastph', d.phone); else localStorage.removeItem('ej-lastph') } catch (x) {} if (r.verify) { AC.phone = r.phone; AC.via = r.via || 'sms'; AC.to = r.to || ''; AC.v = 'verify'; acWait(60) } else { AC.name = ''; AC.email = ''; AC.busy = false; return location.replace(meHome(k === 'signup' ? 'today' : '')) } }
      else if (k === 'verify') { await acApi('verify', { phone: AC.phone, code: d.code, remember: AC.remember !== false }); await done(); AC.name = ''; AC.busy = false; return location.replace(meHome()) }
      else if (k === 'forgot') { AC.email = d.email || ''; const r = await acApi('forgot', { phone: AC.phone, email: AC.email }); await done(); AC.phone = r.phone; AC.via = r.via || 'sms'; AC.to = r.to || ''; AC.v = 'reset'; AC.office = r.office ? { mail: !!r.mail } : null; if (!r.office || r.mail) acWait(60) }
      else if (k === 'reset') { await acApi('verify', { phone: AC.phone, code: d.code, password: d.password }); await done(); AC.busy = false; return location.replace(meHome()) }
      else if (k === 'profile') { await acApi('profile', d); KEEP.del('acf:profile'); await acLoad(); AC.ok = acT('saved') }
      else if (k === 'addphone') { await acApi('phone', { phone: d.phone }); AC.busy = false; AC.me = await acApi('me'); ON.st = 0; AC.v = 'setup' }
      else if (k === 'delete') { await acApi('delete', d); acCache(null); AC.me = null; AC.v = 'signup' }
      buzz(10);
    } catch (x) { AC.err = x.message === 'Failed to fetch' ? 'You seem to be offline.' : x.message }
    AC.busy = false; acPaint(); if (AC.err) { acShake(box); const o = box.querySelector('[data-otp-i]'); if (o && (AC.v === 'verify' || AC.v === 'reset')) o.focus() } else if (AC.v === 'verify' || AC.v === 'reset') { const o = box.querySelector('[data-otp-i]'); o && o.focus() }
  });
}
// signed in: pressing Apply fills the form from the account and its CV (only empty boxes; nothing is ever overwritten).
// What can't come from the account (ID number, photos, date of birth…) stays for the person to add.
const AF_T = { en: { h: 'Filled from your account', p: 'Check it, then add what’s missing.', n: n => n + ' answers added' }, fr: { h: 'Rempli depuis votre compte', p: 'Vérifiez, puis ajoutez ce qui manque.', n: n => n + ' réponses ajoutées' }, rw: { h: 'Byujujwe hakoreshejwe konti yawe', p: 'Bigenzure, hanyuma wongereho ibibura.', n: n => 'Ibisubizo ' + n + ' byongewemo' } };
let afMe = null, afT = 0;
async function afAccount() {
  if (afMe && Date.now() - afT < 60e3) return afMe;
  let c = null; try { c = JSON.parse(localStorage.getItem('ej-acct') || 'null') } catch (x) {} if (!c) return null;   // only ask the server when this phone has signed in before
  try { const r = await fetch('/api/account/me', { credentials: 'same-origin' }); if (!r.ok) { if (r.status === 401) acCache(null); return null } afMe = await r.json(); afT = Date.now(); return afMe } catch (e) { return null }
}
function afFacts(D) {
  const u = D.user || {}, P = D.profile || {}, C = P.cvd || {}, xs = (C.experience || []).filter(x => x && (x.role || x.org)), es = (C.education || []).filter(x => x && (x.title || x.school));
  const [first, ...rest] = String(u.name || C.name || '').trim().split(/\s+/);
  const level = (() => { const t = [P.edu, ...es.map(e => e.title)].join(' ').toLowerCase();
    if (/master|msc|mba|phd/.test(t)) return 'master'; if (/bachelor|degree|licen|\bdeg\b|a0/.test(t)) return 'bachelor'; if (/diploma|\bdip\b|a1/.test(t)) return 'diploma'; if (/tvet|certificate|vocational/.test(t)) return 'tvet';
    if (/a.?level|s6|\bsec\b|secondary/.test(t)) return 'alevel'; if (/o.?level|s3/.test(t)) return 'olevel'; if (/primary|\bpri\b|p6/.test(t)) return 'primary'; return '' })();
  const ym = v => { const m = String(v || '').match(/(\d{4})(?:[-/.](\d{1,2}))?/); return m ? m[1] + '-' + String(m[2] || '01').padStart(2, '0') : '' };
  return { first: first || '', last: rest.join(' '), name: u.name || C.name || '', phone: u.phone || C.phone || '', email: P.email || C.email || '', district: ({ gasabo: 'Gasabo', kicukiro: 'Kicukiro', nyarugenge: 'Nyarugenge', other: '' }[P.district] ?? P.district) || C.location || '', about: C.summary || P.about || '', skills: (C.skills || []).join(', ') || P.skills || '',
    level, school: (es[0] && es[0].school) || '', jobs: xs.slice(0, 3).map(x => ({ at: x.org || '', role: x.role || '', from: ym(x.from), to: /now|present|today|ubu/i.test(x.to || '') ? '' : ym(x.to), now: !x.to || /now|present|today|ubu/i.test(x.to) })),
    noexp: P.exp === 'none' && !xs.length, exp: P.exp || '', start: P.start || '' };
}
function afBanner(host, n) {
  if (!host || !n) return; const T = AF_T[lang] || AF_T.en; let b = $('.af-note', host);
  if (!b) { b = document.createElement('div'); b.className = 'af-note'; b.setAttribute('role', 'status'); host.prepend(b) }
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/></svg><span><b>${T.h}</b> · ${T.n(n)}. ${T.p}</span>`;
  buzz([4, 40, 6]);
}
// the urgent form (3 steps)
async function afUrgent() {
  const D = await afAccount(); if (!D) return; const f = $('[data-ua-form]'); if (!f || !$('#ua').classList.contains('on')) return; const A = afFacts(D); let n = 0;
  const put = (name, v) => { const el = f.querySelector(`[name="${name}"]`); if (!el || !v || el.value) return; if (el.tagName === 'SELECT') { const o = [...el.options].find(o => o.value && (o.value === v || o.text === v)); if (!o) return; el.value = o.value } else el.value = v; el.classList.add('af-on'); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); n++ };
  put('name', A.name); put('phone', A.phone); put('email', A.email); put('lives', A.district); put('about', A.about || A.skills);
  put('education', { primary: 'Primary', olevel: 'Secondary', alevel: 'Secondary', tvet: 'TVET or diploma', diploma: 'TVET or diploma', bachelor: 'Bachelor’s degree', master: 'Bachelor’s degree' }[A.level] || '');
  put('experience', A.noexp ? 'None yet' : { y1: 'Less than 1 year', y3: '1–2 years', y4: 'More than 5 years' }[A.exp] || '');
  if (A.jobs[0]) put('lastJob', A.jobs[0].at);
  put('start', { now: 'Today', w2: 'Next week' }[A.start] || '');
  afBanner($('.ua-in', $('#ua')) || f, n);
}
// the open-jobs form (4 chapters): it keeps its answers in OA.v, so the answers go there and the chapter is drawn again
async function afOpen() {
  const D = await afAccount(); if (!D || !OA) return; const A = afFacts(D), v = OA.v; let n = 0;
  const put = (k, val) => { if (!val || (v[k] && String(v[k]).trim())) return; v[k] = val; n++ };
  put('first', A.first); put('last', A.last); put('phone', A.phone.replace(/^0/, '').replace(/\s+/g, ' ')); put('email', A.email); put('edu', A.level); put('school', A.school);
  if ((RWGEO || []).some(p => p.d.some(d => d.n === A.district))) put('live_d', A.district);
  const blank = !(v.exp || []).some(x => x && (x.at || x.role));
  if (blank && A.jobs.length) { v.exp = A.jobs.map(x => ({ ...x })); v.noexp = false; n += A.jobs.length } else if (blank && A.noexp && !v.noexp) { v.noexp = true; n++ }
  OA.filled = n; oaRender();
}
// ---------- CV maker (in My account): the same 7 templates our office uses; the finished CV becomes the account CV ----------
const CVB_T = {
  en: { h: 'Make my CV', p: 'Fill it in once. Pick a look. Download it as a PDF, and it goes with every application you send while signed in.', make: 'Make my CV', edit: 'Edit my CV', look: 'Look', colour: 'Colour', you: 'You', title: 'Job title, e.g. Waiter', loc: 'Where you live', sum: 'About you (2–3 sentences)', exp: 'Work experience', role: 'Role', org: 'Company or place', place: 'Town', from: 'From (e.g. 2022)', to: 'To (or “Now”)', what: 'What you did (one thing per line)', edu: 'Education', school: 'School', dip: 'Diploma or course', skills: 'Skills (separate with commas)', langs: 'Languages', lang: 'Language', level: 'Level', certs: 'Certificates (one per line)', refs: 'References', rname: 'Name', rrole: 'Role and company', rphone: 'Phone', add: '+ Add', rm: 'Remove', save: 'Save and use as my CV', pdf: 'Download PDF', busy: 'Making your PDF…', done: 'Saved. This CV now goes with your applications.', back: '‹ My account', prev: 'Preview' },
  fr: { h: 'Créer mon CV', p: 'Remplissez-le une fois. Choisissez un style. Téléchargez-le en PDF ; il accompagne chaque candidature envoyée en étant connecté.', make: 'Créer mon CV', edit: 'Modifier mon CV', look: 'Style', colour: 'Couleur', you: 'Vous', title: 'Métier, ex. Serveur', loc: 'Où vous habitez', sum: 'À propos de vous (2–3 phrases)', exp: 'Expérience', role: 'Poste', org: 'Entreprise ou lieu', place: 'Ville', from: 'Début (ex. 2022)', to: 'Fin (ou « Aujourd’hui »)', what: 'Ce que vous faisiez (une chose par ligne)', edu: 'Formation', school: 'École', dip: 'Diplôme ou formation', skills: 'Compétences (séparées par des virgules)', langs: 'Langues', lang: 'Langue', level: 'Niveau', certs: 'Certificats (un par ligne)', refs: 'Références', rname: 'Nom', rrole: 'Poste et entreprise', rphone: 'Téléphone', add: '+ Ajouter', rm: 'Retirer', save: 'Enregistrer comme mon CV', pdf: 'Télécharger le PDF', busy: 'Création du PDF…', done: 'Enregistré. Ce CV accompagne maintenant vos candidatures.', back: '‹ Mon compte', prev: 'Aperçu' },
  rw: { h: 'Kora CV yanjye', p: 'Yuzuze rimwe. Hitamo uko isa. Yikuremo nka PDF, kandi ijyana n’ubusabe bwose wohereje winjiye.', make: 'Kora CV yanjye', edit: 'Hindura CV yanjye', look: 'Uko isa', colour: 'Ibara', you: 'Wowe', title: 'Umwuga, urugero: Umuseriveri', loc: 'Aho utuye', sum: 'Ibikwerekeye (interuro 2–3)', exp: 'Uburambe mu kazi', role: 'Umwanya', org: 'Ikigo cyangwa aho wakoze', place: 'Umujyi', from: 'Kuva (urugero 2022)', to: 'Kugeza (cyangwa “Ubu”)', what: 'Ibyo wakoraga (kimwe ku murongo)', edu: 'Amashuri', school: 'Ishuri', dip: 'Impamyabumenyi cyangwa amahugurwa', skills: 'Ubumenyi (tandukanya na koma)', langs: 'Indimi', lang: 'Ururimi', level: 'Urwego', certs: 'Impamyabushobozi (imwe ku murongo)', refs: 'Abagutangaho ubuhamya', rname: 'Izina', rrole: 'Umwanya n’ikigo', rphone: 'Telefoni', add: '+ Ongeraho', rm: 'Kuramo', save: 'Bika uyikoreshe nka CV yanjye', pdf: 'Kuramo PDF', busy: 'Turimo gukora PDF…', done: 'Byabitswe. Iyi CV ijyana n’ubusabe bwawe.', back: '‹ Konti yanjye', prev: 'Uko izasa' } };
const cbT = k => (CVB_T[lang] || CVB_T.en)[k] || CVB_T.en[k];
const CVB = { d: null, tpl: 'horizon', fin: 'starlight', busy: false, msg: '' };
const CVB_LV = ['Native', 'Fluent', 'Very good', 'Good', 'Basic'];
let cvbEng = null; const cvbEngine = () => cvbEng || (cvbEng = new Promise((ok, no) => { if (window.EJCV) return ok(window.EJCV); const s = document.createElement('script'); s.src = '/cv/engine.js?v=2'; s.onload = () => ok(window.EJCV); s.onerror = () => { cvbEng = null; no(new Error('The CV templates could not load. Check your connection.')) }; document.head.append(s) }));
let cvbFont = null; async function cvbFontData() { if (cvbFont) return cvbFont; const b = await (await fetch('/cv/font.woff2')).blob(); return cvbFont = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b) }) }
async function cvbStart(hub, o = {}) {
  const D = AC.me, P = D.profile || {}, u = D.user;
  if (hub && P.hubcv) P.cvd = P.hubcv.d, P.cvt = P.hubcv.tpl, P.cvf = P.hubcv.fin;
  // which CV: one you saved (open it again for free), or a new one (it takes a place in your plan when you download or send it)
  const fr0 = o.fresh && KEEP.get('cvbfresh'), frId = fr0 && KEEP.get('cvb:' + fr0.id) ? fr0.id : '';
  CVB.id = o.id || (o.fresh ? (frId || 'c' + Math.random().toString(36).slice(2, 10)) : (P.cvd ? 'legacy' : 'c' + Math.random().toString(36).slice(2, 10))); CVB.kind = 'std';
  if (o.fresh && !frId) KEEP.set('cvbfresh', { id: CVB.id });
  if (o.id) { try { const c = await acApi('cvget?id=' + encodeURIComponent(o.id)); P.cvd = c.d; P.cvt = c.tpl; P.cvf = c.fin; CVB.kind = c.kind || 'std' } catch (e) {} }
  CVB.d = P.cvd ? JSON.parse(JSON.stringify(P.cvd)) : { name: u.name, title: P.want || '', phone: u.phone, email: P.email || '', location: P.district || '', summary: P.about || '', photo: '',
    experience: [{ role: '', org: '', place: '', from: '', to: '', about: '', points: [] }], education: [{ title: '', school: '', from: '', to: '' }], skills: String(P.skills || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 14),
    languages: [{ name: 'Kinyarwanda', level: 'Native' }, { name: 'English', level: 'Good' }], certificates: [], references: [] };
  ['experience', 'education', 'skills', 'languages', 'certificates', 'references'].forEach(k => { if (!Array.isArray(CVB.d[k])) CVB.d[k] = [] });
  CVB.tpl = P.cvt || 'horizon'; CVB.fin = P.cvf || 'starlight'; CVB.kept = false;
  { const dr = KEEP.get('cvb:' + CVB.id); if (dr && dr.d) { CVB.d = dr.d; CVB.tpl = dr.tpl || CVB.tpl; CVB.fin = dr.fin || CVB.fin; CVB.kind = dr.kind || CVB.kind; CVB.kept = true } }
  ['experience', 'education', 'skills', 'languages', 'certificates', 'references'].forEach(k => { if (!Array.isArray(CVB.d[k])) CVB.d[k] = [] });
  CVB.msg = CVB.kept ? '✓ ' + kpT('cvKept') : ''; AC.v = 'cv'; acPaint(); window.scrollTo({ top: 0, behavior: 'smooth' }); cvbEngine().then(() => { if (AC.v === 'cv') acPaint(); cvbPreview() }).catch(e => { CVB.msg = e.message; acPaint() });
}
const cbIn = (path, label, v, x = '') => `<label class="ac-f"><span>${label}</span><input data-cvb="${path}" value="${esc(v || '')}" ${x}></label>`;
const cbTa = (path, label, v, rows = 3) => `<label class="ac-f ac-wide"><span>${label}</span><textarea data-cvb="${path}" rows="${rows}">${esc(v || '')}</textarea></label>`;
function cvbView() {
  const d = CVB.d, E = window.EJCV, sec = (k, h, body, addable) => `<section class="cb-sec"><div class="cb-sh"><h3>${h}</h3>${addable ? `<button type="button" class="ac-link" data-cvb-add="${k}">${cbT('add')}</button>` : ''}</div>${body}</section>`;
  const rm = (k, i) => `<button type="button" class="ac-link cb-rm" data-cvb-rm="${k}|${i}">${cbT('rm')}</button>`;
  const S = cpS(), own = (S.ids || []).includes(CVB.id), canGet = own || S.left > 0, had = own ? KLV[(S.kinds || {})[CVB.id] || 'std'] : 0, lk = k => k !== 'std' && KLV[k] > S.lv && KLV[k] > had;
  return `<button class="ac-link cb-back" data-ac="home">${cbT('back')}</button><header class="cb-head"><div><h1>${cbT('h')}</h1><p class="muted">${cbT('p')}</p></div></header>
  <div class="cb-kinds" role="radiogroup">${['std', 'abroad', 'global'].map(k => `<button type="button" class="cb-kind ${CVB.kind === k ? 'on' : ''} ${lk(k) ? 'locked' : ''}" data-cvb-kind="${k}" aria-pressed="${CVB.kind === k}"><b>${lk(k) ? '🔒 ' : ''}${cpT('k_' + k)}</b>${k === 'std' ? '' : `<small>${cpT(k === 'abroad' ? 'withP' : 'withD')}</small>`}</button>`).join('')}</div>
  <div class="cb-grid"><div class="cb-form">
    ${E && CVB.kind !== 'global' ? `<section class="cb-sec"><h3>${cbT('look')}</h3><div class="cb-chips">${Object.entries(E.NAMES).map(([k, n]) => `<button type="button" class="cb-chip ${CVB.tpl === k ? 'on' : ''}" data-cvb-tpl="${k}">${esc(n)}</button>`).join('')}</div>
      <h3 class="cb-h2">${cbT('colour')}</h3><div class="cb-chips">${Object.entries(E.FINISHES).map(([k, f]) => `<button type="button" class="cb-sw ${CVB.fin === k ? 'on' : ''}" data-cvb-fin="${k}" style="--c:${f.acc}" aria-label="${esc(f.name)}"><i></i>${esc(f.name)}</button>`).join('')}</div></section>` : ''}
    ${sec('', cbT('you'), `<div class="cb-two">${cbIn('name', acT('name'), d.name, 'maxlength="60"')}${cbIn('title', cbT('title'), d.title, 'maxlength="60"')}${cbIn('phone', acT('phone'), d.phone, 'maxlength="30"')}${cbIn('email', acT('email'), d.email, 'maxlength="80" type="email"')}${cbIn('location', cbT('loc'), d.location, 'maxlength="60"')}${cbTa('summary', cbT('sum'), d.summary)}</div>`)}
    ${sec('experience', cbT('exp'), d.experience.map((e, i) => `<div class="cb-item"><div class="cb-two">${cbIn(`experience.${i}.role`, cbT('role'), e.role)}${cbIn(`experience.${i}.org`, cbT('org'), e.org)}${cbIn(`experience.${i}.place`, cbT('place'), e.place)}<div class="cb-two">${cbIn(`experience.${i}.from`, cbT('from'), e.from, 'maxlength="12"')}${cbIn(`experience.${i}.to`, cbT('to'), e.to, 'maxlength="12"')}</div>${cbTa(`experience.${i}.points`, cbT('what'), (e.points || []).join('\n'))}</div>${rm('experience', i)}</div>`).join(''), d.experience.length < 4)}
    ${sec('education', cbT('edu'), d.education.map((e, i) => `<div class="cb-item"><div class="cb-two">${cbIn(`education.${i}.title`, cbT('dip'), e.title)}${cbIn(`education.${i}.school`, cbT('school'), e.school)}${cbIn(`education.${i}.from`, cbT('from'), e.from, 'maxlength="12"')}${cbIn(`education.${i}.to`, cbT('to'), e.to, 'maxlength="12"')}</div>${rm('education', i)}</div>`).join(''), d.education.length < 3)}
    ${sec('', cbT('skills').split(' (')[0], `<label class="ac-f"><span>${cbT('skills')}</span><input data-cvb="skills" value="${esc(d.skills.join(', '))}"></label>`)}
    ${sec('languages', cbT('langs'), d.languages.map((l, i) => `<div class="cb-lang">${cbIn(`languages.${i}.name`, cbT('lang'), l.name)}<label class="ac-f"><span>${cbT('level')}</span><select data-cvb="languages.${i}.level">${CVB_LV.map(x => `<option ${l.level === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>${rm('languages', i)}</div>`).join(''), d.languages.length < 5)}
    ${sec('', cbT('certs').split(' (')[0], cbTa('certificates', cbT('certs'), d.certificates.join('\n'), 2))}
    ${sec('references', cbT('refs'), d.references.map((r, i) => `<div class="cb-item"><div class="cb-two">${cbIn(`references.${i}.name`, cbT('rname'), r.name)}${cbIn(`references.${i}.role`, cbT('rrole'), r.role)}${cbIn(`references.${i}.phone`, cbT('rphone'), r.phone)}</div>${rm('references', i)}</div>`).join(''), d.references.length < 3)}
  </div><aside class="cb-side"><div class="cb-pv ${canGet ? '' : 'is-prev'}" ${canGet ? '' : `data-prev="${cpT('prev')}"`}><iframe data-cvb-frame title="${cbT('prev')}" sandbox="allow-same-origin" tabindex="-1"></iframe></div>
    <div class="cb-act"><button class="btn btn-p" data-cvb-save ${CVB.busy ? 'disabled' : ''}>${CVB.busy ? cbT('busy') : cbT('save')}</button><button class="btn btn-g" data-cvb-pdf ${CVB.busy ? 'disabled' : ''}>${cbT('pdf')}</button></div>
    ${CVB.msg ? `<p class="${CVB.ok ? 'ac-ok' : 'ac-err'}" role="status">${esc(CVB.msg)}</p>` : ''}</aside></div>`;
}
const cvbClean = () => { const d = JSON.parse(JSON.stringify(CVB.d)); d.experience = d.experience.filter(e => e.role || e.org); d.education = d.education.filter(e => e.title || e.school); d.languages = d.languages.filter(l => l.name); d.references = d.references.filter(r => r.name); d.experience.forEach(e => { e.about = ''; e.points = (e.points || []).filter(Boolean).slice(0, 5) }); return d };
let cvbT0 = null; function cvbPreview() { clearTimeout(cvbT0); cvbT0 = setTimeout(async () => { const fr = $('[data-cvb-frame]'); if (!fr || !window.EJCV) return; fr.srcdoc = cvbHtml(await cvbFontData()); const pv = fr.parentElement; pv.style.setProperty('--s', pv.clientWidth / 794) }, 180) }
addEventListener('resize', () => { const pv = $('.cb-pv'); if (pv) pv.style.setProperty('--s', pv.clientWidth / 794) });
function cvbSet(path, v) { const ks = path.split('.'); let o = CVB.d; while (ks.length > 1) o = o[ks.shift()]; const k = ks[0];
  if (k === 'skills' && o === CVB.d) o.skills = v.split(',').map(x => x.trim()).filter(Boolean).slice(0, 14); else if (k === 'certificates' && o === CVB.d) o.certificates = v.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 6); else if (k === 'points') o.points = v.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 5); else o[k] = v.slice(0, 600) }
const cvbHtml = font => CVB.kind === 'global' ? cvGlobalHtml(cvbClean(), (window.EJCV.FINISHES[CVB.fin] || { acc: '#5B489D' }).acc) : window.EJCV.renderCV(CVB.kind === 'abroad' ? cvAbroad(cvbClean()) : cvbClean(), CVB.tpl, CVB.fin, font);
async function cvbPdf(html0) {
  if (!html0) await cvbEngine(); const font = html0 ? '' : await cvbFontData(), html = html0 || cvbHtml(font);
  const doc = new DOMParser().parseFromString(html, 'text/html'), css = [...doc.querySelectorAll('style')].map(s => s.textContent).join('\n'), body = new XMLSerializer().serializeToString(doc.body).replace(/^<body[^>]*>|<\/body>$/g, '');
  const W = 794, H = 1123, S = 3, ff = (css.match(/@font-face\{[^}]*\}/) || [''])[0];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * S}" height="${H * S}" viewBox="0 0 ${W} ${H}"><defs><style>${ff}</style></defs><foreignObject width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" class="cvr"><style>${css}</style>${body}</div></foreignObject></svg>`;
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); let im = new Image(); im.src = src; await im.decode(); await new Promise(r => setTimeout(r, 450)); im = new Image(); im.src = src; await im.decode();
  const c = document.createElement('canvas'); c.width = W * S; c.height = H * S; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  const jpg = new Uint8Array(await (await new Promise(ok => c.toBlob(ok, 'image/jpeg', .9))).arrayBuffer()), w = c.width, h = c.height;
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0; const put = p => { const b = typeof p == 'string' ? enc.encode(p) : p; parts.push(b); len += b.length };
  const obj = (n, s) => { offs[n] = len; put(`${n} 0 obj\n`); s.forEach(put); put('\nendobj\n') }; const PW = 595.28, PH = 841.89, cs = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'); obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']); obj(2, ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
  obj(3, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`]);
  obj(4, [`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg, '\nendstream']);
  obj(5, [`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`]); const xr = len; put(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(n => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R /Info << /Producer (Elite Jobs Rwanda CV maker) >> >>\nstartxref\n${xr}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
const cvbName = () => (String(CVB.d.name || 'CV').replace(/[\\/:*?"<>|]/g, '').trim() || 'CV') + ' CV.pdf';
document.addEventListener('input', e => { const p = e.target.dataset && e.target.dataset.cvb; if (!p || !CVB.d) return; cvbSet(p, e.target.value); cvbPreview() });
document.addEventListener('change', e => { const p = e.target.dataset && e.target.dataset.cvb; if (!p || !CVB.d || e.target.tagName !== 'SELECT') return; cvbSet(p, e.target.value); cvbPreview() });
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-cvb-add],[data-cvb-rm],[data-cvb-tpl],[data-cvb-fin],[data-cvb-save],[data-cvb-pdf],[data-cvb-open],[data-cvb-hub]'); if (!t || !$('[data-acct]')) return;
  if (t.dataset.cvbOpen != null) return cvbStart();
  if (t.dataset.cvbHub != null) return cvbStart(true);
  const d = CVB.d; if (!d) return;
  if (t.dataset.cvbAdd) { const k = t.dataset.cvbAdd; d[k].push({ experience: { role: '', org: '', place: '', from: '', to: '', about: '', points: [] }, education: { title: '', school: '', from: '', to: '' }, languages: { name: '', level: 'Good' }, references: { name: '', role: '', phone: '' } }[k]); acPaint(); return cvbPreview() }
  if (t.dataset.cvbRm) { const [k, i] = t.dataset.cvbRm.split('|'); d[k].splice(+i, 1); acPaint(); return cvbPreview() }
  if (t.dataset.cvbTpl) { CVB.tpl = t.dataset.cvbTpl; acPaint(); return cvbPreview() }
  if (t.dataset.cvbFin) { CVB.fin = t.dataset.cvbFin; acPaint(); return cvbPreview() }
  const save = t.dataset.cvbSave != null; CVB.busy = true; CVB.msg = ''; acPaint(); cvbPreview();
  try {
    try { await acApi('cvslot', { id: CVB.id, kind: CVB.kind }) }
    catch (x) { if (x.status !== 402) throw x; CVB.busy = false; await cpRefresh(); CP.msg = cpS().ended ? cpT('usedUp') : CVB.kind !== 'std' && cpS().left ? cpT('needLv', { p: CVB.kind === 'abroad' ? 'Platinum' : 'Diamond' }) : cpT('needPlan'); AC.v = 'plans'; acPaint(); window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    const pdf = CVB.kind === 'global' ? txtPdf(cvGlobalBlocks(cvbClean())) : await cvbPdf();
    if (save) { await acApi('cvdata', { id: CVB.id, kind: CVB.kind, d: cvbClean(), tpl: CVB.tpl, fin: CVB.fin }); const fd = new FormData(); fd.append('cv', new File([pdf], cvbName(), { type: 'application/pdf' })); await acApi('cv', fd);
      AC.me = await acApi('me'); acCache({ name: AC.me.user.name, phone: AC.me.user.phone, email: (AC.me.profile || {}).email || '', cv: !!AC.me.user.cv }); cvbDraftDone(); CVB.ok = true; CVB.msg = cbT('done') }
    else { const u = URL.createObjectURL(pdf), a = document.createElement('a'); a.href = u; a.download = cvbName(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); CVB.msg = ''; try { await acApi('cvdata', { id: CVB.id, kind: CVB.kind, d: cvbClean(), tpl: CVB.tpl, fin: CVB.fin, main: false }); cvbDraftDone() } catch (e) {} await cpRefresh() }
    buzz(10);
  } catch (x) { CVB.ok = false; CVB.msg = x.message }
  CVB.busy = false; acPaint(); cvbPreview();
});
// ---------------- CV plans: Silver · Platinum · Diamond ----------------
// Pay on the website only, signed in, with the PIN on your own phone (the website never sees the PIN). Paying again adds to what is left.
// A plan ends when its CVs are used (cover letters last until their own number is used). The server decides everything; this only shows it.
const CP_T = {
  en: { h: 'Choose your CV plan', p: 'Make your CV with the same designs our office uses. Pay once — every CV in your plan is yours to download, edit and send with your applications.', tryB: 'Try it free.', tryP: 'Fill it in and see your CV before you pay. You pay only to download and send it.',
    cvs: '{n} CVs', lets: '{n} cover letters', plusP: 'everything in Silver, plus', plusD: 'everything in Platinum, plus', s1: 'All 7 of our CV designs, every colour', s2: 'Download as PDF, edit as often as you like', s3: 'Sent with every application you make here',
    p1: 'Work-abroad CV — the format employers outside Rwanda expect', p2: 'Work-abroad checklist: passport, criminal record, contract, staying safe', d1: 'Global standard CV and letter — real text that hiring software anywhere can read', d2: 'Interview prep for every job you apply to',
    choose: 'Choose {p}', about: 'about {r} RWF', most: 'Most complete', note: 'Prices are in US dollars. You pay in Rwandan francs at today’s rate, shown before you pay. A plan ends when its CVs are used. Paying again adds to what you have left.',
    payH: 'Pay for {p}', to: 'To ELITEJOBSRWANDA LTD', num: 'Pay with this number', nets: 'MTN MoMo or Airtel Money', pay: 'Pay {r} RWF', off: 'Paying on the website opens very soon. You can try the CV maker free now.', cancel: 'Not now',
    waitB: 'Check your phone.', waitP: 'Type your mobile money PIN to approve {r} RWF. Your plan opens the moment the payment goes through.', safe: 'You type your PIN only on your phone. Elite Jobs never sees it.',
    failH: 'The payment didn’t go through', failP: 'Nothing was taken. Check you have enough money on this number, then try again.', again: 'Try again', okH: '{p} is on', okP: 'You have {c} CVs and {l} cover letters ready.', okGo: 'Make my CV', paid: 'Paid {r} RWF · ELITEJOBSRWANDA LTD',
    card: 'CV plan', none: 'No plan yet', noneP: 'Try the CV maker free. Choose a plan to download your CVs and send them with your applications.', plans: 'See the plans', make: 'Make a new CV', left: '{n} of {t} CVs left', letLeft: '{n} cover letters left',
    ended: 'Your {p} plan is used up', endedP: 'Your CVs stay yours to open and download. Pay again to make new ones — what you pay is added.', payAgain: 'Pay again', more: 'Add more', mine: 'My CVs', open: 'Open', main: 'Sent with applications',
    letter: 'Cover letter', abroad: 'Work abroad', prep: 'Interview prep', withP: 'With Platinum or Diamond', withD: 'With Diamond', back: '← My account',
    k_std: 'Standard', k_abroad: 'Work abroad', k_global: 'Global standard', prev: 'Preview — choose a plan to download', needPlan: 'Choose a plan to download or send this CV.', needLv: 'This kind of CV comes with {p}.', usedUp: 'All the CVs in your plan are used. Pay again to make more.',
    lH: 'Cover letter', lP: 'Type the job and the company. We write the letter from your CV — read it, change what you like, then download it.', lJob: 'Job you are applying for', lCo: 'Company', lMgr: 'Name of the person (optional)', lTown: 'Town of the company',
    lLang: 'Language', lFmt: 'Format', fA: 'Classic', fD: 'Global standard (for abroad)', lWrite: 'Write my letter', lText: 'Your letter — change anything you like', lDl: 'Download PDF', lNeed: 'Make your CV first — the letter uses it.', lNone: 'No cover letters left. Pay again to add more.',
    aH: 'Working abroad: your checklist', aP: 'What to prepare before you accept a job outside Rwanda. Tick each one as you go — your ticks stay on this phone.', src: 'Sources',
    soon: 'Coming soon', soonP: 'Silver, Platinum and Diamond CV plans open very soon. You will pay with MTN MoMo or Airtel Money, right here.', soonMine: 'Your CVs are still yours — open them below.',
    iH: 'Interview prep', iP: 'Questions employers often ask, with a tip for each. Practise saying your answers out loud.', iNone: 'Apply for a job, or add a job title to your CV, and its questions appear here.', tips: 'On the day', bring: 'What to bring' },
  fr: { h: 'Choisissez votre formule CV', p: 'Créez votre CV avec les modèles de notre bureau. Payez une fois — chaque CV de votre formule est à vous : téléchargez-le, modifiez-le, envoyez-le avec vos candidatures.', tryB: 'Essayez gratuitement.', tryP: 'Remplissez-le et voyez votre CV avant de payer. Vous payez seulement pour le télécharger et l’envoyer.',
    cvs: '{n} CV', lets: '{n} lettres de motivation', plusP: 'tout Silver, plus', plusD: 'tout Platinum, plus', s1: 'Nos 7 modèles de CV, toutes les couleurs', s2: 'En PDF, modifiable autant que vous voulez', s3: 'Envoyé avec chaque candidature faite ici',
    p1: 'CV pour l’étranger — le format attendu hors du Rwanda', p2: 'Liste pour partir travailler : passeport, casier judiciaire, contrat, sécurité', d1: 'CV et lettre au standard international — du vrai texte lisible par les logiciels de recrutement', d2: 'Préparation d’entretien pour chaque poste',
    choose: 'Choisir {p}', about: 'environ {r} RWF', most: 'La plus complète', note: 'Prix en dollars américains. Vous payez en francs rwandais au taux du jour, affiché avant de payer. Une formule se termine quand ses CV sont utilisés. Payer à nouveau s’ajoute à ce qui reste.',
    payH: 'Payer {p}', to: 'À ELITEJOBSRWANDA LTD', num: 'Payer avec ce numéro', nets: 'MTN MoMo ou Airtel Money', pay: 'Payer {r} RWF', off: 'Le paiement sur le site ouvre très bientôt. Vous pouvez essayer le créateur de CV gratuitement.', cancel: 'Pas maintenant',
    waitB: 'Regardez votre téléphone.', waitP: 'Tapez votre code mobile money pour approuver {r} RWF. Votre formule s’ouvre dès que le paiement passe.', safe: 'Vous tapez votre code seulement sur votre téléphone. Elite Jobs ne le voit jamais.',
    failH: 'Le paiement n’est pas passé', failP: 'Rien n’a été prélevé. Vérifiez votre solde sur ce numéro, puis réessayez.', again: 'Réessayer', okH: '{p} est activée', okP: 'Vous avez {c} CV et {l} lettres de motivation.', okGo: 'Créer mon CV', paid: 'Payé {r} RWF · ELITEJOBSRWANDA LTD',
    card: 'Formule CV', none: 'Pas encore de formule', noneP: 'Essayez le créateur de CV gratuitement. Choisissez une formule pour télécharger vos CV et les envoyer.', plans: 'Voir les formules', make: 'Créer un nouveau CV', left: '{n} CV sur {t} restants', letLeft: '{n} lettres restantes',
    ended: 'Votre formule {p} est épuisée', endedP: 'Vos CV restent à vous. Payez à nouveau pour en créer d’autres — ce que vous payez s’ajoute.', payAgain: 'Payer à nouveau', more: 'Ajouter', mine: 'Mes CV', open: 'Ouvrir', main: 'Envoyé avec les candidatures',
    letter: 'Lettre de motivation', abroad: 'Travailler à l’étranger', prep: 'Préparer l’entretien', withP: 'Avec Platinum ou Diamond', withD: 'Avec Diamond', back: '← Mon compte',
    k_std: 'Standard', k_abroad: 'Étranger', k_global: 'Standard international', prev: 'Aperçu — choisissez une formule pour télécharger', needPlan: 'Choisissez une formule pour télécharger ou envoyer ce CV.', needLv: 'Ce type de CV est inclus avec {p}.', usedUp: 'Tous les CV de votre formule sont utilisés. Payez à nouveau pour en créer.',
    lH: 'Lettre de motivation', lP: 'Écrivez le poste et l’entreprise. Nous rédigeons la lettre à partir de votre CV — relisez, changez ce que vous voulez, puis téléchargez.', lJob: 'Poste visé', lCo: 'Entreprise', lMgr: 'Nom de la personne (facultatif)', lTown: 'Ville de l’entreprise',
    lLang: 'Langue', lFmt: 'Format', fA: 'Classique', fD: 'Standard international (étranger)', lWrite: 'Rédiger ma lettre', lText: 'Votre lettre — changez ce que vous voulez', lDl: 'Télécharger le PDF', lNeed: 'Créez d’abord votre CV — la lettre l’utilise.', lNone: 'Plus de lettres. Payez à nouveau pour en ajouter.',
    aH: 'Travailler à l’étranger : votre liste', aP: 'Ce qu’il faut préparer avant d’accepter un emploi hors du Rwanda. Cochez au fur et à mesure — vos coches restent sur ce téléphone.', src: 'Sources',
    soon: 'Bientôt disponible', soonP: 'Les formules CV Silver, Platinum et Diamond ouvrent très bientôt. Vous paierez avec MTN MoMo ou Airtel Money, ici même.', soonMine: 'Vos CV restent à vous — ouvrez-les ci-dessous.',
    iH: 'Préparer l’entretien', iP: 'Les questions fréquentes, avec un conseil pour chacune. Entraînez-vous à répondre à voix haute.', iNone: 'Postulez à un emploi, ou ajoutez un métier à votre CV, et ses questions apparaîtront ici.', tips: 'Le jour J', bring: 'À apporter' },
  rw: { h: 'Hitamo ifatabuguzi rya CV', p: 'Kora CV yawe ukoresheje imiterere ibiro byacu bikoresha. Ishyura rimwe — buri CV iri mu ifatabuguzi ryawe ni iyawe: uyikuramo, uyihindura, uyohereza n’ubusabe bwawe.', tryB: 'Gerageza ku buntu.', tryP: 'Yuzuze urebe CV yawe mbere yo kwishyura. Wishyura gusa iyo uyikuramo cyangwa uyohereza.',
    cvs: 'CV {n}', lets: 'Amabaruwa {n} yo gusaba akazi', plusP: 'ibya Silver byose, wongeyeho', plusD: 'ibya Platinum byose, wongeyeho', s1: 'Imiterere 7 ya CV yacu, amabara yose', s2: 'Uyikuramo nka PDF, uyihindura igihe cyose', s3: 'Ijyana n’ubusabe bwose ukoreye hano',
    p1: 'CV yo gukora mu mahanga — imiterere abakoresha bo hanze y’u Rwanda bategereje', p2: 'Urutonde rwo kujya gukora mu mahanga: pasiporo, icyemezo cy’uko utakatiwe, amasezerano, umutekano', d1: 'CV n’ibaruwa by’urwego mpuzamahanga — inyandiko porogaramu z’abakoresha zisoma', d2: 'Kwitegura ikiganiro kuri buri kazi usabye',
    choose: 'Hitamo {p}', about: 'hafi {r} RWF', most: 'Byuzuye kurusha', note: 'Ibiciro biri mu madolari. Wishyura mu mafaranga y’u Rwanda ku gaciro k’uyu munsi, kerekanwa mbere yo kwishyura. Ifatabuguzi rirangira iyo CV zaryo zikoreshejwe. Kongera kwishyura byiyongera ku byo usigaranye.',
    payH: 'Ishyura {p}', to: 'Kuri ELITEJOBSRWANDA LTD', num: 'Ishyura ukoresheje iyi nimero', nets: 'MTN MoMo cyangwa Airtel Money', pay: 'Ishyura {r} RWF', off: 'Kwishyura kuri uru rubuga biraza vuba. Ushobora kugerageza ku buntu ubu.', cancel: 'Si ubu',
    waitB: 'Reba kuri telefoni yawe.', waitP: 'Andika umubare w’ibanga wa mobile money wemeze {r} RWF. Ifatabuguzi rifunguka ako kanya kwishyura bimaze gukunda.', safe: 'Umubare w’ibanga uwandika kuri telefoni yawe gusa. Elite Jobs ntiwubona na rimwe.',
    failH: 'Kwishyura ntibyakunze', failP: 'Nta mafaranga yavuyeho. Reba ko ufite amafaranga ahagije kuri iyi nimero, wongere ugerageze.', again: 'Ongera ugerageze', okH: '{p} irakora', okP: 'Ufite CV {c} n’amabaruwa {l} byiteguye.', okGo: 'Kora CV yanjye', paid: 'Yishyuwe {r} RWF · ELITEJOBSRWANDA LTD',
    card: 'Ifatabuguzi rya CV', none: 'Nta fatabuguzi', noneP: 'Gerageza gukora CV ku buntu. Hitamo ifatabuguzi kugira ngo ukuremo CV zawe kandi uzohereze.', plans: 'Reba amafatabuguzi', make: 'Kora CV nshya', left: 'CV {n} kuri {t} zisigaye', letLeft: 'Amabaruwa {n} asigaye',
    ended: 'Ifatabuguzi rya {p} ryarangiye', endedP: 'CV zawe zikomeza kuba izawe. Ongera wishyure kugira ngo ukore izindi — ibyo wishyuye byiyongera.', payAgain: 'Ongera wishyure', more: 'Ongeraho', mine: 'CV zanjye', open: 'Fungura', main: 'Ijyana n’ubusabe',
    letter: 'Ibaruwa isaba akazi', abroad: 'Gukora mu mahanga', prep: 'Kwitegura ikiganiro', withP: 'Muri Platinum cyangwa Diamond', withD: 'Muri Diamond', back: '← Konti yanjye',
    k_std: 'Isanzwe', k_abroad: 'Mu mahanga', k_global: 'Mpuzamahanga', prev: 'Igerageza — hitamo ifatabuguzi kugira ngo uyikuremo', needPlan: 'Hitamo ifatabuguzi kugira ngo ukuremo cyangwa wohereze iyi CV.', needLv: 'Ubu bwoko bwa CV buboneka muri {p}.', usedUp: 'CV zose z’ifatabuguzi ryawe zakoreshejwe. Ongera wishyure kugira ngo ukore izindi.',
    lH: 'Ibaruwa isaba akazi', lP: 'Andika akazi n’ikigo. Twandika ibaruwa dukoresheje CV yawe — yisome, uhindure icyo ushaka, hanyuma uyikuremo.', lJob: 'Akazi usaba', lCo: 'Ikigo', lMgr: 'Izina ry’umuntu (si ngombwa)', lTown: 'Umujyi ikigo kirimo',
    lLang: 'Ururimi', lFmt: 'Imiterere', fA: 'Isanzwe', fD: 'Mpuzamahanga (mu mahanga)', lWrite: 'Nyandikira ibaruwa', lText: 'Ibaruwa yawe — hindura icyo ushaka', lDl: 'Kuramo PDF', lNeed: 'Banza ukore CV yawe — ibaruwa irayikoresha.', lNone: 'Nta mabaruwa asigaye. Ongera wishyure.',
    aH: 'Gukora mu mahanga: urutonde rwawe', aP: 'Ibyo gutegura mbere yo kwemera akazi hanze y’u Rwanda. Kanda kuri buri kimwe uko ugenda — ibyo wakanzeho bigumaho kuri iyi telefoni.', src: 'Aho byavuye',
    soon: 'Biraza vuba', soonP: 'Amafatabuguzi ya CV — Silver, Platinum na Diamond — araza vuba. Uzishyura ukoresheje MTN MoMo cyangwa Airtel Money, hano nyine.', soonMine: 'CV zawe ziracyari izawe — zifungure hasi.',
    iH: 'Kwitegura ikiganiro', iP: 'Ibibazo abakoresha bakunze kubaza, n’inama kuri buri kimwe. Itoze gusubiza mu ijwi riranguruye.', iNone: 'Saba akazi, cyangwa wongere izina ry’akazi muri CV yawe, maze ibibazo byako bigaragare hano.', tips: 'Ku munsi w’ikiganiro', bring: 'Ibyo uzazana' }
};
const cpT = (k, o) => { let s = (CP_T[lang] || CP_T.en)[k] || CP_T.en[k] || k; for (const [a, b] of Object.entries(o || {})) s = s.split('{' + a + '}').join(esc(String(b))); return s };
const CPL = { silver: { n: 'Silver', usd: '$1.50', lv: 1 }, platinum: { n: 'Platinum', usd: '$5', lv: 2 }, diamond: { n: 'Diamond', usd: '$10', lv: 3 } };
const CP_GEM = { silver: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12h8"/>', platinum: '<path d="M12 3l8 5v8l-8 5-8-5V8z"/>', diamond: '<path d="M6 4h12l3 5-9 11L3 9z"/><path d="M3 9h18M9 4l3 16 3-16"/>' };
const cpGem = k => `<svg class="cp-gem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${CP_GEM[k]}</svg>`;
const cpS = () => (AC.me && AC.me.cvplan) || { total: 0, used: 0, left: 0, lv: 0, letters: 0, ids: [], cvs: [], prices: null, pay: false };
const cpRwf = k => { const p = cpS().prices; return p && p.plans[k] ? p.plans[k].rwf : 0 };
const cpNum = n => Number(n || 0).toLocaleString('en-US');
const CP = { sheet: null, msg: '' };   // the pay window: { plan, step: 'form' | 'wait' | 'done' | 'fail', id, rwf, err }
async function cpRefresh() { try { AC.me.cvplan = await acApi('cvplan') } catch (e) {} }

// the three plans (the page and the window share it)
function cpPlansView() {
  const card = (k, list, plus) => `<div class="cp-plan cp-${k}"><i class="cp-sheen" aria-hidden="true"></i>${k === 'diamond' ? `<span class="cp-tag">${cpT('most')}</span>` : ''}
    <div class="cp-row"><span class="cp-name">${cpGem(k)}${CPL[k].n}</span><span class="cp-price"><b>${CPL[k].usd}</b>${cpRwf(k) ? `<small>${cpT('about', { r: cpNum(cpRwf(k)) })}</small>` : ''}</span></div>
    <p class="cp-cvs">${cpT('cvs', { n: { silver: 3, platinum: 5, diamond: 10 }[k] })} · ${cpT('lets', { n: { silver: 3, platinum: 5, diamond: 10 }[k] })}${plus ? ` · ${cpT(plus)}` : ''}</p>
    <ul>${list.map(x => `<li>${cpT(x)}</li>`).join('')}</ul><button class="btn cp-btn" type="button" data-cp-pick="${k}">${cpT('choose', { p: CPL[k].n })}</button></div>`;
  return `<button class="ac-link cb-back" data-ac="home">${cpT('back')}</button>
  <div class="cp-wrap"><header class="cp-hd"><h1>${cpT('h')}</h1><p class="muted">${cpT('p')}</p>${cpS().pay ? `<p class="cp-free"><span aria-hidden="true">👀</span><span><b>${cpT('tryB')}</b> ${cpT('tryP')}</span></p>` : `<div class="cp-soon-top"><span class="cp-soon">${cpT('soon')}</span><p>${cpT('soonP')}</p></div>`}${CP.msg ? `<p class="cp-msg" role="status">${esc(CP.msg)}</p>` : ''}</header>
  <div class="cp-gridwrap ${cpS().pay ? '' : 'is-soon'}"><div class="cp-grid" ${cpS().pay ? '' : 'inert aria-hidden="true"'}>${card('silver', ['s1', 's2', 's3'])}${card('platinum', ['p1', 'p2'], 'plusP')}${card('diamond', ['d1', 'd2'], 'plusD')}</div></div><p class="cp-note">${cpT('note')}</p></div>${cpS().pay ? cpSheet() : ''}`;
}
// the pay window: amount, number, PIN on the phone, result
function cpSheet() {
  const s = CP.sheet; if (!s) return ''; const P = CPL[s.plan], r = cpNum(s.rwf || cpRwf(s.plan)), S = cpS();
  let inner;
  if (s.step === 'wait') inner = `<div class="cp-wait" role="status"><i class="cp-ring" aria-hidden="true"></i><div><b>${cpT('waitB')}</b> ${cpT('waitP', { r })}</div></div><p class="cp-safe">🔒 ${cpT('safe')}</p>`;
  else if (s.step === 'done') inner = `<div class="cp-done"><svg class="cp-tick" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="38"/><path d="M26 43.5l11 11 22-24"/></svg><h2>${cpT('okH', { p: P.n })}</h2><p>${cpT('okP', { c: S.left, l: S.letters })}</p>
      <div class="cp-meter" aria-hidden="true">${Array.from({ length: Math.min(10, S.left) }, (_, i) => `<i style="--d:${i * 90}ms"></i>`).join('')}</div><button class="btn btn-p" type="button" data-cp-go>${cpT('okGo')}</button><p class="cp-rc">${cpT('paid', { r })}</p></div>`;
  else if (s.step === 'fail') inner = `<div class="cp-fail"><h2>${cpT('failH')}</h2><p>${esc(s.err || cpT('failP'))}</p><button class="btn btn-p" type="button" data-cp-retry>${cpT('again')}</button></div>`;
  else inner = `<p class="cp-amt"><b>${r} RWF</b><small>= ${P.usd}</small></p><p class="cp-to">${cpT('to')}</p>
      ${S.pay ? `<form data-cp-form novalidate><label class="ac-f"><span>${cpT('num')}</span><span class="cp-tel"><b>+250</b><input name="phone" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="12" value="${esc(acFmt(s.phone || (AC.me && AC.me.user.phone) || ''))}"></span></label>
      <p class="cp-nets">${cpT('nets')}</p>${s.err ? `<p class="ac-err" role="alert">${esc(s.err)}</p>` : ''}<button class="btn btn-p cp-pay" type="submit" ${s.busy ? 'disabled' : ''}>${s.busy ? SPIN : ''}${cpT('pay', { r })}</button></form><p class="cp-safe">🔒 ${cpT('safe')}</p>`
      : `<p class="cp-off" role="status">${cpT('off')}</p>`}`;
  const still = s.shown ? ' still' : ''; s.shown = true;
  return `<div class="cp-dim${still}" data-cp-x></div><div class="cp-sheet${still}" role="dialog" aria-modal="true" aria-labelledby="cp-sh"><i class="cp-grab" aria-hidden="true"></i>
    ${s.step === 'done' || s.step === 'fail' ? '' : `<div class="cp-sh"><h2 id="cp-sh">${cpT('payH', { p: P.n })}</h2><span class="cp-pill cp-${s.plan}">${cpT('cvs', { n: { silver: 3, platinum: 5, diamond: 10 }[s.plan] })}</span></div>`}
    ${inner}${s.step === 'form' ? `<button class="ac-link cp-cancel" type="button" data-cp-x>${cpT('cancel')}</button>` : ''}</div>`;
}
let cpPoll = null;
async function cpPay(phone) {
  const s = CP.sheet; s.busy = true; s.err = ''; s.phone = phone; acPaint();
  try { const r = await acApi('cvpay', { plan: s.plan, phone }); s.id = r.id; s.rwf = r.rwf; s.step = 'wait'; s.busy = false; acPaint(); buzz([6, 30, 6]); cpWatch() }
  catch (x) { s.busy = false; s.err = x.message; acPaint(); buzz([10, 40, 10]) }
}
function cpWatch() {
  clearTimeout(cpPoll); const s = CP.sheet; if (!s || s.step !== 'wait') return; const t0 = s.t0 || (s.t0 = Date.now());
  cpPoll = setTimeout(async () => {
    try { const r = await acApi('cvpay?id=' + encodeURIComponent(s.id));
      if (r.status === 'paid') { await cpRefresh(); s.step = 'done'; buzz([6, 30, 6, 30, 14]); acPaint(); return }
      if (r.status === 'failed') { s.step = 'fail'; s.err = ''; acPaint(); return }
    } catch (e) {}
    if (Date.now() - t0 > 16 * 6e4) { s.step = 'fail'; acPaint(); return }
    cpWatch();
  }, 2500);
}

// the plan card on the account page
function cpCard() {
  const S = cpS(), P = S.plan ? CPL[S.plan] : null, ended = S.ended, lastP = S.last ? CPL[S.last] : null;
  const tools = [['letter', '✉️', 'letter', S.letters > 0, ''], ['abroad', '🌍', 'abroad', S.lv >= 2, 'withP'], ['prep', '🎤', 'prep', S.lv >= 3, 'withD']];
  const list = S.cvs.length ? `<h3 class="cp-h3">${cpT('mine')}</h3><div class="cp-list">${S.cvs.sort((a, b) => b.t - a.t).map(c => `<button type="button" class="cp-cv" data-cvb-id="${esc(c.id)}"><b>${esc(c.title || cpT('k_' + (c.kind || 'std')))}</b><small>${cpT('k_' + (c.kind || 'std'))}${S.main === c.id ? ' · ' + cpT('main') : ''}</small><span>${cpT('open')}</span></button>`).join('')}</div>` : '';
  const head = ended ? `<div class="cp-st cp-ended"><span class="cp-badge cp-${S.last}">${cpGem(S.last)}${lastP.n}</span><b>${cpT('ended', { p: lastP.n })}</b><p class="muted">${cpT('endedP')}${S.letters ? ' ' + cpT('letLeft', { n: S.letters }) + '.' : ''}</p><button class="btn btn-p" type="button" data-ac="plans">${cpT('payAgain')}</button></div>`
    : P ? `<div class="cp-st"><span class="cp-badge cp-${S.plan}">${cpGem(S.plan)}${P.n}</span><b>${cpT('left', { n: S.left, t: S.total })}</b><p class="muted">${cpT('letLeft', { n: S.letters })}</p><div class="cp-bar" aria-hidden="true"><i style="width:${S.total ? 100 * S.left / S.total : 0}%"></i></div></div>`
    : `<div class="cp-st"><b>${cpT('none')}</b><p class="muted">${cpT('noneP')}</p></div>`;
  if (!S.pay) return `<section class="ac-card ac-cvc cp-card is-soon"><h2>${cpT('card')} <span class="cp-soon">${cpT('soon')}</span></h2>
    <div class="cp-soon-box"><div class="cp-soon-blur" aria-hidden="true"><div class="cp-st"><span class="cp-badge cp-platinum">${cpGem('platinum')}Platinum</span><b>${cpT('left', { n: 5, t: 5 })}</b><p class="muted">${cpT('letLeft', { n: 5 })}</p></div><div class="cp-tools">${[['✉️', 'letter'], ['🌍', 'abroad'], ['🎤', 'prep']].map(([ic, k]) => `<span class="cp-tool"><span>${ic}</span><b>${cpT(k)}</b></span>`).join('')}</div></div>
    <p class="cp-soon-msg">${cpT('soonP')}</p></div>${S.cvs.length ? `<p class="muted cp-mini2">${cpT('soonMine')}</p>` + list : ''}</section>`;
  return `<section class="ac-card ac-cvc cp-card ${ended ? 'is-ended' : ''}"><h2>${cpT('card')}</h2>${head}
    <div class="ac-row cp-acts"><button class="btn btn-p cb-open" type="button" data-cvb-new>✨ ${cpT('make')}</button>${ended ? '' : `<button class="btn btn-g" type="button" data-ac="plans">${P ? cpT('more') : cpT('plans')}</button>`}</div>
    <div class="cp-tools">${tools.map(([v, ic, k, ok, lk]) => `<button type="button" class="cp-tool ${ok ? '' : 'locked'} ${ended && !ok ? 'dead' : ''}" data-ac="${ok ? v : 'plans'}"><span aria-hidden="true">${ic}</span><b>${cpT(k)}</b>${ok ? '' : `<small>🔒 ${cpT(lk || 'plans')}</small>`}</button>`).join('')}</div>${list}</section>`;
}

// ---------- a CV made for work abroad, and the global standard CV ----------
const CEFR = { Native: 'native', Fluent: 'C1', 'Very good': 'B2', Good: 'B1', Basic: 'A2' };
function cvAbroad(d) {
  d = JSON.parse(JSON.stringify(d)); const p = String(d.phone || '').replace(/\D/g, '').replace(/^250/, '').replace(/^0/, '');
  if (/^7\d{8}$/.test(p)) d.phone = '+250 ' + p.slice(0, 3) + ' ' + p.slice(3, 6) + ' ' + p.slice(6);
  if (d.location && !/rwanda/i.test(d.location)) d.location += ', Rwanda';
  d.languages = (d.languages || []).map(l => ({ ...l, name: l.name + (CEFR[l.level] ? ' (' + CEFR[l.level] + ')' : '') }));
  if (d.summary && !/abroad|relocat|étranger|mahanga/i.test(d.summary)) d.summary = d.summary.replace(/\s*$/, '') + ' Ready to relocate and work abroad.';
  return d;
}
const cvGlobalHtml = (d, acc) => `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font:12.4px/1.5 Helvetica,Arial,sans-serif;color:#111}.pg{padding:64px 72px}h1{font-size:23px;margin:0}.ct{color:#333;margin:4px 0 18px}h2{font-size:12.5px;letter-spacing:.06em;text-transform:uppercase;border-bottom:1.5px solid ${acc};padding-bottom:3px;margin:18px 0 8px}.r{display:flex;justify-content:space-between;font-weight:700}.s{color:#333}ul{margin:4px 0 8px 18px;padding:0}p{margin:0 0 6px}</style></head><body><div class="pg">${cvGlobalBlocks(d).map(b => b.t === 'h1' ? `<h1>${esc(b.s)}</h1>` : b.t === 'ct' ? `<p class="ct">${esc(b.s)}</p>` : b.t === 'h2' ? `<h2>${esc(b.s)}</h2>` : b.t === 'row' ? `<div class="r"><span>${esc(b.s)}</span><span>${esc(b.r || '')}</span></div>` : b.t === 'sub' ? `<p class="s">${esc(b.s)}</p>` : b.t === 'li' ? `<ul><li>${esc(b.s)}</li></ul>` : `<p>${esc(b.s)}</p>`).join('')}</div></body></html>`;
function cvGlobalBlocks(d) {
  const B = [{ t: 'h1', s: d.name || '' }, { t: 'ct', s: [d.title, d.location, d.phone, d.email].filter(Boolean).join(' | ') }];
  if (d.summary) B.push({ t: 'h2', s: 'Profile' }, { t: 'p', s: d.summary });
  if ((d.experience || []).length) { B.push({ t: 'h2', s: 'Work experience' }); d.experience.forEach(e => { B.push({ t: 'row', s: [e.role, e.org].filter(Boolean).join(', '), r: [e.from, e.to].filter(Boolean).join(' – ') }); if (e.place) B.push({ t: 'sub', s: e.place }); (e.points || []).forEach(x => B.push({ t: 'li', s: x })) }) }
  if ((d.education || []).length) { B.push({ t: 'h2', s: 'Education' }); d.education.forEach(e => B.push({ t: 'row', s: [e.title, e.school].filter(Boolean).join(', '), r: [e.from, e.to].filter(Boolean).join(' – ') })) }
  if ((d.skills || []).length) B.push({ t: 'h2', s: 'Skills' }, { t: 'p', s: d.skills.join(', ') });
  if ((d.languages || []).length) B.push({ t: 'h2', s: 'Languages' }, { t: 'p', s: d.languages.map(l => l.name + (CEFR[l.level] ? ' (' + CEFR[l.level] + ')' : '')).join(', ') });
  if ((d.certificates || []).length) { B.push({ t: 'h2', s: 'Certificates' }); d.certificates.forEach(c => B.push({ t: 'li', s: c })) }
  if ((d.references || []).length) { B.push({ t: 'h2', s: 'References' }); d.references.forEach(r => B.push({ t: 'p', s: [r.name, r.role, r.phone].filter(Boolean).join(', ') })) }
  return B;
}
// a real text PDF (Helvetica): every word can be selected, searched and read by hiring software
const HW = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const WIN = { '’': 146, '‘': 145, '“': 147, '”': 148, '–': 150, '—': 151, '•': 149, '…': 133, '€': 128 };
const pdfCh = c => WIN[c] || (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63);
const pdfW = (s, z, b) => [...s].reduce((a, c) => { const k = pdfCh(c); return a + (k >= 32 && k <= 126 ? HW[k - 32] : 556) }, 0) * z / 1000 * (b ? 1.07 : 1);
function txtPdf(blocks) {
  const PW = 595.28, PH = 841.89, M = 56, MW = PW - 2 * M, pages = []; let ops = [], y = PH - M;
  const esc2 = s => [...s].map(c => { const k = pdfCh(c); return k === 40 || k === 41 || k === 92 ? '\\' + String.fromCharCode(k) : String.fromCharCode(k) }).join('');
  const page = () => { pages.push(ops); ops = []; y = PH - M };
  const line = (s, z, b, x = M) => { if (y < M + z) page(); y -= z * 1.25; ops.push(`BT /${b ? 'F2' : 'F1'} ${z} Tf ${x.toFixed(2)} ${y.toFixed(2)} Td (${esc2(s)}) Tj ET`) };
  const wrap = (s, z, b, w = MW) => { const out = []; let cur = ''; for (const word of String(s).split(/\s+/)) { const t = cur ? cur + ' ' + word : word; if (pdfW(t, z, b) > w && cur) { out.push(cur); cur = word } else cur = t } if (cur) out.push(cur); return out };
  for (const b of blocks) {
    if (b.t === 'gap') { y -= b.z || 8; continue }
    if (b.t === 'h1') { line(b.s, 19, 1); y -= 2; continue }
    if (b.t === 'h2') { y -= 9; if (y < M + 40) page(); line(b.s.toUpperCase(), 10.5, 1); ops.push(`0.2 w ${M} ${(y - 3).toFixed(2)} m ${PW - M} ${(y - 3).toFixed(2)} l S`); y -= 5; continue }
    if (b.t === 'row') { const rw = b.r ? pdfW(b.r, 10.5, 0) : 0; wrap(b.s, 10.5, 1, MW - rw - 12).forEach((l, i) => { line(l, 10.5, 1); if (!i && b.r) ops.push(`BT /F1 10.5 Tf ${(PW - M - rw).toFixed(2)} ${y.toFixed(2)} Td (${esc2(b.r)}) Tj ET`) }); continue }
    if (b.t === 'li') { wrap(b.s, 10.5, 0, MW - 14).forEach((l, i) => { line(l, 10.5, 0, M + 14); if (!i) ops.push(`BT /F1 10.5 Tf ${M + 3} ${y.toFixed(2)} Td (${esc2('•')}) Tj ET`) }); continue }
    if (b.t === 'right') { const z = 10.5; wrap(b.s, z, 0).forEach(l => line(l, z, 0, PW - M - pdfW(l, z, 0))); continue }
    const z = b.t === 'ct' || b.t === 'sub' ? 9.8 : 10.5; wrap(b.s, z, b.t === 'b').forEach(l => line(l, z, b.t === 'b')); if (b.t === 'p') y -= 3;
  }
  page();
  const enc = s => Uint8Array.from([...s].map(c => c.charCodeAt(0) & 255)), parts = [], offs = []; let len = 0; const put = s => { const b = typeof s === 'string' ? enc(s) : s; parts.push(b); len += b.length };
  const obj = (n, s) => { offs[n] = len; put(`${n} 0 obj\n${s}\nendobj\n`) };
  const n = pages.length, kids = pages.map((_, i) => `${5 + i * 2} 0 R`).join(' ');
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'); obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${n} >>`);
  obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  pages.forEach((p, i) => { const cs = p.join('\n'); obj(5 + i * 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`); obj(6 + i * 2, `<< /Length ${enc(cs).length} >>\nstream\n${cs}\nendstream`) });
  const xr = len, N = 5 + n * 2; put(`xref\n0 ${N}\n0000000000 65535 f \n${Array.from({ length: N - 1 }, (_, i) => String(offs[i + 1]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${N} /Root 1 0 R /Info << /Producer (Elite Jobs Rwanda) >> >>\nstartxref\n${xr}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
const cpSave = (blob, name) => { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4) };

// ---------- cover letters: A (classic) for everyone, D (global standard, real text) for abroad ----------
const CL = { f: { job: '', co: '', mgr: '', town: 'Kigali', lang: lang === 'fr' ? 'fr' : 'en', fmt: 'A' }, text: '', busy: false, msg: '' };
async function clMain() { const S = cpS(); if (!S.main) return null; try { return (await acApi('cvget?id=' + encodeURIComponent(S.main))).d } catch (e) { return null } }
function clDraft(d, f) {
  const fr = f.lang === 'fr', job = f.job || (fr ? 'ce poste' : 'this position'), co = f.co || (fr ? 'votre entreprise' : 'your company'), ex = (d.experience || []).filter(e => e.role || e.org), e0 = ex[0] || {};
  const yrs = (() => { const y = ex.map(e => parseInt(String(e.from).match(/\d{4}/) || 0)).filter(Boolean); return y.length ? Math.max(1, new Date().getFullYear() - Math.min(...y)) : 0 })();
  const langs = (d.languages || []).map(l => l.name).filter(Boolean), sk = (d.skills || []).slice(0, 4), pts = (e0.points || []).slice(0, 2);
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (fr ? ' et ' : ' and ') + a[a.length - 1];
  const hi = f.mgr ? (fr ? `Madame, Monsieur ${f.mgr},` : `Dear ${f.mgr},`) : (fr ? 'Madame, Monsieur,' : 'Dear Hiring Manager,');
  const P = [hi];
  P.push(fr ? `Je vous écris pour postuler au poste de ${job} chez ${co}.${yrs ? ` J’ai ${yrs} an${yrs > 1 ? 's' : ''} d’expérience` + (e0.role ? ` comme ${e0.role.toLowerCase()}` : '') + '.' : ''}`
    : `I am writing to apply for the ${job} position at ${co}.${yrs ? ` I have ${yrs} year${yrs > 1 ? 's' : ''} of experience` + (e0.role ? ` working as a ${e0.role.toLowerCase()}` : '') + '.' : ''}`);
  if (e0.role || e0.org) P.push(fr ? `Actuellement${e0.org ? ' chez ' + e0.org : ''}${pts.length ? ', ' + list(pts.map(x => x.replace(/\.$/, '').toLowerCase())) + '.' : ', j’ai appris à travailler avec soin et à bien servir les gens.'}`
    : `${e0.org ? `At ${e0.org}` : 'In my last job'}${pts.length ? ', I ' + list(pts.map(x => x.replace(/\.$/, '').replace(/^I /, '').replace(/^./, c => c.toLowerCase()))) + '.' : ', I learned to work carefully and to look after people well.'}`);
  if (sk.length || langs.length) P.push(fr ? `${sk.length ? 'Mes points forts : ' + list(sk.map(s => s.toLowerCase())) + '. ' : ''}${langs.length ? 'Je parle ' + list(langs) + '.' : ''}`
    : `${sk.length ? 'My strengths are ' + list(sk.map(s => s.toLowerCase())) + '. ' : ''}${langs.length ? 'I speak ' + list(langs) + '.' : ''}`);
  P.push(fr ? 'Je serais heureux·se de mettre cette expérience à votre service. Merci de considérer ma candidature ; je suis disponible pour un entretien à tout moment.'
    : 'I would welcome the chance to bring this experience to your team. Thank you for considering my application. I am available for an interview at any time.');
  P.push(fr ? 'Veuillez agréer mes salutations distinguées,' : 'Yours faithfully,');
  return P.join('\n\n');
}
const clDate = l => new Date().toLocaleDateString(l === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
function clHtmlA(d, f, text, acc) {
  const ps = text.split(/\n{2,}/), sign = ps.pop();
  return `<!doctype html><html><head><meta charset="utf-8"><style>@font-face{font-family:G;src:url(/cv/font.woff2) format("woff2");font-weight:100 900}body{margin:0}.pg{width:794px;height:1123px;padding:70px 80px;box-sizing:border-box;font:13.2px/1.62 G,system-ui,sans-serif;color:#1F1E24}.nm{font-size:34px;font-weight:700;letter-spacing:-.03em}.rl{font-size:14px;color:${acc};font-weight:600;margin-top:2px}.ct{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:11.5px;color:#6B6680;margin-top:10px}hr{border:0;height:2px;background:linear-gradient(90deg,${acc},${acc} 70px,#E3DBCD 70px);margin:22px 0 30px}.mt{display:flex;justify-content:space-between;font-size:12px;color:#4A4650;margin-bottom:22px}.mt b{display:block;color:#1F1E24}.re{font-weight:700;margin:0 0 16px;font-size:13.5px}p{margin:0 0 11px;white-space:pre-wrap}.sg{margin-top:18px}.sg b{display:block;font-size:15px}</style></head><body><div class="pg">
  <div class="nm">${esc(d.name || '')}</div>${d.title ? `<div class="rl">${esc(d.title)}</div>` : ''}<div class="ct">${[d.phone, d.email, d.location].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')}</div><hr>
  <div class="mt"><div><b>${esc(f.mgr || (f.lang === 'fr' ? 'Responsable du recrutement' : 'Hiring Manager'))}</b>${esc(f.co || '')}${f.town ? '<br>' + esc(f.town) : ''}</div><div>${clDate(f.lang)}</div></div>
  ${f.job ? `<p class="re">${esc(f.lang === 'fr' ? 'Candidature au poste de ' + f.job : 'Application for the position of ' + f.job)}</p>` : ''}${ps.map(p => `<p>${esc(p)}</p>`).join('')}<div class="sg">${esc(sign)}<b>${esc(d.name || '')}</b></div></div></body></html>`;
}
function clBlocksD(d, f, text) {
  const ps = text.split(/\n{2,}/), sign = ps.pop();
  return [{ t: 'h1', s: d.name || '' }, { t: 'ct', s: [d.location && !/rwanda/i.test(d.location) ? d.location + ', Rwanda' : d.location, d.phone, d.email].filter(Boolean).join(' | ') }, { t: 'gap', z: 14 },
    { t: 'right', s: clDate(f.lang) }, { t: 'p', s: f.mgr || (f.lang === 'fr' ? 'Responsable du recrutement' : 'Hiring Manager') }, { t: 'p', s: f.co || '' }, ...(f.town ? [{ t: 'p', s: f.town }] : []), { t: 'gap', z: 10 },
    ...(f.job ? [{ t: 'b', s: (f.lang === 'fr' ? 'Objet : candidature au poste de ' : 'Re: Application for the position of ') + f.job }, { t: 'gap', z: 6 }] : []),
    ...ps.map(p => ({ t: 'p', s: p })), { t: 'gap', z: 6 }, { t: 'p', s: sign }, { t: 'gap', z: 18 }, { t: 'p', s: d.name || '' }];
}
function clView() {
  const S = cpS(), f = CL.f, abroadOk = S.lv >= 2;
  return `<button class="ac-link cb-back" data-ac="home">${cpT('back')}</button><header class="cb-head"><div><h1>${cpT('lH')}</h1><p class="muted">${cpT('lP')}</p><p class="cp-mini">${cpT('letLeft', { n: S.letters })}</p></div></header>
  <div class="cb-grid"><form class="cb-form cl-form" data-cl-form novalidate><section class="cb-sec"><div class="cb-two">
    <label class="ac-f"><span>${cpT('lJob')}</span><input name="job" maxlength="60" value="${esc(f.job)}" placeholder="Waiter"></label><label class="ac-f"><span>${cpT('lCo')}</span><input name="co" maxlength="80" value="${esc(f.co)}"></label>
    <label class="ac-f"><span>${cpT('lMgr')}</span><input name="mgr" maxlength="60" value="${esc(f.mgr)}"></label><label class="ac-f"><span>${cpT('lTown')}</span><input name="town" maxlength="40" value="${esc(f.town)}"></label></div>
    <div class="cl-seg"><span>${cpT('lLang')}</span>${[['en', 'English'], ['fr', 'Français']].map(([k, l]) => `<button type="button" class="cb-chip ${f.lang === k ? 'on' : ''}" data-cl-lang="${k}">${l}</button>`).join('')}</div>
    <div class="cl-seg"><span>${cpT('lFmt')}</span><button type="button" class="cb-chip ${f.fmt === 'A' ? 'on' : ''}" data-cl-fmt="A">${cpT('fA')}</button><button type="button" class="cb-chip ${f.fmt === 'D' ? 'on' : ''} ${abroadOk ? '' : 'locked'}" data-cl-fmt="D">${abroadOk ? '' : '🔒 '}${cpT('fD')}</button></div>
    <button class="btn btn-g" type="button" data-cl-write>✨ ${cpT('lWrite')}</button></section>
    <section class="cb-sec"><label class="ac-f ac-wide"><span>${cpT('lText')}</span><textarea name="text" rows="14" data-cl-text>${esc(CL.text)}</textarea></label></section></form>
  <aside class="cb-side"><div class="cb-pv"><iframe data-cl-frame title="${cpT('lH')}" sandbox="allow-same-origin" tabindex="-1"></iframe></div>
    <div class="cb-act"><button class="btn btn-p" type="button" data-cl-dl ${CL.busy || !CL.text ? 'disabled' : ''}>${CL.busy ? SPIN : ''}${cpT('lDl')}</button></div>${CL.msg ? `<p class="ac-err" role="status">${esc(CL.msg)}</p>` : ''}</aside></div>`;
}
let clT0 = null, clD = null;
function clPreview() { clearTimeout(clT0); clT0 = setTimeout(async () => { const fr = $('[data-cl-frame]'); if (!fr) return; const d = clD || {}; fr.srcdoc = CL.f.fmt === 'D' ? cvGlobalLetter(d, CL.f, CL.text) : clHtmlA(d, CL.f, CL.text || ' ', (window.EJCV && EJCV.FINISHES[(cpS().cvs.find(c => c.id === cpS().main) || {}).fin || 'starlight'] || { acc: '#5B489D' }).acc); const pv = fr.parentElement; pv.style.setProperty('--s', pv.clientWidth / 794) }, 160) }
const cvGlobalLetter = (d, f, text) => `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font:12.6px/1.55 Helvetica,Arial,sans-serif;color:#111}.pg{padding:72px 84px}h1{font-size:22px;margin:0}p{margin:0 0 10px;white-space:pre-wrap}.r{text-align:right}</style></head><body><div class="pg">${clBlocksD(d, f, text || ' ').map(b => b.t === 'h1' ? `<h1>${esc(b.s)}</h1>` : b.t === 'gap' ? `<div style="height:${b.z}px"></div>` : b.t === 'right' ? `<p class="r">${esc(b.s)}</p>` : b.t === 'b' ? `<p><b>${esc(b.s)}</b></p>` : `<p>${esc(b.s)}</p>`).join('')}</div></body></html>`;

// ---------- the work-abroad checklist (Platinum and Diamond) ----------
const AB = {
  en: [['Passport', 'Valid for at least 6 months after the day you travel. Apply on IremboGov.'], ['Criminal record certificate', 'Issued by the National Public Prosecution Authority (NPPA). Apply on IremboGov: 1,200 RWF, about 21 days. Many employers abroad ask for it.'], ['Medical check and vaccinations', 'Some countries ask for a medical report or a yellow fever vaccination card. Ask the employer which ones they need.'], ['A written contract before you travel', 'Get it in writing, in a language you understand: the job, the pay, the hours, and who pays the ticket and the housing. Never travel on a promise.'], ['Never pay for a job offer', 'Be careful with anyone who asks you for money to get you a job abroad. Ask for the employer’s full name and address, and check them.'], ['Copies for your family', 'Leave copies of your passport, visa and contract, and the employer’s address and phone number, with someone you trust at home.'], ['Your embassy’s number', 'Write down the phone number of Rwanda’s embassy in the country you go to, and keep it with you.'], ['Keep your own passport', 'Nobody should take your passport from you. If an employer keeps it, that is a warning sign.']],
  fr: [['Passeport', 'Valable au moins 6 mois après la date du voyage. Demandez-le sur IremboGov.'], ['Extrait de casier judiciaire', 'Délivré par l’Autorité nationale de poursuite judiciaire (NPPA). Demande sur IremboGov : 1 200 RWF, environ 21 jours. Beaucoup d’employeurs à l’étranger le demandent.'], ['Visite médicale et vaccins', 'Certains pays demandent un certificat médical ou la carte de vaccination contre la fièvre jaune. Demandez à l’employeur.'], ['Un contrat écrit avant de partir', 'Par écrit, dans une langue que vous comprenez : le poste, le salaire, les horaires, qui paie le billet et le logement. Ne partez jamais sur une promesse.'], ['Ne payez jamais pour une offre d’emploi', 'Méfiez-vous de quiconque vous demande de l’argent pour un emploi à l’étranger. Demandez le nom et l’adresse de l’employeur et vérifiez-les.'], ['Des copies pour votre famille', 'Laissez une copie du passeport, du visa, du contrat et l’adresse de l’employeur à une personne de confiance.'], ['Le numéro de votre ambassade', 'Notez le numéro de l’ambassade du Rwanda dans le pays où vous allez.'], ['Gardez votre passeport', 'Personne ne doit vous prendre votre passeport. Si un employeur le garde, c’est un signal d’alarme.']],
  rw: [['Pasiporo', 'Igomba kuba ifite agaciro nibura amezi 6 nyuma y’umunsi ugenda. Yisabe kuri IremboGov.'], ['Icyemezo cy’uko utakatiwe n’inkiko', 'Gitangwa n’Ubushinjacyaha Bukuru (NPPA). Gisabwa kuri IremboGov: 1,200 RWF, iminsi nka 21. Abakoresha benshi bo mu mahanga barakibaza.'], ['Isuzuma ry’ubuzima n’inkingo', 'Ibihugu bimwe bisaba icyemezo cy’ubuzima cyangwa ikarita y’urukingo rw’umuriro w’umuhondo. Baza umukoresha ibyo akeneye.'], ['Amasezerano yanditse mbere yo kugenda', 'Ayandikwe mu rurimi wumva: akazi, umushahara, amasaha, n’uwishyura itike n’icumbi. Ntukagende ku isezerano ry’umunwa.'], ['Ntukishyure ngo uhabwe akazi', 'Wirinde umuntu wese ugusaba amafaranga ngo akubonere akazi mu mahanga. Saba izina n’aderesi by’umukoresha, ubigenzure.'], ['Kopi zisigarana umuryango', 'Siga kopi za pasiporo, viza n’amasezerano, na aderesi y’umukoresha ku muntu wizera mu rugo.'], ['Nimero ya ambasade', 'Andika nimero ya ambasade y’u Rwanda mu gihugu ugiyemo, uyigendane.'], ['Bika pasiporo yawe', 'Nta muntu ugomba kukwaka pasiporo yawe. Umukoresha uyigumana ni ikimenyetso cyo kwitondera.']]
};
const AB_WARN = { en: 'Rwandans have been trafficked after fake job offers, including to Southeast Asia. If something feels wrong — a job that seems too good, no contract, your passport taken — stop and ask for help before you go.', fr: 'Des Rwandais ont été victimes de traite après de fausses offres d’emploi, notamment vers l’Asie du Sud-Est. Si quelque chose semble anormal — une offre trop belle, pas de contrat, passeport confisqué — arrêtez-vous et demandez de l’aide avant de partir.', rw: 'Hari Abanyarwanda bacurujwe nyuma y’ibinyoma by’akazi, harimo no muri Aziya y’Amajyepfo y’Iburasirazuba. Niba hari ikintu kidasobanutse — akazi keza bikabije, nta masezerano, bakwatse pasiporo — hagarara usabe ubufasha mbere yo kugenda.' };
function abView() {
  let tk = {}; try { tk = JSON.parse(localStorage.getItem('ej-abroad') || '{}') } catch (e) {}
  const L = AB[lang] || AB.en;
  return `<button class="ac-link cb-back" data-ac="home">${cpT('back')}</button><div class="cp-doc"><h1>${cpT('aH')}</h1><p class="muted">${cpT('aP')}</p>
  <ol class="ab-list">${L.map(([h, p], i) => `<li><label class="ab-i ${tk[i] ? 'on' : ''}"><input type="checkbox" data-ab="${i}" ${tk[i] ? 'checked' : ''}><span class="ab-box" aria-hidden="true"></span><span><b>${esc(h)}</b><small>${esc(p)}</small></span></label></li>`).join('')}</ol>
  <p class="ab-warn">⚠️ ${esc(AB_WARN[lang] || AB_WARN.en)}</p>
  <p class="cp-src">${cpT('src')}: <a href="https://support.irembo.gov.rw/en/support/solutions/articles/47001147721-how-to-apply-for-a-criminal-record-certificate" target="_blank" rel="noopener">IremboGov — criminal record certificate</a> · <a href="https://www.newtimes.co.rw/article/26149/news/rwanda/rwanda-steps-up-repatriation-of-citizens-trafficked-to-southeast-asia" target="_blank" rel="noopener">The New Times — trafficking to Southeast Asia</a></p></div>`;
}
// ---------- interview prep (Diamond): the questions for each job they applied to, and the job on their CV ----------
let IP = null;
function ipView() {
  const G = window.EJGUIDE; if (!G) { jvGuide().then(() => { if (AC.v === 'prep') acPaint() }).catch(() => {}); return `<p class="muted">${SPIN}</p>` }
  const S = cpS(), D = AC.me || {}, titles = [...new Set([...(D.apps || []).map(a => a.title || a.pos || '').filter(Boolean), ...S.cvs.map(c => c.title).filter(Boolean)])].slice(0, 12);
  if (!IP || !titles.includes(IP)) IP = titles[0] || '';
  const g = IP ? G.build(IP) : null;
  return `<button class="ac-link cb-back" data-ac="home">${cpT('back')}</button><div class="cp-doc"><h1>${cpT('iH')}</h1><p class="muted">${cpT('iP')}</p>
  ${titles.length ? `<div class="cb-chips">${titles.map(t => `<button type="button" class="cb-chip ${t === IP ? 'on' : ''}" data-ip="${esc(t)}">${esc(t)}</button>`).join('')}</div>
  <ol class="ip-list">${g.interview.map(x => `<li><details><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p></details></li>`).join('')}</ol>
  <div class="ip-two"><section><h3>${cpT('tips')}</h3><ul>${g.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section><section><h3>${cpT('bring')}</h3><ul>${g.bring.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section></div>` : `<p class="cp-empty">${cpT('iNone')}</p>`}</div>`;
}

// ---------- clicks and typing ----------
document.addEventListener('click', async e => {
  if (!$('[data-acct]')) return; const t = e.target;
  const pick = t.closest('[data-cp-pick]'); if (pick && !cpS().pay) return; if (pick) { CP.sheet = { plan: pick.dataset.cpPick, step: 'form' }; buzz(8); acPaint(); setTimeout(() => { const i = $('.cp-sheet input'); i && i.focus({ preventScroll: true }) }, 350); return }
  if (t.closest('[data-cp-x]')) { clearTimeout(cpPoll); CP.sheet = null; acPaint(); return }
  if (t.closest('[data-cp-retry]')) { CP.sheet = { plan: CP.sheet.plan, step: 'form', phone: CP.sheet.phone }; acPaint(); return }
  if (t.closest('[data-cp-go]')) { CP.sheet = null; CP.msg = ''; return cvbStart(false, { fresh: true }) }
  if (t.closest('[data-cvb-new]')) { if (!cpS().pay) return; return cvbStart(false, { fresh: true }) }
  const op = t.closest('[data-cvb-id]'); if (op) return cvbStart(false, { id: op.dataset.cvbId });
  const ck = t.closest('[data-cvb-kind]'); if (ck && CVB.d) { const k = ck.dataset.cvbKind, S = cpS(); if (k !== 'std' && KLV[k] > S.lv && KLV[k] > ((S.ids || []).includes(CVB.id) ? KLV[(S.kinds || {})[CVB.id] || 'std'] : 0)) { CP.msg = cpT('needLv', { p: k === 'abroad' ? 'Platinum' : 'Diamond' }); AC.v = 'plans'; acPaint(); return } CVB.kind = k; acPaint(); return cvbPreview() }
  if (t.closest('[data-cl-write]')) { clRead(); clD = await clMain(); if (!clD) { CL.msg = cpT('lNeed'); return acPaint() } CL.msg = ''; CL.text = clDraft(clD, CL.f); acPaint(); return clPreview() }
  const cl = t.closest('[data-cl-lang],[data-cl-fmt]'); if (cl) { clRead(); if (cl.dataset.clLang) CL.f.lang = cl.dataset.clLang; if (cl.dataset.clFmt) { if (cl.dataset.clFmt === 'D' && cpS().lv < 2) { CP.msg = cpT('needLv', { p: 'Platinum' }); AC.v = 'plans'; return acPaint() } CL.f.fmt = cl.dataset.clFmt } if (cl.dataset.clLang && clD) CL.text = clDraft(clD, CL.f); acPaint(); return clPreview() }
  if (t.closest('[data-cl-dl]')) {
    clRead(); if (!CL.text.trim()) return; CL.busy = true; CL.msg = ''; acPaint();
    try { await acApi('cvletter', { kind: CL.f.fmt === 'D' ? 'global' : 'std' }); const d = clD || await clMain() || {}, name = (String(d.name || 'Cover').replace(/[\\/:*?"<>|]/g, '') + ' cover letter.pdf');
      const pdf = CL.f.fmt === 'D' ? txtPdf(clBlocksD(d, CL.f, CL.text)) : await cvbPdf(clHtmlA(d, CL.f, CL.text, '#5B489D')); cpSave(pdf, name); await cpRefresh(); buzz(10) }
    catch (x) { CL.msg = x.status === 402 ? cpT('lNone') : x.message }
    CL.busy = false; acPaint(); return clPreview();
  }
  const ip = t.closest('[data-ip]'); if (ip) { IP = ip.dataset.ip; acPaint(); return }
});
document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('[data-cp-form]'); if (!f) return; e.preventDefault(); const ph = acNine(f.elements.phone.value); if (!/^7[2389]\d{7}$/.test(ph)) { CP.sheet.err = acT ? (lang === 'fr' ? 'Écrivez un numéro rwandais, comme 0788 123 456.' : lang === 'rw' ? 'Andika nimero yo mu Rwanda, nka 0788 123 456.' : 'Write a Rwandan number, like 0788 123 456.') : ''; return acPaint() } cpPay(ph) });
document.addEventListener('input', e => { if (e.target.closest && e.target.closest('[data-cl-form]')) { clRead(); clPreview() } });
document.addEventListener('change', e => { const a = e.target.dataset && e.target.dataset.ab; if (a === undefined) return; let tk = {}; try { tk = JSON.parse(localStorage.getItem('ej-abroad') || '{}') } catch (x) {} tk[a] = e.target.checked; try { localStorage.setItem('ej-abroad', JSON.stringify(tk)) } catch (x) {} { const l = e.target.closest('.ab-i, .ab-r'); l && l.classList.toggle('on', e.target.checked) } buzz(4); const bx = $('[data-abroad]'); if (bx && e.target.closest('[data-ab-ready]')) abReady(bx) });
function clRead() { const f = $('[data-cl-form]'); if (!f) return; ['job', 'co', 'mgr', 'town'].forEach(k => { CL.f[k] = f.elements[k].value.trim() }); CL.text = f.elements.text.value }
const KLV = { std: 1, abroad: 2, global: 3 };
// ---------------- drafts: nothing a person types is lost ----------------
// Every form keeps what was typed, the step reached, and the photos and files added — only on this phone,
// deleted the moment it is sent (or "Start again" is tapped), and removed by itself after 7 days.
const DRAFT_DAYS = 7, DRAFT_MS = DRAFT_DAYS * 864e5;
const FILES = {
  _db: null,
  open() { if (!this._db) this._db = new Promise((ok, no) => { try { const r = indexedDB.open('ej-drafts', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) } catch (e) { no(e) } }); return this._db },
  async run(mode, fn) { const db = await this.open(); return new Promise((ok, no) => { const t = db.transaction('f', mode), q = fn(t.objectStore('f')); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error) }) },
  put(k, v) { return this.run('readwrite', s => s.put({ t: Date.now(), v }, k)).catch(() => {}) },
  get(k) { return this.run('readonly', s => s.get(k)).then(x => x && Date.now() - x.t < DRAFT_MS ? x.v : null).catch(() => null) },
  del(k) { return this.run('readwrite', s => s.delete(k)).catch(() => {}) },
  drop(prefix, all) { return this.run('readwrite', s => { const r = s.openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return; if ((all && Date.now() - c.value.t > DRAFT_MS) || (prefix && String(c.key).startsWith(prefix + ':'))) c.delete(); c.continue() } }).catch(() => {}) }
};
const KEEP = {
  get(k) { try { const v = JSON.parse(localStorage.getItem('ej-d:' + k) || 'null'); if (v && Date.now() - v.t < DRAFT_MS) return v.d; if (v) localStorage.removeItem('ej-d:' + k) } catch (e) {} return null },
  set(k, d) { try { localStorage.setItem('ej-d:' + k, JSON.stringify({ t: Date.now(), d })) } catch (e) {} },
  del(k) { try { localStorage.removeItem('ej-d:' + k) } catch (e) {} FILES.drop(k) }
};
// old drafts go away by themselves
try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith('ej-d:')) KEEP.get(k.slice(5)) } } catch (e) {}
setTimeout(() => FILES.drop('', true), 4000);
// save a moment after typing stops, and at once when the page is hidden or closed
const keepT = {}, keepFn = {};
const keepSoon = (k, fn, ms = 350) => { clearTimeout(keepT[k]); keepFn[k] = fn; keepT[k] = setTimeout(() => { delete keepFn[k]; fn() }, ms) };
const keepNow = () => { for (const k of Object.keys(keepFn)) { clearTimeout(keepT[k]); try { keepFn[k]() } catch (e) {} delete keepFn[k] } };
addEventListener('pagehide', keepNow); document.addEventListener('visibilitychange', () => { if (document.hidden) keepNow() });
const KP_T = { en: { kept: 'We kept what you typed on this phone.', again: 'Start again', keepMe: 'Keep me signed in on this phone', keepMeP: 'Untick on a shared or café computer.', cvKept: 'We kept your unsaved changes.' },
  fr: { kept: 'Nous avons gardé ce que vous avez écrit sur ce téléphone.', again: 'Recommencer', keepMe: 'Rester connecté sur ce téléphone', keepMeP: 'Décochez sur un ordinateur partagé ou de cybercafé.', cvKept: 'Nous avons gardé vos changements non enregistrés.' },
  rw: { kept: 'Twabitse ibyo wanditse kuri iyi telefoni.', again: 'Tangira bushya', keepMe: 'Guma winjiye kuri iyi telefoni', keepMeP: 'Kuramo akamenyetso kuri mudasobwa isangiwe cyangwa iya cyber.', cvKept: 'Twabitse impinduka utabitse.' } };
const kpT = k => (KP_T[lang] || KP_T.en)[k] || KP_T.en[k];

// ---- the job application form (OA) ----
const oaKey = () => 'oa:' + String((OA && OA.ctx && (OA.ctx.job || OA.ctx.title)) || 'general').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60);
function oaDraft() { if (!OA || OA.done || OA.busy || OA.noKeep) return; try { if ($('#oa form')) oaRead() } catch (e) {} KEEP.set(oaKey(), { v: OA.v, step: OA.step, title: OA.ctx.title }) }
async function oaDraftLoad() {
  const k = oaKey(), dr = KEEP.get(k); if (!dr) return;
  Object.assign(OA.v, dr.v); OA.step = Math.max(0, Math.min(3, dr.step | 0)); OA.kept = true; oaRender();
  const [p0, p1, p2, cv, cert] = await Promise.all([0, 1, 2].map(i => FILES.get(k + ':p' + i)).concat([FILES.get(k + ':cv'), FILES.get(k + ':cert')]));
  if (!OA || oaKey() !== k) return;
  [p0, p1, p2].forEach((p, i) => { if (p && p.blob && !OA.photos[i]) { OA.photos[i] = { blob: p.blob, url: URL.createObjectURL(p.blob) }; OA.checks[i] = p.ck || { ok: true } } });
  if (cv && !OA.cv) OA.cv = cv; if (cert && !OA.cert) OA.cert = cert; oaRender();
}
document.addEventListener('input', e => { if (e.target.closest && e.target.closest('#oa')) keepSoon('oa', oaDraft) });
document.addEventListener('change', e => { if (e.target.closest && e.target.closest('#oa')) keepSoon('oa', oaDraft, 600) });
document.addEventListener('click', e => {
  if (!e.target.closest('[data-oa-fresh]') || !OA) return;
  const c = OA.ctx, k = oaKey(); OA.noKeep = true; clearTimeout(keepT.oa); delete keepFn.oa; buzz(6);
  oaClose(); KEEP.del(k); try { localStorage.removeItem('ej-me2') } catch (x) {} setTimeout(() => openApp(c.kind === 'general' ? '' : c.title, c.kind === 'job' ? undefined : c.kind), 260);
});

// ---- the urgent job form (UA) ----
const uaKey = () => 'ua:' + String((UA.post && UA.post.id) || 'x');
function uaDraft() {
  const f = $('[data-ua-form]'); if (!f || !UA.post || !$('#ua.on')) return; const vals = {};
  for (const el of f.elements) { if (!el.name || el.type === 'file' || el.type === 'password' || el.name === 'website') continue; if (el.type === 'radio') { if (el.checked) vals[el.name] = el.value } else if (el.type === 'checkbox') vals[el.name] = el.checked; else vals[el.name] = el.value }
  KEEP.set(uaKey(), { vals, ch: UA.ch });
}
async function uaDraftLoad() {
  const k = uaKey(), dr = KEEP.get(k), f = $('[data-ua-form]'); if (!dr || !f) return;
  for (const [n, v] of Object.entries(dr.vals || {})) { const els = f.querySelectorAll(`[name="${CSS.escape(n)}"]`); els.forEach(el => { if (el.type === 'radio') el.checked = el.value === v; else if (el.type === 'checkbox') el.checked = !!v; else if (v && !el.value) el.value = v }) }
  if (dr.ch) setChapter(Math.min(2, dr.ch | 0));
  const fs = await Promise.all([0, 1, 2].map(i => FILES.get(k + ':p' + i))), ds = await Promise.all(['cv', 'dip'].map(d => FILES.get(k + ':' + d)));
  if (uaKey() !== k) return;
  fs.forEach((b, n) => { if (b && !UA.files[n]) { UA.files[n] = b; const slot = f.querySelector(`[data-file="${n}"]`); const s = slot && slot.closest('.shot'); if (s) { s.classList.add('has'); $('.shot-img', s).style.backgroundImage = `url(${URL.createObjectURL(b)})` } } });
  ['cv', 'dip'].forEach((d, i) => { const file = ds[i]; if (file && !UA.docs[d]) { UA.docs[d] = file; const box = f.querySelector(`[data-ua-doc="${d}"]`); if (box) { box.classList.add('has'); $('[data-ua-docname]', box).textContent = file.name || 'File' } } });
  const note = $('[data-ua-err]'); if (note && !note.textContent) { note.textContent = '✓ ' + kpT('kept'); note.classList.add('ua-kept'); setTimeout(() => { if (note.textContent.startsWith('✓')) { note.textContent = ''; note.classList.remove('ua-kept') } }, 5000) }
}
document.addEventListener('input', e => { if (e.target.closest && e.target.closest('[data-ua-form]')) keepSoon('ua', uaDraft) });
document.addEventListener('change', async e => {
  const f = e.target.closest && e.target.closest('[data-ua-form]'); if (!f || !UA.post) return; keepSoon('ua', uaDraft, 500);
  const fi = e.target.closest('[data-file]'), di = e.target.closest('[data-ua-docin]');
  if (fi || di) setTimeout(() => { const k = uaKey(); if (fi) { const n = +fi.dataset.file; if (UA.files[n]) FILES.put(k + ':p' + n, UA.files[n]) } if (di) { const d = di.dataset.uaDocin; if (UA.docs[d]) FILES.put(k + ':' + d, UA.docs[d]) } }, 1500);
});

// ---- the CV maker (CVB) ----
function cvbDraft() { if (!CVB.d || !CVB.id) return; KEEP.set('cvb:' + CVB.id, { d: CVB.d, tpl: CVB.tpl, fin: CVB.fin, kind: CVB.kind }) }
function cvbDraftDone() { KEEP.del('cvb:' + CVB.id); const fr = KEEP.get('cvbfresh'); if (fr && fr.id === CVB.id) KEEP.del('cvbfresh'); CVB.kept = false }
document.addEventListener('input', e => { if (e.target.closest && e.target.closest('[data-cvb]') && CVB.d) keepSoon('cvb', cvbDraft) });
document.addEventListener('click', e => { if (CVB.d && e.target.closest && e.target.closest('[data-acct]') && e.target.closest('button') && AC.v === 'cv') keepSoon('cvb', cvbDraft, 500) });

// ---- the cover letter ----
document.addEventListener('input', e => { if (e.target.closest && e.target.closest('[data-cl-form]')) keepSoon('cl', () => KEEP.set('cl', { f: CL.f, text: CL.text })) });
{ const kc = KEEP.get('cl'); if (kc) { Object.assign(CL.f, kc.f || {}); CL.text = kc.text || '' } }

// ---- account forms: name and email while signing up, and the profile before it is saved (never passwords or codes) ----
const ACF_KEEP = { signup: ['name', 'email'], profile: null, addphone: null };
function acfDraftLoad(box) {
  for (const f of box.querySelectorAll('[data-acf]')) {
    const k = f.dataset.acf; if (!(k in ACF_KEEP)) continue; const dr = KEEP.get('acf:' + k); if (!dr) continue;
    for (const el of f.elements) { if (!el.name || /password|code|otp/i.test(el.name + el.type) || (ACF_KEEP[k] && !ACF_KEEP[k].includes(el.name)) || !(el.name in dr)) continue;
      if (el.type === 'checkbox') el.checked = !!dr[el.name]; else if (el.type === 'radio') el.checked = el.value === dr[el.name]; else el.value = dr[el.name] }
  }
}
document.addEventListener('change', e => { if (!e.target.matches || !e.target.matches('[data-ac-keep]')) return; AC.remember = e.target.checked; $$('[data-ac-keep]').forEach(x => x.checked = AC.remember); $$('[data-ac-g]').forEach(a => a.href = '/api/account/google' + (AC.remember ? '' : '?r=0')); buzz(4) });
document.addEventListener('input', e => {
  const f = e.target.closest && e.target.closest('[data-acf]'); if (!f || !(f.dataset.acf in ACF_KEEP)) return; const k = f.dataset.acf;
  keepSoon('acf' + k, () => { const v = {}; for (const el of f.elements) { if (!el.name || /password|code|otp/i.test(el.name + el.type) || (ACF_KEEP[k] && !ACF_KEEP[k].includes(el.name))) continue; if (el.type === 'radio') { if (el.checked) v[el.name] = el.value } else v[el.name] = el.type === 'checkbox' ? el.checked : el.value } KEEP.set('acf:' + k, v) });
});


const acHasCv = () => { try { return !!(JSON.parse(localStorage.getItem('ej-acct') || 'null') || {}).cv } catch (e) { return false } };

// ---------------- "a new urgent job fits you" — a notification banner on phone, tablet and computer ----------------
// It only uses what is on this device or in the person's own account: the jobs they wanted (account profile and CV),
// what they saved, the job pages they opened and what they applied for. Nothing is sent anywhere to decide it.
const NT_T = {
  en: { now: 'now', fit: n => n ? n + ', a new urgent job fits you' : 'A new urgent job fits you', more: n => 'and ' + n + ' more', newN: n => n + ' new urgent job' + (n > 1 ? 's' : '') + ' since your last visit', fy: 'for you', see: 'See it', all: 'See them', close: 'Close', pay: 'From', ends: 'Ends in' },
  fr: { now: 'maintenant', fit: n => n ? n + ', une nouvelle offre urgente vous correspond' : 'Une nouvelle offre urgente vous correspond', more: n => 'et ' + n + ' autre' + (n > 1 ? 's' : ''), newN: n => n + ' nouvelle' + (n > 1 ? 's' : '') + ' offre' + (n > 1 ? 's' : '') + ' urgente' + (n > 1 ? 's' : '') + ' depuis votre dernière visite', fy: 'pour vous', see: 'Voir', all: 'Les voir', close: 'Fermer', pay: 'À partir de', ends: 'Se termine dans' },
  rw: { now: 'ubu', fit: n => n ? n + ', hari akazi kihutirwa gashya kagukwiye' : 'Hari akazi kihutirwa gashya kagukwiye', more: n => 'n’akandi ' + n, newN: n => 'Akazi kihutirwa gashya ' + n + ' kuva uheruka hano', fy: 'bikugenewe', see: 'Kareba', all: 'Bireba', close: 'Funga', pay: 'Guhera', ends: 'Birangira mu' } };
const ntT = () => NT_T[lang] || NT_T.en;
const ntWords = t => String(t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 2 && !/^(and|the|for|with|des|les|job|jobs|work|staff|urgent|need|needed)$/.test(w)).map(ntStem);
const ntStem = w => { w = w.replace(/ress$/, 'er').replace(/s$/, ''); return w.length > 5 ? w.replace(/(woman|man|maid)$/, '') : w };   // waitress = waiter, barmaid = barman
function ntInterests() {
  const out = new Set(), add = t => ntWords(t).forEach(w => out.add(w));
  try { getSaved().forEach(id => add(String(id).replace(/^[a-z]+:/, '').replace(/-/g, ' '))) } catch (e) {}
  try { Object.keys(UA_DONE.get()).forEach(k => add(k.split('|')[1])) } catch (e) {}
  try { (JSON.parse(localStorage.getItem('ej-viewed') || '[]')).forEach(add) } catch (e) {}
  if (afMe) { const P = afMe.profile || {}, C = P.cvd || {}; add(P.roles); add(P.want); add(C.title); (C.experience || []).forEach(x => add(x.role)); String(P.fields || '').split(',').forEach(f => add(f.replace(/-/g, ' '))) }
  return out;
}
function ntRemember() {   // the job pages someone opens tell us what they like
  const m = location.pathname.match(/^\/(?:rw\/|fr\/)?(?:jobs|careers)\/(?:field\/)?([a-z0-9-]+)\/?$/); if (!m) return;
  try { const v = JSON.parse(localStorage.getItem('ej-viewed') || '[]').filter(x => x !== m[1]); v.unshift(m[1].replace(/-/g, ' ')); localStorage.setItem('ej-viewed', JSON.stringify(v.slice(0, 20))) } catch (e) {}
}
let ntDone = false;
async function ntCheck() {
  if (ntDone || !URG || !URG.length) return; ntDone = true;
  let seen = null; try { seen = JSON.parse(localStorage.getItem('ej-useen') || 'null') } catch (e) {}
  const ids = URG.map(p => p.id);
  try { localStorage.setItem('ej-useen', JSON.stringify({ t: Date.now(), ids: [...new Set(ids.concat(seen ? seen.ids : []))].slice(0, 300) })) } catch (e) {}
  if (!seen) return;                                                   // first visit: the urgent section is right there; nothing to announce
  const fresh = URG.filter(p => !seen.ids.includes(p.id) && p.expires > Date.now()); if (!fresh.length) return;
  try { if (localStorage.getItem('ej-acct')) await afAccount() } catch (e) {}
  const like = ntInterests(), fits = fresh.filter(p => ntWords([p.title, ...(p.positions || []), p.meta && p.meta.cat].join(' ')).some(w => like.has(w)));
  const L = ntT(), first = afMe && afMe.user ? String(afMe.user.name).split(' ')[0] : '';
  if (fits.length) ntShow(L.fit(first), fits[0], fits.length - 1, true); else ntShow(L.newN(fresh.length), fresh[0], 0, false);
}
function ntShow(head, p, more, fit) {
  if (!p || $('#ejnote')) return; const L = ntT(), m = p.meta || {}, pic = urgPic(p);
  const pay = m.salMin ? L.pay + ' ' + m.salMin.toLocaleString('en-US') + ' ' + curOf(m) : '', place = (p.kind === 'card' && m.loc) || p.place || '';
  const el = document.createElement('div'); el.id = 'ejnote'; el.className = 'ej-note' + (fit ? ' fit' : ''); el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div class="ejn-top"><img src="/img/logo.svg?v=b2" alt="" width="20" height="20"><b>Elite Jobs</b>${fit ? `<i>· ${L.fy}</i>` : ''}<span>${L.now}</span><button type="button" class="ejn-x" data-ejn-x aria-label="${L.close}">×</button></div>
    <div class="ejn-body"><div><strong>${esc(head)}</strong><p>${esc(ulNice ? ulNice(p.title) : p.title)}${place ? ' · ' + esc(ulNice ? ulNice(place) : place) : ''}${pay ? ' · ' + esc(pay) : ''}</p><small>${L.ends} ${esc(leftTxt(p.expires - Date.now()))}${more > 0 ? ' · ' + esc(L.more(more)) : ''}</small></div>${pic ? `<span class="ejn-pic" style="background-image:url('${String(pic).replace(/'/g, '%27')}')"></span>` : ''}</div>
    <div class="ejn-act"><button type="button" class="btn btn-p" data-ejn-go>${more > 0 && !fit ? L.all : L.see}</button></div>`;
  document.body.append(el); requestAnimationFrame(() => el.classList.add('on')); buzz([8, 60, 8]);
  let y0 = null; const close = () => { el.classList.remove('on'); el.classList.add('off'); setTimeout(() => el.remove(), 450) };
  const t = setTimeout(close, 12000);
  el.addEventListener('click', e => {
    if (e.target.closest('[data-ejn-x]')) { clearTimeout(t); return close() }
    if (e.target.closest('[data-ejn-go]')) { clearTimeout(t); close(); const k = URG.indexOf(p), box = $('[data-urgent]');
      if (box && k >= 0) jvOpen({ kind: 'urgent', post: p }, () => openApply(p)); else location.href = '/j/' + encodeURIComponent(p.id) }
  });
  el.addEventListener('pointerenter', () => clearTimeout(t));
  el.addEventListener('touchstart', e => { y0 = e.touches[0].clientY }, { passive: true });
  el.addEventListener('touchmove', e => { if (y0 !== null && e.touches[0].clientY - y0 < -30) { y0 = null; clearTimeout(t); close() } }, { passive: true });
}
// a shared position link (/p/NAME → /jobs/?pos=NAME) opens that position's page at once
let jvDeepDone = false;
function jvDeep() { if (jvDeepDone) return; jvDeepDone = true; const n = new URLSearchParams(location.search).get('pos'); if (!n || n.length > 80) return; const t = n.trim(); setTimeout(() => { const job = (window.JOBS || []).find(j => j.t.toLowerCase() === t.toLowerCase()); jvOpen({ title: job ? job.t : t, kind: job ? 'job' : 'position', job }, () => openApp(job ? job.t : t, job ? undefined : 'position')) }, 400) }
// ---------------- Abroad: jobs outside Rwanda ----------------
// The same urgent jobs the office posts in the Hub, but with a country other than Rwanda. They show only here,
// open in the same job window and use the same application form.
const ABT = {
  en: { live: n => n === 1 ? '1 job open now' : n + ' jobs open now', in: k => k === 1 ? '' : ' in ' + k + ' countries', all: 'All countries', closes: d => d <= 0 ? 'Closes today' : d === 1 ? 'Closes tomorrow' : 'Closes in ' + d + ' days', apply: 'Apply', atInt: 'Pay agreed at interview', sent: (n, c) => `Thank you, ${n}. Our team has your details and will call you when a job in ${c} opens.`, busy: 'Sending…', fail: 'It didn’t send. Check your connection and try again.', choose: 'Choose a country' },
  fr: { live: n => n === 1 ? '1 offre ouverte' : n + ' offres ouvertes', in: k => k === 1 ? '' : ' dans ' + k + ' pays', all: 'Tous les pays', closes: d => d <= 0 ? 'Ferme aujourd’hui' : d === 1 ? 'Ferme demain' : 'Ferme dans ' + d + ' jours', apply: 'Postuler', atInt: 'Salaire fixé à l’entretien', sent: (n, c) => `Merci, ${n}. Notre équipe a vos coordonnées et vous appellera quand une offre s’ouvre : ${c}.`, busy: 'Envoi…', fail: 'L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez.', choose: 'Choisir un pays' },
  rw: { live: n => n === 1 ? 'Akazi 1 gafunguye' : 'Akazi ' + n + ' gafunguye', in: k => k === 1 ? '' : ' mu bihugu ' + k, all: 'Ibihugu byose', closes: d => d <= 0 ? 'Birangira uyu munsi' : d === 1 ? 'Birangira ejo' : 'Birangira mu minsi ' + d, apply: 'Saba', atInt: 'Umushahara wumvikanwaho mu kiganiro', sent: (n, c) => `Murakoze, ${n}. Ikipe yacu yabonye amakuru yawe; izaguhamagara akazi ko muri ${c} nigafunguka.`, busy: 'Turohereza…', fail: 'Ntibyagiye. Reba interineti yawe wongere ugerageze.', choose: 'Hitamo igihugu' }
};
const abT = () => ABT[lang] || ABT.en;
let abPick = '';
// the route map: Kigali at the bottom, a curve to each country with jobs, a small light flying the first route
function abMap(svg, posts) {
  const C = CT(), K = (C.BY.RW || { ll: [-1.95, 30.06] }).ll, seen = [], live = [];
  posts.forEach(p => { if (!seen.includes(p.country) && C.BY[p.country]) { seen.push(p.country); const c = C.BY[p.country]; live.push({ c, city: ulNice((p.meta && p.meta.loc || p.place || '').split(',')[0].trim()) || c.city }) } });
  const dest = (live.length ? live.slice(0, 7) : ['AE', 'PL', 'CA', 'JP', 'GB'].map(k => ({ c: C.BY[k], ghost: true }))).filter(d => d.c);
  // fit Kigali and every destination into the picture (Kigali low in the middle), so nothing runs under the heading
  const lons = dest.map(d => d.c.ll[1]).concat(K[1]), lats = dest.map(d => d.c.ll[0]).concat(K[0]);
  const w = Math.max(...lons.map(l => Math.abs(l - K[1]))) || 1, h = Math.max(...lats) - K[0] || 1;
  const kx = Math.min(6, 250 / w), ky = Math.min(7, 300 / Math.max(h, 1));
  const xy = ll => [300 + (ll[1] - K[1]) * kx, 360 - (ll[0] - K[0]) * ky], home = xy(K);
  const arc = d => { const [x, y] = xy(d.c.ll), mx = (home[0] + x) / 2, my = (home[1] + y) / 2, len = Math.hypot(x - home[0], y - home[1]);
    return Object.assign({}, d, { x, y, len: Math.round(len * 1.4) + 40, d: `M${home[0].toFixed(1)} ${home[1].toFixed(1)} Q ${(mx - (y - home[1]) * .2).toFixed(1)} ${(my - len * .3).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` }) };
  const A = dest.map(arc), placed = [];
  const label = a => { const right = a.x > 430, lx = a.x + (right ? -9 : 9); let ly = a.y - 9; while (placed.some(q => Math.abs(q[0] - lx) < 90 && Math.abs(q[1] - ly) < 16)) ly += 17; placed.push([lx, ly]);
    return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${right ? 'end' : 'start'}">${esc(a.city)}</text>` };
  svg.innerHTML = `<path class="lat" d="M0 120H600M0 240H600M0 360H600"/>`
    + A.map((a, i) => a.ghost ? `<path class="arc faint" d="${a.d}"/><circle class="dot" cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="2.5" opacity=".5"/>`
      : `<path class="arc" d="${a.d}" style="--l:${a.len};animation-delay:${(i * .22).toFixed(2)}s"/><circle class="dot" cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="4"/>${label(a)}`).join('')
    + (A[0] && !A[0].ghost ? `<circle class="plane" r="3" style="offset-path:path('${A[0].d}')"/>` : '')
    + `<circle class="halo" cx="${home[0]}" cy="${home[1]}" r="13"/><circle class="home" cx="${home[0]}" cy="${home[1]}" r="5.5"/><text x="${home[0] + 15}" y="${home[1] + 5}">Kigali</text>`;
}
const AB_LT = { en: { pay: 'Pay', work: 'Work', ppl: 'People needed', closes: 'Closes', apply: 'Apply', now: 'now', ahead: h => h === 0 ? 'Same time as Kigali' : Math.abs(h) + ' h ' + (h > 0 ? 'ahead of' : 'behind') + ' Kigali', paid: 'Paid in', lang: 'At work', open: n => n ? (n === 1 ? '1 job open' : n + ' jobs open') : 'No job open yet', tell: 'Tell me when', ready: (a, b) => a + ' of ' + b + ' ready' },
  fr: { pay: 'Salaire', work: 'Travail', ppl: 'Personnes', closes: 'Ferme', apply: 'Postuler', now: 'maintenant', ahead: h => h === 0 ? 'Même heure qu’à Kigali' : Math.abs(h) + ' h ' + (h > 0 ? 'd’avance sur' : 'de retard sur') + ' Kigali', paid: 'Payé en', lang: 'Au travail', open: n => n ? (n === 1 ? '1 offre ouverte' : n + ' offres ouvertes') : 'Pas encore d’offre', tell: 'Me prévenir', ready: (a, b) => a + ' sur ' + b + ' prêts' },
  rw: { pay: 'Umushahara', work: 'Akazi', ppl: 'Abakenewe', closes: 'Birangira', apply: 'Saba', now: 'ubu', ahead: h => h === 0 ? 'Isaha imwe n’i Kigali' : 'Amasaha ' + Math.abs(h) + (h > 0 ? ' imbere y’i Kigali' : ' inyuma y’i Kigali'), paid: 'Bishyura mu', lang: 'Ku kazi', open: n => n ? 'Akazi ' + n + ' gafunguye' : 'Nta kazi karafunguka', tell: 'Mbimenyeshe', ready: (a, b) => a + ' kuri ' + b + ' byiteguye' } };
const abL = () => AB_LT[lang] || AB_LT.en;
const PLANE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15.5v-1.6l-8-5V3.6a1.5 1.5 0 0 0-3 0v5.3l-8 5v1.6l8-2.5v5.4l-2 1.5V21l3.5-1 3.5 1v-1.6l-2-1.5V13z" fill="currentColor"/></svg>';
function abRow(p) {
  const T = abT(), L = abL(), m = p.meta || {}, pay = ulPay(p), d = ulDays(p), cn = ctryName(p.country), C = CT().BY[p.country] || {};
  const city = ulNice((m.loc || p.place || '').split(',')[0].trim()) || C.city || cn;
  const money = /\d/.test(pay.b) ? `${esc(pay.b)} <small>${esc(pay.s.replace(/^[^,]*, ?/, ''))}</small>` : esc(T.atInt);
  return `<a class="ab-pass${d <= 3 ? ' soon' : ''}" href="/abroad/?job=${encodeURIComponent(p.id)}" data-ab-job="${esc(p.id)}">
    <span class="ap-main"><span class="ap-top"><span>Elite Jobs Rwanda</span>${d <= 3 ? `<em>${esc(T.closes(d))}</em>` : ''}</span>
      <span class="ap-route"><span class="ap-pt"><b>KGL</b><small>Kigali</small></span><span class="ap-line" aria-hidden="true"><i></i>${PLANE}<i></i></span><span class="ap-pt to"><b><img src="/flags/${p.country.toLowerCase()}.svg" alt="" width="22" height="22">${esc(city)}</b><small>${esc(cn)}</small></span></span>
      <span class="ap-title">${esc(ulNice(p.title))}</span>
      <span class="ap-f"><span><small>${esc(L.pay)}</small><b>${money}</b></span>${m.type ? `<span><small>${esc(L.work)}</small><b>${esc(m.type)}</b></span>` : ''}${m.openings ? `<span><small>${esc(L.ppl)}</small><b>${m.openings}</b></span>` : ''}</span></span>
    <span class="ap-stub"><small>${esc(L.closes)}</small><b>${esc(leftTxt(p.expires - Date.now()))}</b><span class="ap-go">${esc(L.apply)}</span></span></a>`;
}
const tzHours = tz => { try { const n = new Date(), f = z => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: z, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(n).map(x => [x.type, x.value])); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) }; return Math.round((f(tz) - f('Africa/Kigali')) / 36e5 * 2) / 2 } catch (e) { return 0 } };
const tzNow = tz => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(new Date()) } catch (e) { return '' } };
function abDest(box, posts) {
  const L = abL(), C = CT(), have = [...new Set(posts.map(p => p.country))], pick = have.concat(['AE', 'QA', 'SA', 'PL', 'CA', 'DE', 'GB', 'KE'].filter(c => !have.includes(c))).slice(0, Math.max(8, have.length));
  $('[data-ab-dest]', box).innerHTML = pick.map(c => C.BY[c]).filter(Boolean).map(c => { const n = posts.filter(p => p.country === c.code).length, h = tzHours(c.tz);
    return `<button type="button" class="ab-d${n ? ' has' : ''}" data-ab-d="${c.code}"><span class="ad-top"><img src="/flags/${c.code.toLowerCase()}.svg" alt="" width="40" height="40"><span class="ad-clock" data-tz="${esc(c.tz)}">${tzNow(c.tz)}</span></span>
      <b>${esc(ctryName(c.code))}</b><small class="ad-t">${esc(L.ahead(h))}</small>
      <span class="ad-f"><span><small>${esc(L.paid)}</small>${esc(c.cur)}</span><span><small>${esc(L.lang)}</small>${esc(c.lang)}</span></span>
      <span class="ad-n">${esc(L.open(n))}${n ? '' : ' · <u>' + esc(L.tell) + '</u>'}</span></button>` }).join('');
}
function abReady(box) {
  let tk = {}; try { tk = JSON.parse(localStorage.getItem('ej-abroad') || '{}') } catch (e) {}
  const items = AB[lang] || AB.en, done = items.filter((x, i) => tk[i]).length;
  $('[data-ab-ready]', box).innerHTML = items.map(([h, p], i) => `<li><label class="ab-r${tk[i] ? ' on' : ''}"><input type="checkbox" data-ab="${i}" ${tk[i] ? 'checked' : ''}><span class="ab-box" aria-hidden="true"></span><span><b>${esc(h)}</b><small>${esc(p)}</small></span></label></li>`).join('');
  const pg = $('[data-ab-prog]', box); $('i', pg).style.width = (done / items.length * 100) + '%'; $('b', pg).textContent = abL().ready(done, items.length);
}
function abPaint(box) {
  const T = abT(), list = $('[data-ab-list]', box), chips = $('[data-ab-chips]', box), empty = $('[data-ab-empty]', box), live = $('[data-ab-live]', box);
  const posts = ABR.slice().sort((a, b) => a.expires - b.expires), cs = [...new Set(posts.map(p => p.country))];
  if (abPick && !cs.includes(abPick)) abPick = '';
  abMap($('[data-ab-map]', box), posts);
  live.hidden = !posts.length; if (posts.length) $('span', live).textContent = T.live(posts.length) + T.in(cs.length);
  chips.hidden = cs.length < 2;
  chips.innerHTML = `<button type="button" class="ab-chip all" data-ab-c="" aria-pressed="${!abPick}">${esc(T.all)} <b>${posts.length}</b></button>` + cs.map(c => `<button type="button" class="ab-chip" data-ab-c="${c}" aria-pressed="${abPick === c}"><img src="/flags/${c.toLowerCase()}.svg" alt="" width="24" height="24">${esc(ctryName(c))} <b>${posts.filter(p => p.country === c).length}</b></button>`).join('');
  const show = posts.filter(p => !abPick || p.country === abPick);
  list.hidden = !show.length; list.innerHTML = show.map(abRow).join('');
  empty.hidden = !!posts.length;
  abDest(box, posts); abReady(box);
  const w = $('[data-ab-warn]', box); if (w) w.textContent = '⚠️ ' + (AB_WARN[lang] || AB_WARN.en);
  const sel = $('[data-ab-sel]', box); if (sel) { const v = sel.value; sel.innerHTML = `<option value="">${esc(T.choose)}</option>` + CT().LIST.filter(c => c.code !== 'RW').map(c => `<option value="${c.code}">${esc(ctryName(c.code))}</option>`).join(''); sel.value = v }
  clearInterval(abPaint.t); abPaint.t = setInterval(() => { if (!box.isConnected) return clearInterval(abPaint.t); $$('[data-tz]', box).forEach(e => { e.textContent = tzNow(e.dataset.tz) }) }, 20000);
}
async function initAbroad(root) {
  const box = $('[data-abroad]', root); if (!box) return;
  await loadUrgent(true); if (!box.isConnected) return; abPaint(box);
  const want = new URLSearchParams(location.search).get('job');   // a shared link: /j/ID → /abroad/?job=ID
  if (want && !box.__abDone) { box.__abDone = true; const p = ABR.find(x => x.id === want);
    if (p) setTimeout(() => jvOpen({ kind: 'urgent', post: p }, () => openApply(p)), 300); else setTimeout(() => shSay('closed'), 400);
    try { history.replaceState(history.state, '', location.pathname) } catch (e) {} }
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-ab-c]'); if (c) { abPick = c.dataset.abC; buzz(6); const box = $('[data-abroad]'); if (box) vt(() => abPaint(box)); return }
  const sw = e.target.closest('[data-sw]'); if (sw) { const w = sw.closest('[data-ab-sw]'); if (w.dataset.on === sw.dataset.sw) { e.preventDefault(); return } abFly(w, sw.dataset.sw); buzz([5, 40, 14]); abLiquid(w, sw.dataset.sw, w.__fromX); w.__fromX = null; w.dataset.on = sw.dataset.sw; navRipple(sw); w.classList.add('moving'); if (!reduce && !e.metaKey && !e.ctrlKey) { e.preventDefault(); const u = loc(sw.href); fetchPage(u).catch(() => {}); clearTimeout(w.__go); w.__go = setTimeout(() => go(u), 340) } setTimeout(() => w.classList.remove('moving'), 700); buzz([3, 30, 6]) }
  const jump = e.target.closest('a[href^="#ab-"]'); if (jump) { e.preventDefault(); const t = $(jump.getAttribute('href')); if (!t) return; buzz(6);   // land exactly on it, even while pictures and clocks are still loading
    const land = smooth => { const y = t.getBoundingClientRect().top + scrollY - 80; scrollTo({ top: Math.max(0, y), behavior: smooth && !reduce ? 'smooth' : 'auto' }) };
    land(true); [700, 1400].forEach(ms => setTimeout(() => { if (Math.abs(t.getBoundingClientRect().top - 80) > 40) land(false) }, ms));
    try { history.replaceState(history.state, '', location.pathname + jump.getAttribute('href')) } catch (x) {} if (jump.getAttribute('href') === '#ab-ask') setTimeout(() => { const f = $('[data-ab-ask] select'); f && f.focus({ preventScroll: true }) }, 1500); return }
  const dc = e.target.closest('[data-ab-d]'); if (dc) { const k = dc.dataset.abD, box = $('[data-abroad]'); buzz(6);
    if (ABR.some(p => p.country === k)) { abPick = k; vt(() => abPaint(box)); $('#ab-jobs').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }) }
    else { const sel = $('[data-ab-sel]', box); if (sel) sel.value = k; $('#ab-ask').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); setTimeout(() => { const w = $('[data-ab-ask] [name=w]'); w && w.focus({ preventScroll: true }) }, 600) } return }
  const j = e.target.closest('[data-ab-job]'); if (j && !e.metaKey && !e.ctrlKey) { e.preventDefault(); const p = ABR.find(x => x.id === j.dataset.abJob); if (p) { buzz(8); jvOpen({ kind: 'urgent', post: p }, () => openApply(p)) } }
});
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-ab-ask]'); if (!f) return; e.preventDefault();
  const E = f.elements, T = abT(), er = $('[data-ab-err]', f), bt = $('button[type=submit]', f), sp = $('span', bt);
  const miss = [E.c, E.w, E.n, E.p].find(x => !x.value.trim()); if (miss) { miss.focus(); er.textContent = ''; return }
  if (!signedIn()) return needSignIn({ t: 'ask', country: E.c.value, work: E.w.value.trim() });
  if (bt.disabled) return; bt.disabled = true; const was = sp.textContent; sp.textContent = T.busy; er.textContent = '';
  const body = { country: E.c.value, work: E.w.value.trim(), name: E.n.value.trim(), phone: E.p.value.trim(), website: E.website.value, lang };
  fetch('/api/abroad/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json().then(j => ({ ok: r.ok, j }))).then(({ ok, j }) => {
    if (j && j.needAccount) return needSignIn({ t: 'ask', country: body.country, work: body.work });
    if (!ok) throw new Error(j.error || T.fail);
    buzz([4, 40, 4]); f.hidden = true; const s = $('[data-ab-sent]'); s.hidden = false; s.innerHTML = LI_PLANE; s.classList.add('li-on'); const st = document.createElement('span'); st.textContent = T.sent(body.name.split(' ')[0], ctryName(body.country)); s.append(st); liFly(s);
  }).catch(x => { er.textContent = x.message || T.fail }).finally(() => { bt.disabled = false; sp.textContent = was });
});
// ---- living icons: a small plane flies its route and lands on the globe when an Abroad request is sent ----
const LI_PLANE = '<svg class="li-plane" viewBox="0 0 48 48" aria-hidden="true"><g class="li-gl"><circle cx="21" cy="28" r="13"/><ellipse cx="21" cy="28" rx="5.6" ry="13"/><path d="M8.5 24h25M8.5 32h25"/></g><path class="li-arc" pathLength="1" d="M3 17Q16 -2 30.5 18.5"/><path class="li-pl" d="M5 0L-3.5 -4L-1.6 0L-3.5 4Z"/></svg>';
function liFly(host) {
  const svg = $('.li-plane', host), arc = $('.li-arc', svg), pl = $('.li-pl', svg); if (!arc || !pl) return;
  const L = arc.getTotalLength(), at = t => { const p = arc.getPointAtLength(L * t), a = arc.getPointAtLength(Math.max(0, L * t - .6)), b = arc.getPointAtLength(Math.min(L, L * t + .6));
    pl.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 57.2958).toFixed(1)})`); arc.style.strokeDashoffset = (1 - t).toFixed(3) }; // the contrail follows the plane exactly
  if (reduce) { at(1); svg.classList.add('li-done'); return }
  const t0 = performance.now(), D = 900, ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const step = now => { const x = Math.min(1, (now - t0) / D); at(ease(x)); if (x < 1) requestAnimationFrame(step); else { svg.classList.add('li-land'); buzz(6) } };
  at(0); requestAnimationFrame(step);
}
// ---- employer shortlist (private link from the Hub): names and marks only; the employer taps Interview or Not this one ----
function slInit(root) {
  const box = $('[data-shortlist]', root); if (!box) return; const id = location.hash.slice(1);
  const sub = $('[data-sl-sub]', box), list = $('[data-sl-list]', box);
  if (!/^[A-Za-z0-9_-]{24,64}$/.test(id)) { sub.textContent = 'This link is incomplete. Open the full link Elite Jobs Rwanda sent you.'; return; }
  const paint = S => {
    $('[data-sl-title]', box).textContent = S.title ? `Shortlist: ${S.title}` : 'Your shortlist';
    sub.textContent = `${S.employer ? S.employer + ' · ' : ''}${S.people.length} ${S.people.length === 1 ? 'person' : 'people'} · open until ${new Date(S.until).toLocaleDateString()}`;
    list.innerHTML = S.people.map(p => `<article class="sl-p${p.pick ? ' is-' + p.pick.v : ''}"><div><h3>${esc(p.name)}</h3>${p.mark != null ? `<p class="sl-m"><b>${Math.round(p.mark * 10) / 10}</b>/20 at our interview</p>` : ''}<ul>${p.points.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
      <div class="sl-b"><button type="button" class="btn${p.pick && p.pick.v === 'interview' ? '' : ' ghost'}" data-sl-pick="${p.i}|interview">Interview</button><button type="button" class="btn ghost${p.pick && p.pick.v === 'no' ? ' on' : ''}" data-sl-pick="${p.i}|no">Not this one</button></div></article>`).join('');
  };
  const load = () => fetch('/api/shortlist/' + id).then(r => r.json().then(j => { if (!r.ok) throw new Error(j.error || 'This link has ended.'); return j })).then(paint).catch(e => { sub.textContent = e.message; list.innerHTML = '' });
  load();
  list.addEventListener('click', e => { const b = e.target.closest('[data-sl-pick]'); if (!b) return; const [i, v] = b.dataset.slPick.split('|'); buzz(8);
    fetch('/api/shortlist/' + id + '/pick', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ i: +i, pick: v }) }).then(r => { if (!r.ok) throw 0; toast(v === 'interview' ? 'Saved — we’ll arrange the interview' : 'Saved — thank you'); load() }).catch(() => toast('Not saved. Check your connection.', 'info')) });
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tk-copy]'); if (!b) return; const c = b.closest('.tk-card');
  const t = [c.querySelector('h3').textContent, '', c.querySelector('p').textContent, '', 'Requirements:', ...[...c.querySelectorAll('li')].map(l => '• ' + l.textContent)].join('\n');
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { buzz(8); toast('Copied') }).catch(() => toast('Select the text and copy it', 'info')) });
// ---- Training & courses: the list is kept in the Hub; people register from their own account and our team calls them ----
const TR_F = { hospitality: ['Hospitality', 'Kwakira abashyitsi', 'Hôtellerie'], cleaning: ['Cleaning', 'Isuku', 'Nettoyage'], security: ['Security', 'Umutekano', 'Sécurité'], driving: ['Driving', 'Gutwara ibinyabiziga', 'Conduite'], computer: ['Computer skills', 'Mudasobwa', 'Informatique'], office: ['Office & admin', 'Ibiro', 'Bureau'], sales: ['Sales & customer care', 'Gucuruza', 'Vente'], health: ['Health & care', 'Ubuzima', 'Santé'], construction: ['Construction', 'Ubwubatsi', 'Construction'], beauty: ['Beauty & hair', 'Ubwiza', 'Beauté'], languages: ['Languages', 'Indimi', 'Langues'], 'life-skills': ['Work skills', 'Ubumenyi bw’akazi', 'Savoir-être'], other: ['Other', 'Ibindi', 'Autre'] };
const TRT = {
  en: { all: 'All', starts: 'Starts', dur: 'Duration', when: 'Schedule', where: 'Place', seats: n => n === 1 ? '1 place left' : n + ' places left', full: 'Full', soon: 'Opening soon', fee: 'Fee', cert: 'Certificate', learn: 'What you will learn', who: 'Who it is for', session: 'Preferred time', any: 'Any time', note: 'Anything we should know? (optional)', ok: 'Our team may call me about this course.', reg: 'Register', busy: 'Sending…', fail: 'Something went wrong. Please try again.', okNeed: 'Please tick the box so our team can call you.', sent: (n, c) => `You’re registered for ${c}. Our team will call you to confirm your place.`, nsent: 'Thank you. We will call you as soon as a course opens.', close: 'Close', open: 'See the course', share: 'Share', none: 'No course in this field yet.', mine: 'See it in My Elite', date: d => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) },
  fr: { all: 'Tous', starts: 'Début', dur: 'Durée', when: 'Horaire', where: 'Lieu', seats: n => n === 1 ? '1 place restante' : n + ' places restantes', full: 'Complet', soon: 'Bientôt ouvert', fee: 'Frais', cert: 'Certificat', learn: 'Ce que vous apprendrez', who: 'Pour qui', session: 'Moment préféré', any: 'N’importe quand', note: 'Quelque chose à nous dire ? (facultatif)', ok: 'Notre équipe peut m’appeler au sujet de ce cours.', reg: 'S’inscrire', busy: 'Envoi…', fail: 'Une erreur s’est produite. Réessayez.', okNeed: 'Cochez la case pour que notre équipe puisse vous appeler.', sent: (n, c) => `Vous êtes inscrit à ${c}. Notre équipe vous appellera pour confirmer votre place.`, nsent: 'Merci. Nous vous appellerons dès qu’un cours ouvre.', close: 'Fermer', open: 'Voir le cours', share: 'Partager', none: 'Pas encore de cours dans ce domaine.', mine: 'Voir dans My Elite', date: d => new Date(d + 'T00:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) },
  rw: { all: 'Byose', starts: 'Gitangira', dur: 'Igihe kimara', when: 'Amasaha', where: 'Aho kibera', seats: n => 'Hasigaye imyanya ' + n, full: 'Cyuzuye', soon: 'Kizafungura vuba', fee: 'Igiciro', cert: 'Impamyabumenyi', learn: 'Ibyo uziga', who: 'Ni icya nde', session: 'Igihe ukunda', any: 'Igihe icyo ari cyo cyose', note: 'Hari icyo wifuza kutubwira? (si ngombwa)', ok: 'Itsinda ryacu rishobora kumpamagara kuri iri somo.', reg: 'Iyandikishe', busy: 'Biroherezwa…', fail: 'Habaye ikibazo. Ongera ugerageze.', okNeed: 'Emeza ko itsinda ryacu rishobora kuguhamagara.', sent: (n, c) => `Wiyandikishije muri ${c}. Itsinda ryacu rizaguhamagara ryemeze umwanya wawe.`, nsent: 'Murakoze. Tuzaguhamagara isomo rikimara gufungura.', close: 'Funga', open: 'Reba isomo', share: 'Sangiza', none: 'Nta somo riraboneka muri uru rwego.', mine: 'Bireba muri My Elite', date: d => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) }
};
const trT = () => TRT[lang] || TRT.en;
const trF = k => { const f = TR_F[k] || TR_F.other; return lang === 'rw' ? f[1] : lang === 'fr' ? f[2] : f[0] };
let TRC = null, trPick = 'all';
// a course without its own photo shows its field's job photos (the same ones as the rest of the website)
const TR_FP = { hospitality: 'hospitality', cleaning: 'cleaning', security: 'security', driving: 'driving-logistics', computer: 'it-technology', office: 'office-admin', sales: 'sales-marketing', health: 'health-care', construction: 'construction-trades', beauty: 'tourism-beauty-media', languages: 'education-childcare', 'life-skills': 'corporate', other: 'other' };
const trFp = (c, i) => `fp:field:${TR_FP[c.field] || 'other'}:${i}`;
function trCard(c) {
  const T = trT(), state = c.status === 'full' || (c.seats && c.left === 0) ? 'full' : c.status === 'soon' ? 'soon' : 'open';
  const facts = [c.starts && `<span>${esc(T.starts)} · <b>${esc(T.date(c.starts))}</b></span>`, c.duration && `<span>${esc(c.duration)}</span>`, c.place && `<span>${esc(c.place)}</span>`].filter(Boolean).join('');
  const badge = state === 'full' ? `<em class="tr-bd full">${esc(T.full)}</em>` : state === 'soon' ? `<em class="tr-bd soon">${esc(T.soon)}</em>` : c.seats ? `<em class="tr-bd">${esc(T.seats(c.left))}</em>` : '';
  return `<a class="tr-c" href="/training/?c=${encodeURIComponent(c.id)}" data-tr-open="${esc(c.id)}"><span class="tr-ph"><i aria-hidden="true">${esc(c.title.charAt(0))}</i>${c.photo ? `<img src="${esc(c.photo)}" alt="" loading="lazy">` : `<img data-fp="${trFp(c, TRC.indexOf(c))}" alt="" loading="lazy">`}${badge}</span>
    <span class="tr-cb"><small>${esc(trF(c.field))}</small><b>${esc(c.title)}</b><span class="tr-sum">${esc(c.summary)}</span><span class="tr-facts">${facts}</span></span></a>`;
}
function trPaint(box) {
  const T = trT(), grid = $('[data-tr-grid]', box), chips = $('[data-tr-chips]', box), none = $('[data-tr-none]', box);
  const search = $('[data-course-search]', box);
  if (search) search.hidden = !TRC?.length;
  const L = TRC || [], fields = [...new Set(L.map(c => c.field))];
  if (!L.length) { grid.innerHTML = ''; grid.hidden = true; chips.innerHTML = ''; none.hidden = false; $('.tr-h2', box).hidden = true; return }
  none.hidden = true; grid.hidden = false; $('.tr-h2', box).hidden = false;
  if (!fields.includes(trPick)) trPick = 'all';
  chips.innerHTML = fields.length > 1 ? ['all', ...fields].map(k => `<button type="button" class="tr-chip" aria-pressed="${k === trPick}" data-tr-f="${esc(k)}">${esc(k === 'all' ? T.all : trF(k))}</button>`).join('') : '';
  const q = search?.value.trim().toLowerCase() || '';
  const S = L.filter(c => (trPick === 'all' || c.field === trPick) &&
    [c.title,c.place,c.summary,trF(c.field)].join(' ').toLowerCase().includes(q));
  grid.innerHTML = S.length ? S.map(trCard).join('') : `<p class="muted">${esc(T.none)}</p>`;
  ejFpFill(grid);
}
function trSheet(id) {
  const c = (TRC || []).find(x => x.id === id), sh = $('[data-tr-sheet]'); if (!c || !sh) return false;
  const T = trT(), state = c.status === 'full' || (c.seats && c.left === 0) ? 'full' : c.status === 'soon' ? 'soon' : 'open';
  const row = (k, v) => v ? `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>` : '';
  const form = state === 'open' ? `<form class="tr-reg" data-tr-reg data-id="${esc(c.id)}" novalidate>
    ${c.sessions.length ? `<label><span>${esc(T.session)}</span><select name="s"><option value="">${esc(T.any)}</option>${c.sessions.map(x => `<option>${esc(x)}</option>`).join('')}</select></label>` : ''}
    <label><span>${esc(T.note)}</span><textarea name="n" rows="2" maxlength="200"></textarea></label>
    <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
    <label class="tr-ok"><input type="checkbox" name="ok"> <span>${esc(T.ok)}</span></label>
    <p class="tr-err" data-tr-err role="alert"></p><button class="btn btn-p" type="submit"><span>${esc(T.reg)}</span></button></form><div class="tr-sent" data-tr-sent hidden></div>`
    : `<p class="tr-closed">${esc(state === 'full' ? T.full : T.soon)}</p>`;
  $('[data-tr-in]', sh).innerHTML = `<button type="button" class="icon-btn tr-x" data-tr-close aria-label="${esc(T.close)}">✕</button>
    ${c.photo ? `<img class="tr-hero-img" src="${esc(c.photo)}" alt="">` : ''}<small class="tr-f">${esc(trF(c.field))}</small><h2 id="tr-sh">${esc(c.title)}</h2><p class="tr-lead">${esc(c.summary)}</p>
    <div class="tr-share"><a class="btn btn-g" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(c.title + ' — ' + location.origin + '/training/?c=' + c.id)}" data-tr-wa>WhatsApp</a><button type="button" class="btn btn-g" data-tr-share="${esc(c.id)}">${esc(T.share)}</button></div>
    <dl class="tr-dl">${row(T.starts, c.starts && T.date(c.starts))}${row(T.dur, c.duration)}${row(T.when, c.schedule)}${row(T.where, c.place)}${c.seats ? row(state === 'full' ? T.full : '', state === 'full' ? '' : T.seats(c.left)) : ''}${row(T.fee, c.fee)}${row(T.cert, c.cert)}</dl>
    ${c.learn.length ? `<h3>${esc(T.learn)}</h3><ul class="tr-learn">${c.learn.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${c.who ? `<h3>${esc(T.who)}</h3><p>${esc(c.who)}</p>` : ''}${form}`;
  sh.hidden = false; document.documentElement.classList.add('tr-lock'); buzz(6);
  try { history.replaceState(history.state, '', '/training/?c=' + encodeURIComponent(c.id)) } catch (e) {}
  setTimeout(() => { const x = $('.tr-x', sh); x && x.focus({ preventScroll: true }) }, 60);
  return true;
}
function trClose() { const sh = $('[data-tr-sheet]'); if (!sh || sh.hidden) return; sh.hidden = true; document.documentElement.classList.remove('tr-lock'); try { history.replaceState(history.state, '', '/training/' + location.hash) } catch (e) {} }
function initTraining(root) {
  const box = $('[data-training]', root); if (!box || box.__tr) return; box.__tr = 1;
  $('[data-course-search]', box)?.addEventListener('input', () => trPaint(box));
  const load = () => fetch('/api/courses').then(r => { if(!r.ok) throw Error(); return r.json() }).then(j => { if(!Array.isArray(j.courses)) throw Error(); TRC = Array.isArray(j.courses) ? j.courses : []; trPaint(box);
    const want = new URLSearchParams(location.search).get('c'); if (want) trSheet(want) })
    .catch(() => {
      const grid = $('[data-tr-grid]', box);
      grid.innerHTML = '<p role="alert">Courses could not load. <button class="btn btn-g" type="button">Retry</button></p>';
      grid.querySelector('button').onclick = e => { e.target.disabled = true; load() };
    });
  load();
}
function trSend(body, done, fail) {
  fetch('/api/courses/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, lang }) })
    .then(r => r.json().then(j => ({ ok: r.ok, j }))).then(({ ok, j }) => { if (j && j.needAccount) return needSignIn({ t: 'course', id: body.course }); if (!ok) throw new Error(j.error || trT().fail); done() })
    .catch(x => fail(x.message || trT().fail));
}
document.addEventListener('click', e => {
  const o = e.target.closest('[data-tr-open]'); if (o && !e.metaKey && !e.ctrlKey) { e.preventDefault(); trSheet(o.dataset.trOpen); return }
  if (e.target.closest('[data-tr-close]')) { trClose(); return }
  const sh = e.target.closest('[data-tr-share]'); if (sh) { const c = (TRC || []).find(x => x.id === sh.dataset.trShare), u = location.origin + '/training/?c=' + encodeURIComponent(sh.dataset.trShare); buzz(6);
    if (navigator.share) navigator.share({ title: c ? c.title : 'Training', url: u }).catch(() => {}); else navigator.clipboard && navigator.clipboard.writeText(u).then(() => { sh.textContent = '✓ Link copied' }).catch(() => {}); return }
  const f = e.target.closest('[data-tr-f]'); if (f) { trPick = f.dataset.trF; buzz(6); const box = $('[data-training]'); box && trPaint(box) }
});
addEventListener('keydown', e => { if (e.key === 'Escape') trClose() });
document.addEventListener('submit', e => {
  const reg = e.target.closest && e.target.closest('[data-tr-reg]'), nt = e.target.closest && e.target.closest('[data-tr-notify]'); if (!reg && !nt) return; e.preventDefault();
  const f = reg || nt, E = f.elements, T = trT(), er = $('[data-tr-err]', f), bt = $('button[type=submit]', f);
  if (nt && !E.w.value.trim()) { E.w.focus(); return }
  if (!E.ok.checked) { er.textContent = T.okNeed; E.ok.focus(); return }
  const body = reg ? { course: f.dataset.id, session: E.s ? E.s.value : '', note: E.n.value.trim(), consent: true, website: E.website.value } : { course: '_notify', field: E.w.value.trim(), consent: true, website: E.website.value };
  if (!signedIn()) return needSignIn({ t: 'course', id: body.course });
  if (bt.disabled) return; bt.disabled = true; const was = bt.textContent; bt.textContent = T.busy; er.textContent = '';
  trSend(body, () => { buzz([4, 40, 4]); f.hidden = true; const s = $(reg ? '[data-tr-sent]' : '[data-tr-nsent]'); s.hidden = false;
    const c = (TRC || []).find(x => x.id === body.course); s.innerHTML = `<b>✓</b><p>${esc(reg ? T.sent('', c ? c.title : '') : T.nsent)}</p><a class="btn btn-g" href="${lang === 'en' ? '' : '/' + lang}/me/">${esc(T.mine)}</a>` },
    m => { er.textContent = m; bt.disabled = false; bt.textContent = was });
});
// ---------------- one position (boss, Dec 2026): an urgent post that boosts an open job is the same job, not a copy ----------------
function boPay(p) { const m = p.meta || {}, f = n => Number(n).toLocaleString('en-US'); return m.salMin && m.salMax ? `${f(m.salMin)}–${f(m.salMax)} ${curOf(m)}` : m.salMin || m.salMax ? `${f(m.salMin || m.salMax)} ${curOf(m)}` : '' }
const boT = (k, v) => String(t(k)).replace(/\{(\w+)\}/g, (_, x) => v && v[x] != null ? v[x] : '');
const boDay = ms => new Date(ms).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short' });
async function initBoost(root) {
  const cards = $$('.grid .job', root), page = $('main[data-page="job"]'); if (!cards.length && !page) return;
  const L = await loadUrgent().catch(() => []), by = {}; (L || []).forEach(p => { const j = p.meta && p.meta.job; if (j && !by[j]) by[j] = p });
  if (!Object.keys(by).length) return;
  const badge = p => `<span class="bo-badge"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>${esc(t('bo.badge'))}${boPay(p) ? ' · ' + esc(boPay(p)) : ''}${p.expires ? ' · ' + esc(boT('bo.until', { d: boDay(p.expires) })) : ''}</span>`;
  cards.forEach(c => { const a = $('h3 a', c), id = a && (a.getAttribute('href').split('/')[2] || ''), p = by[id]; if (!p || c.classList.contains('is-urgent')) return;
    c.classList.add('is-urgent'); c.insertAdjacentHTML('afterbegin', badge(p)); c.insertAdjacentHTML('beforeend', `<button type="button" class="btn btn-p bo-apply" data-urgent-apply="${esc(p.id)}">${esc(t('bo.apply'))}</button>`); c.parentNode.prepend(c) });
  if (page) { const id = (location.pathname.match(/\/jobs\/([^/]+)\//) || [])[1], p = by[id]; if (!p || $('.bo-banner')) return;
    const m = p.meta || {}, body = $('.jbody'); if (!body) return;
    body.insertAdjacentHTML('beforebegin', `<div class="wrap"><div class="bo-banner" role="status"><div><b>${esc(t('bo.banner'))}</b><span>${[boPay(p), m.openings > 1 ? boT('bo.places', { n: m.openings }) : '', m.loc, p.expires ? boT('bo.until', { d: boDay(p.expires) }) : ''].filter(Boolean).map(esc).join(' · ')}</span></div><button type="button" class="btn btn-p" data-urgent-apply="${esc(p.id)}">${esc(t('bo.apply'))}</button></div></div>`);
    $$('.applybar [data-direct], .apply-card [data-direct]').forEach(b => { b.removeAttribute('data-inq'); b.removeAttribute('data-direct'); b.dataset.urgentApply = p.id }) }
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-urgent-apply]'); if (!b) return; e.preventDefault(); e.stopPropagation(); buzz(10); EJ.openUrgent(b.dataset.urgentApply) }, true);
// ---------------- the jobs board (/jobs/): real vacancies from the Hub — searchable, filterable, shareable ----------------
// Closed vacancies are drawn muted with Apply disabled; the archive is separate from active jobs.
const JB_T = {
  en: { ph: 'Search by job or place', rw: 'In Rwanda', ab: 'Abroad', urg: 'Urgent', open: 'Open', all: 'All', s_new: 'Newest first', s_soon: 'Closing soon', paid: 'Pay listed', sv: 'Saved only', reset: 'Reset', n: n => n + (n === 1 ? ' open job' : ' open jobs'), m: n => n + (n === 1 ? ' full job' : ' full jobs'), more: 'Show more', none: 'No open job matches these filters. Reset them, or tell us what you are looking for.', zero: 'No vacancies are open right now. Tell us what you do and we will call when one opens.', err: 'The jobs could not load. Check your connection.', retry: 'Try again', today: 'Hiring today', soon: 'Closing soon', left: n => n + (n === 1 ? ' day left' : ' days left'), closed: 'Closed', ended: 'This opportunity has ended.', apply: 'Apply', view: 'Details', save: 'Save job', share: 'Share', wa: 'Share on WhatsApp', by: 'Posted by Elite Jobs Rwanda', nopay: 'Pay not listed', per: { month: 'per month', day: 'per day', week: 'per week', hour: 'per hour' } },
  rw: { ph: 'Shakisha umurimo cyangwa aho uherereye', rw: 'Mu Rwanda', ab: 'Hanze', urg: 'Byihutirwa', open: 'Birafunguye', all: 'Hose', s_new: 'Ibishya mbere', s_soon: 'Bigiye gufunga', paid: 'Hari umushahara', sv: 'Ibyabitswe gusa', reset: 'Siba byose', n: n => n + ' imyanya ifunguye', m: n => n + ' imyanya', more: 'Erekana indi', none: 'Nta mwanya ufunguye uhuye n\'ibi. Subiramo, cyangwa utubwire icyo ushaka.', zero: 'Nta mwanya ufunguye ubu. Tubwire icyo ukora, tuzaguhamagara umwe nufunguka.', err: 'Imyanya ntiyabonetse. Reba murandasi.', retry: 'Ongera ugerageze', today: 'Bakoresha uyu munsi', soon: 'Bigiye gufunga', left: n => 'Hasigaye iminsi ' + n, closed: 'Byafunzwe', ended: 'Uyu mwanya wararangiye.', apply: 'Saba', view: 'Reba', save: 'Bika umwanya', share: 'Sangiza', wa: 'Sangiza kuri WhatsApp', by: 'Washyizweho na Elite Jobs Rwanda', nopay: 'Umushahara ntugaragaye', per: { month: 'ku kwezi', day: 'ku munsi', week: 'ku cyumweru', hour: 'ku isaha' } },
  fr: { ph: 'Rechercher par poste ou lieu', all: 'Tous les lieux', rw: 'Au Rwanda', ab: 'À l’étranger', urg: 'Urgent', open: 'Ouvert', s_new: 'Plus récentes', s_soon: 'Bientôt closes', paid: 'Salaire indiqué', sv: 'Favoris seulement', reset: 'Réinitialiser', n: n => n + (n === 1 ? ' offre ouverte' : ' offres ouvertes'), more: 'Voir plus', none: 'Aucune offre ouverte ne correspond. Réinitialisez, ou dites-nous ce que vous cherchez.', zero: 'Aucune offre n’est ouverte pour le moment. Dites-nous ce que vous faites et nous vous appellerons.', err: 'Les offres n’ont pas pu charger. Vérifiez votre connexion.', retry: 'Réessayer', today: 'Recrutement aujourd’hui', soon: 'Bientôt clos', left: n => n + (n === 1 ? ' jour restant' : ' jours restants'), closed: 'Clos', ended: 'Cette opportunité est terminée.', apply: 'Postuler', full: 'Complet', view: 'Détails', save: 'Enregistrer', share: 'Partager', wa: 'Partager sur WhatsApp', by: 'Publié par Elite Jobs Rwanda', nopay: 'Salaire non indiqué', per: { month: 'par mois', day: 'par jour', week: 'par semaine', hour: 'par heure' } }
};
const JB_SVG = { share: '<circle cx="6" cy="12" r="2.4"/><circle cx="17.5" cy="6" r="2.4"/><circle cx="17.5" cy="18" r="2.4"/><path d="M8.2 11l7-4M8.2 13l7 4"/>', wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c.3 2 2.5 4.2 5 5"/>' };
const jbIc = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${JB_SVG[k]}</svg>`;
function jbStatus(p) { const T = jbT(), ms = p.expires - Date.now(), d = ulDays(p); return ms <= 0 ? { k: 'closed', t: T.closed } : ms < 864e5 ? { k: 'today', t: T.today } : d <= 3 ? { k: 'soon', t: T.soon } : { k: 'open', t: T.left(d) } }
// the one job card, used wherever vacancies are listed
function jbFb() { return '<span class="jb-fb"><img src="/img/logo-mark.svg" alt="" width="80" height="80"></span>' }
function jbCard(p) {
  const T = jbT(), st = jbStatus(p), m = p.meta || {}, closed = st.k === 'closed', pic = ulPic(p), u = '/urgent/' + encodeURIComponent(p.id) + '/';
  const pay = m.salMin || m.salMax ? ulPay(p).b + ' ' + (T.per[m.per] || T.per.month) : '', txt = String(m.desc || p.text || '').replace(/\s+/g, ' ').slice(0, 120);
  const fx = [m.type, m.exp, m.openings > 1 && T.opn(m.openings)].filter(Boolean);
  const wa = 'https://wa.me/?text=' + encodeURIComponent(p.title + ' — Elite Jobs Rwanda\n' + shUrl(p));
  return `<article class="jb-card${closed ? ' jb-closed' : ''}" data-jb-id="${esc(p.id)}"><a class="jb-img" ${closed ? '' : `href="${u}"`} tabindex="-1" aria-hidden="true">${jbFb()}${pic ? `<img src="${esc(pic)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ""}</a><span class="jb-chip jb-s-${st.k}">${esc(st.t)}</span><span class="jb-chip jb-loc">${esc(ulPlace(p))}</span>
<div class="jb-bd"><h3>${closed ? esc(p.title) : `<a href="${u}">${esc(p.title)}</a>`}</h3>${txt ? `<p class="jb-txt">${esc(txt)}</p>` : ''}${fx.length ? `<p class="jb-facts">${fx.map(esc).join(' · ')}</p>` : ''}<p class="jb-pay${pay ? '' : ' jb-np'}">${esc(pay || T.nopay)}</p>${closed ? `<p class="jb-end">${T.ended}</p>` : ''}
<div class="jb-act">${closed || p.full ? `<button class="btn btn-p btn-s" type="button" disabled>${closed ? T.closed : T.full}</button>` : `<button type="button" class="btn btn-p btn-s" data-jb-details>${T.view}</button><button type="button" class="btn btn-g btn-s" data-jb-apply>${T.apply}</button>`}${closed ? '' : `<button type="button" class="jb-ic" data-save="v:${esc(p.id)}" aria-pressed="false" aria-label="${T.save}">${HEART}</button><button type="button" class="jb-ic" data-jb-share aria-label="${T.share}">${jbIc('share')}</button><a class="jb-ic" href="${wa}" target="_blank" rel="noopener" aria-label="${T.wa}">${jbIc('wa')}</a>`}</div><p class="jb-by">${T.by}</p></div></article>`;
}
const JB_X = {
  en: { mf: 'More filters', cat: 'All categories', typ: 'Any type', exp: 'Any experience', e0: 'No experience', e1: 'Up to 1 year', e2: 'Up to 2 years', e3: 'Up to 3 years', e5: 'Up to 5 years', skill: 'Skill or requirement', pmin: 'Pay from', pmax: 'to', pnote: 'Monthly pay in RWF only', cl: 'Show closed (last 90 days)', nosv: 'You have not saved any vacancy yet. Tap the heart on a job to keep it here.', opn: n => n + ' openings' },
  rw: { mf: 'Andi mabwiriza', cat: 'Ibyiciro byose', typ: 'Ubwoko bwose', exp: 'Uburambe ubwo ari bwo bwose', e0: 'Nta buramba', e1: 'Kugeza ku mwaka 1', e2: 'Kugeza ku myaka 2', e3: 'Kugeza ku myaka 3', e5: 'Kugeza ku myaka 5', skill: 'Ubumenyi cyangwa ibisabwa', pmin: 'Umushahara uhera', pmax: 'kugeza', pnote: 'Umushahara w’ukwezi muri RWF gusa', cl: 'Erekana ibyafunzwe (iminsi 90)', nosv: 'Nta mwanya urabika. Kanda ku mutima ku mwanya kugira ngo uwubike hano.', opn: n => 'Imyanya ' + n },
  fr: { mf: 'Plus de filtres', cat: 'Toutes les catégories', typ: 'Tout type', exp: 'Toute expérience', e0: 'Sans expérience', e1: 'Jusqu’à 1 an', e2: 'Jusqu’à 2 ans', e3: 'Jusqu’à 3 ans', e5: 'Jusqu’à 5 ans', skill: 'Compétence ou exigence', pmin: 'Salaire de', pmax: 'à', pnote: 'Salaire mensuel en RWF uniquement', cl: 'Voir les clos (90 derniers jours)', nosv: 'Vous n’avez encore enregistré aucune offre. Touchez le cœur sur une offre pour la garder ici.', opn: n => n + ' postes' }
};
const JB_Y = {
  en: { exp: 'My experience', e0: 'No experience', e1: '1 year', e2: '2 years', e3: '3 years', e5: '5+ years', nc: n => n + (n === 1 ? ' closed vacancy' : ' closed vacancies') + ' (last 90 days)', cap: (a, b) => 'showing the newest ' + a + ' of ' + b, unc: n => n + (n === 1 ? ' more job' : ' more jobs') + ' could not be checked against the experience or pay filter.', uncy: n => 'Including ' + n + (n === 1 ? ' job' : ' jobs') + ' that could not be checked.', show: 'Show them', hide: 'Hide them', gone: 'No longer listed', rm: 'Remove' },
  rw: { exp: 'Uburambe mfite', e0: 'Nta buramba', e1: 'Umwaka 1', e2: 'Imyaka 2', e3: 'Imyaka 3', e5: 'Imyaka 5+', nc: n => n + ' imyanya yafunzwe (iminsi 90 ishize)', cap: (a, b) => 'herekanwa ' + a + ' kuri ' + b, unc: n => n + ' indi myanya ntishoboye gusuzumwa n’akayunguruzo k’uburambe cyangwa umushahara.', uncy: n => 'Harimo ' + n + ' itasuzumwe.', show: 'Zerekane', hide: 'Zihishe', gone: 'Ntikigaragara', rm: 'Kuvanaho' },
  fr: { exp: 'Mon expérience', e0: 'Sans expérience', e1: '1 an', e2: '2 ans', e3: '3 ans', e5: '5 ans et +', nc: n => n + (n === 1 ? ' offre close' : ' offres closes') + ' (90 derniers jours)', cap: (a, b) => 'les ' + a + ' plus récentes sur ' + b, unc: n => n + (n === 1 ? ' autre offre n’a' : ' autres offres n’ont') + ' pas pu être vérifiée' + (n === 1 ? '' : 's') + ' avec le filtre expérience ou salaire.', uncy: n => 'Y compris ' + n + ' non vérifiée' + (n === 1 ? '' : 's') + '.', show: 'Les afficher', hide: 'Les masquer', gone: 'Plus listée', rm: 'Retirer' }
};
const jbT = () => Object.assign({}, JB_T.en, JB_T[lang] || {}, JB_X.en, JB_X[lang] || {}, JB_Y.en, JB_Y[lang] || {});
// What experience does a vacancy ask for? Reads the free text staff typed and returns {min, max} in years, or null when it cannot be read with confidence.
function jbExp(txt) {
  const t = String(txt || '').toLowerCase().replace(/,/g, '.').trim(); if (!t) return null;
  const U = '(years?|yrs?|ans?|an|imyaka|months?|mois|amezi)', N = '(\\d+(?:\\.\\d+)?)', yr = (v, u) => /^(months?|mois|amezi)/.test(u || '') ? v / 12 : v, nums = (t.match(/\d+(?:\.\d+)?/g) || []).length;
  if (!nums) return /\b(no|none|without|not required|nil|zero|fresh|entry|aucune?|sans|nta)\b/.test(t) ? { min: 0, max: 0 } : null;
  let m = t.match(new RegExp(N + '\\s*' + U + '?\\s*(?:-|–|—|to|à|kugeza)\\s*' + N + '\\s*' + U + '?'));
  if (m) { if (m[2] && m[4] && /^(months?|mois|amezi)/.test(m[2]) !== /^(months?|mois|amezi)/.test(m[4])) return null; const u = m[4] || m[2], a = yr(+m[1], u), b = yr(+m[3], u); return nums === 2 ? { min: Math.min(a, b), max: Math.max(a, b) } : null }
  if (nums > 1) return null;
  if ((m = t.match(new RegExp('(?:up to|max(?:imum)?|less than|under|at most|moins de)\\s*' + N + '\\s*' + U + '?')))) return { min: 0, max: yr(+m[1], m[2]) };
  if ((m = t.match(new RegExp(N + '\\s*\\+\\s*' + U + '?')) || t.match(new RegExp('(?:at least|minimum|min\\.?|more than|over|plus de|au moins|from)\\s*' + N + '\\s*' + U + '?')))) return { min: yr(+m[1], m[2]), max: Infinity };
  if ((m = t.match(new RegExp('^\\D{0,14}' + N + '\\s*' + U + '\\b')))) return { min: yr(+m[1], m[2]), max: Infinity };   // "2 years" asks for at least 2
  return null;
}
window.EJ_JB = { exp: jbExp };
const JB_OK = x => /^(v:)?[a-z0-9][a-z0-9-]{0,79}$/i.test(x);
let jbSyncing = false, jbSvTok = 0, JB_SV = [];
// Saved jobs follow the account: a three-way merge of this device, the account and what this device last saw of the account, so guest saves are kept and removals travel between devices.
async function jbSavedSync() {
  if (!window.__jbSv) { window.__jbSv = 1; document.addEventListener('click', e => { if (e.target.closest('[data-save]')) setTimeout(jbSavedSync, 700) }) }
  if (jbSyncing || !(store.get('ej-acct') || /(?:^|; )ejin=1/.test(document.cookie))) return; jbSyncing = true;
  try {
    const r = await fetch('/api/account/saved', { cache: 'no-store' }); if (r.status === 401) { acCache(null); document.cookie = 'ejin=; Max-Age=0; path=/'; return } if (!r.ok) return;
    const S = (await r.json()).saved.map(x => x.ref), L = getSaved(); let K = []; try { K = JSON.parse(store.get('ej-saved-srv') || '[]') } catch (e) {}
    const add = L.filter(x => JB_OK(x) && !K.includes(x) && !S.includes(x)), rem = K.filter(x => !L.includes(x) && S.includes(x));
    if (add.length || rem.length) { const w = await fetch('/api/account/saved', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ add, remove: rem }) }); if (!w.ok) return }
    const next = [...new Set(S.concat(add).filter(x => !rem.includes(x)))], merged = [...new Set([...L.filter(x => !JB_OK(x)), ...next])];
    store.set('ej-saved-srv', JSON.stringify(next)); if (JSON.stringify(merged) !== JSON.stringify(L)) setSaved(merged);
  } catch (e) {} finally { jbSyncing = false }
}
// the Saved page: the vacancies you saved, open or closed, as the same job card
async function jbSavedList(saved) {
  const box = $('[data-sv-vac]'), list = $('[data-sv-vaclist]'); if (!box) return;
  const refs = saved.filter(x => x.startsWith('v:')).map(x => x.slice(2)); box.hidden = !refs.length; if (!refs.length) { list.innerHTML = ''; return }
  const tk = ++jbSvTok, T = jbT();
  try {
    const pages = await Promise.all([vacancyFeed(), vacancyFeed(true)]); if (tk !== jbSvTok) return;
    JB_SV = pages.flat();
    list.innerHTML = refs.map(id => { const p = JB_SV.find(x => x.id === id); return p ? jbCard(p) : `<article class="jb-card jb-closed"><div class="jb-bd"><h3>${T.gone}</h3><p class="jb-end">${T.ended}</p><button type="button" class="btn btn-g btn-s" data-save="v:${esc(id)}" aria-pressed="true">${T.rm}</button></div></article>` }).join('');
    $$('[data-save]', list).forEach(x => x.setAttribute('aria-pressed', 'true'));
    if (!list.dataset.on) { list.dataset.on = '1'; list.addEventListener('click', e => { const c = e.target.closest('[data-jb-id]'), p = c && JB_SV.find(x => x.id === c.dataset.jbId); if (!p) return; if (e.target.closest('[data-jb-apply]')) openApply(p); else if (e.target.closest('[data-jb-details]')) jvOpen({ kind: 'urgent', post: p }, () => openApply(p)); else if (e.target.closest('[data-jb-share]')) urgShare(p) }) }
  } catch (e) { list.innerHTML = '' }
}

const JB_YR = p => { const e = String((p.meta && p.meta.exp) || '').toLowerCase(); if (!e) return null; if (/\b(no|none|without|zero)\b/.test(e)) return 0; const m = e.match(/\d+/); return m ? +m[0] : null };
const JB_MON = p => { const m = p.meta || {}; return (m.salMin || m.salMax) && m.per === 'month' && (m.cur || 'RWF') === 'RWF' ? [m.salMin || m.salMax, m.salMax || m.salMin] : null };
async function jbInit(root = document) {
  const box = $('[data-jb]', root); if (!box || box.dataset.on) return; box.dataset.on = '1'; await new Promise(r => setTimeout(r, 0));
  const Q = new URLSearchParams(location.search), S = { q: Q.get('q') || '', where: Q.get('where') === 'ab' ? 'ab' : 'rw', show: Math.max(1, parseInt(Q.get('show'), 10) || 1) };
  const archive = Q.get('closed') === '1';
  const labels = () => ({
    en: ['Closed vacancies · Last 90 days', 'View open jobs', 'No closed vacancies match your search.'],
    rw: ['Imyanya yafunzwe mu minsi 90 ishize', 'Reba imyanya ifunguye', 'Nta mwanya wafunzwe uhuye n’ibyo washakishije.'],
    fr: ['Offres closes · 90 derniers jours', 'Voir les offres ouvertes', 'Aucune offre close ne correspond à votre recherche.']
  }[lang] || ['Closed vacancies · Last 90 days', 'View open jobs', 'No closed vacancies match your search.']);
  let ALL = [], T = jbT(); const sk = `<div class="jb-grid" aria-hidden="true">${'<div class="jb-card jb-sk"></div>'.repeat(6)}</div>`;
  const inWhere = p => (S.where === 'ab') === (p.country !== 'RW');
  const items = () => { const q = S.q.trim().toLowerCase();
    return ALL.filter(p => { const m = p.meta || {};
      return inWhere(p) && (!q || (p.title + ' ' + ulPlace(p) + ' ' + (p.text || '') + ' ' + (m.desc || '')).toLowerCase().includes(q));
    }).sort((a, b) => b.created - a.created) };
  const sync = () => { const u = new URLSearchParams(); if (archive) u.set("closed", "1"); if (S.q) u.set('q', S.q); if (S.where === 'ab') u.set('where', 'ab'); if (S.show > 1) u.set('show', S.show); const s = u.toString(); history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash) };
  const shell = () => { T = jbT(); box.innerHTML = `<p class="jb-more"><a class="btn btn-g btn-s" data-jb-history href="#vacancies"></a></p><div class="jb-tools"><label class="cx-search jb-search"><span class="sr">${T.ph}</span><input type="search" data-jb-q value="${esc(S.q)}" placeholder="${esc(T.ph)}" autocomplete="off"></label><div class="jb-seg" role="group"><button type="button" data-jb-where="rw">${T.rw}</button><button type="button" data-jb-where="ab">${T.ab}</button></div></div><p class="jb-count" data-jb-n role="status" aria-live="polite"></p><div data-jb-out></div>` };
  const paint = () => {
    const l = items(), filtered = l.slice(0, S.show * 12);
    const nBox = $('[data-jb-n]', box), ulBox = $('[data-jb-out]', box);
    const [historyLabel, openLabel, noHistory] = labels();
    const link = $('[data-jb-history]', box);
    const params = new URLSearchParams();
    if (!archive) params.set('closed', '1');
    if (S.where === 'ab') params.set('where', 'ab');
    if (S.q) params.set('q', S.q);
    link.href = location.pathname + (params.size ? '?' + params : '') + '#vacancies';
    link.textContent = archive ? openLabel : historyLabel;
    nBox.textContent = archive ? historyLabel + ' (' + l.length + ')' : T.n(l.length);
    ulBox.innerHTML = filtered.length ? `<div class="jb-grid">${filtered.map(jbCard).join('')}</div>${l.length > filtered.length ? `<p class="jb-more"><button class="btn btn-g" type="button" data-jb-more>${T.more}</button></p>` : ''}` : archive ? `<div class="empty">${noHistory}</div>` : `<div class="empty">${T.none} <button class="btn btn-p btn-s" type="button" data-inq style="margin-left:8px">${esc(T.reset === 'Reset' ? 'Message us' : 'WhatsApp')}</button></div>`;
    $$('[data-jb-where]', box).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.jbWhere === S.where)));
    syncSaved(box); sync();
  };
  const load = async () => {
    T = jbT(); box.innerHTML = sk;
    try { ALL = (await vacancyFeed(archive)).filter(archive ? p => p.expires <= Date.now() : accepting) }
    catch (e) { box.innerHTML = `<div class="empty" role="alert">${T.err} <button class="btn btn-p btn-s" type="button" data-jb-retry>${T.retry}</button></div>`; return }
    shell(); paint();
  };
  let tm; box.addEventListener('input', e => { const t = e.target; if (!t.matches('[data-jb-q]')) return; S.q = t.value; S.show = 1; clearTimeout(tm); tm = setTimeout(paint, 140) });
  box.addEventListener('click', e => {
    const t = e.target, by = k => t.closest('[' + k + ']'), card = t.closest('[data-jb-id]'), p = card && ALL.find(x => x.id === card.dataset.jbId);
    if (by('data-jb-history')) { e.preventDefault(); e.stopPropagation(); location.assign(by('data-jb-history').href); return }
    if (by('data-jb-retry')) load();
    else if (by('data-jb-where')) { S.where = by('data-jb-where').dataset.jbWhere; S.show = 1; paint() } else if (by('data-jb-more')) { S.show++; paint() }
    else if (by('data-jb-apply') && p) openApply(p); else if (by('data-jb-details') && p) jvOpen({ kind: 'urgent', post: p }, () => openApply(p)); else if (by('data-jb-share') && p) urgShare(p);
  });
  load();
}
// ---------------- seasonal branding (Christmas) ----------------
// The hat, snow and holly sit on top of the standard logo mark; the live "Elite Jobs" wordmark is never replaced. Switch off: "on": false in data/site.json, or it ends itself on the "to" date.
const XM_DECO = '<i class="xm xm-hat"></i><svg class="xm xm-snow" viewBox="0 0 100 100" aria-hidden="true"><path d="M55,2 A49,49 0 0 1 92,21" fill="none" stroke="#fff" stroke-width="7.5" stroke-linecap="round"/><path d="M57,6.5 A45,45 0 0 1 89,24" fill="none" stroke="#bcd3ea" stroke-width="1.4"/><path d="M63,4 q0,7 3,8 q3,-1 3,-8z M75,8 q0,8 3,9 q3,-1 3,-8z M86,15 q0,6 2.5,7 q2.5,-1 2.5,-7z" fill="#fff"/></svg><i class="xm xm-holly"></i>';
const XM_LOGOS = '.ac-logo, .ac-bk img, .me-side-brand img, .me-brand img, .us-app img, .ejn-top img, .ft-brand img';
function xmIcons(on) { $$('link[rel="icon"]').forEach(l => { if (!l.dataset.std) l.dataset.std = l.getAttribute('href') + '|' + (l.getAttribute('type') || ''); const [h, t] = l.dataset.std.split('|'); if (on) { l.setAttribute('href', '/icons/favicon-xmas-' + (/ico|32/.test(h) ? '32' : '96') + '.png'); l.setAttribute('type', 'image/png') } else { l.setAttribute('href', h); t ? l.setAttribute('type', t) : l.removeAttribute('type') } }) }
function xmWrap(root = document) { if (!document.documentElement.dataset.season) return; $$(XM_LOGOS, root).forEach(img => { if (img.closest('.xm-wrap') || img.tagName !== 'IMG') return; const w = document.createElement('i'); w.className = 'xm-wrap xm-for-' + (img.className.split(' ')[0] || 'x'); img.replaceWith(w); w.append(img); w.insertAdjacentHTML('beforeend', XM_DECO) }) }
let xmObs = null;
function xmSeason() {
  const h = document.documentElement, n = h.dataset.seasonName; if (!n) return; const f = h.dataset.seasonFrom, t = h.dataset.seasonTo, d = new Date().toISOString().slice(0, 10), on = (!f || d >= f) && (!t || d <= t);
  if (on) h.dataset.season = n; else delete h.dataset.season; xmIcons(on);
  if (on && !xmObs && window.MutationObserver) { let q; xmObs = new MutationObserver(() => { clearTimeout(q); q = setTimeout(() => xmWrap(), 60) }); xmObs.observe(document.body, { childList: true, subtree: true }) }
}
function initWorkRail(root) {
  const box = root.querySelector('[data-work]');
  if (!box || box.dataset.bound) return;
  box.dataset.bound = '1';
  const row = box.querySelector('.work-row'), fields = Array.from(row.children);
  const input = box.querySelector('[data-work-query]'), mode = box.querySelector('[data-roles]');
  const play = box.querySelector('[data-motion]'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let roles = false, paused = reduced.matches;
  const toggle = value => { paused = value; play.textContent = paused ? 'Play' : 'Pause' };
  toggle(paused);
  function paint() {
    const q = input.value.toLowerCase().trim(), cards = [];
    for (const field of fields) {
      const name = field.dataset.field, all = name.toLowerCase().includes(q);
      if (!roles && (!q || all)) { cards.push(field); continue }
      for (const title of (EJ_POS[name] || '').split('|').filter(Boolean)) {
        if (!all && !title.toLowerCase().includes(q)) continue;
        const card = field.cloneNode(true);
        card.querySelector('h3').textContent = title;
        card.querySelector('p').textContent = name;
        card.querySelector('.work-foot').textContent = 'View role in field →';
        card.href += '?role=' + encodeURIComponent(title) + '#role-list';
        cards.push(card);
      }
    }
    row.replaceChildren(...cards);
    row.scrollLeft = 0;
    box.querySelector('[data-no-work]').hidden = !!cards.length;
    box.querySelector('.work-nav').hidden = cards.length < 2;
  }
  mode.onclick = () => { roles = !roles; mode.setAttribute('aria-pressed',String(roles)); mode.textContent = roles ? 'Show fields' : 'All roles'; paint() };
  input.oninput = paint;
  function move(dir) {
    if (!row.firstElementChild) return;
    const end = row.scrollWidth - row.clientWidth;
    const step = row.firstElementChild.offsetWidth + 16;
    const left = dir > 0 && row.scrollLeft >= end-2 ? 0 : dir < 0 && row.scrollLeft < 2 ? end : row.scrollLeft + dir*step;
    row.scrollTo({left, behavior: reduced.matches ? 'instant' : 'smooth'});
  }
  play.onclick = () => toggle(!paused);
  box.querySelectorAll('[data-move]').forEach(b => b.onclick = () => {toggle(true); move(+b.dataset.move)});
  row.addEventListener('pointerdown', () => toggle(true));
  row.addEventListener('focusin', () => toggle(true));
  const timer = setInterval(() => {
    if (!box.isConnected) return clearInterval(timer);
    if (!paused && !document.hidden && !input.value && !box.matches(':hover') && !row.matches(':focus-within') &&
        row.getBoundingClientRect().top < innerHeight && row.getBoundingClientRect().bottom > 0) move(1);
  }, 4800);
}

function initPage(root = document) { initWorkRail(root); xmSeason(); xmWrap(root); jbInit(root).catch(e => console.error('jobs board:', e)); jbSavedSync(); initBoost(root).catch(() => {}); ejFpFill(root); initReveal(root); hxRow(); jvDeep(); ntRemember(); initScenes(root); initContact(root); initCareers(root); initFields(root); initFilm(root); initJobs(root); initMatch(root); initSteps(root); initPaths(root); initChecklist(root); initBuilder(root); initUrgent(root); initAbroad(root); initTraining(root); if (window.ME && $('[data-me-root]', root)) ME.init(root); slInit(root); syncSaved(root); applyLang(root); markNav(); initShimmer(root); initStatement(root); initOpenNow(root); initEms(root); initStatus(root); stPaint(); initAccount(root); acPaint(); try { initMotion(root) } catch (e) {} }
// ---- the Rwanda | Abroad switch feels like a real switch: it gives when pressed, the thumb follows your finger, and it springs to the side you let go on ----
(() => {
  let D = null;
  const side = (w, k, how) => { const o = $(`[data-sw="${k}"]`, w); if (!o) return; if (w.dataset.on === k) { snap(w); return } w.__drag = how === 'drag'; o.click() };
  const snap = w => { const th = $('.ab-th', w); th.style.transition = ''; th.style.transform = ''; w.classList.remove('press', 'drag') };
  document.addEventListener('pointerdown', e => {
    const w = e.target.closest && e.target.closest('[data-ab-sw]'); if (!w || e.button) return;
    const th = $('.ab-th', w), r = w.getBoundingClientRect(), half = (r.width - 6) / 2;
    D = { w, th, x0: e.clientX, half, from: w.dataset.on === 'ab' ? half : 0, moved: false, id: e.pointerId };
    w.classList.add('press'); buzz(3);
  });
  addEventListener('pointermove', e => {
    if (!D || e.pointerId !== D.id) return; const dx = e.clientX - D.x0; if (!D.moved && Math.abs(dx) < 6) return;
    if (!D.moved) { D.moved = true; D.w.classList.add('drag'); try { D.w.setPointerCapture(e.pointerId) } catch (x) {} }
    const x = Math.max(-8, Math.min(D.half + 8, D.from + dx)), over = x > D.half / 2;   // a little rubber band past each end
    const v = Math.abs(x - (D.lx ?? x)); D.lx = x; D.s = (D.s || 0) * .6 + Math.min(.32, v * .035) * .4;
    D.th.style.transition = 'none'; D.th.style.transform = `translateX(${x}px) scale(${(1.16 + D.s).toFixed(3)},${(1.22 - D.s * .7).toFixed(3)})`;
    const k = over ? 'ab' : 'rw'; if (D.hover !== k) { D.hover = k; D.w.dataset.hov = k; buzz(4) }
  }, { passive: true });
  const up = e => {
    if (!D || (e.pointerId !== undefined && e.pointerId !== D.id)) return; const d = D; D = null; d.w.classList.remove('press'); delete d.w.dataset.hov;
    if (!d.moved) return;                                          // a plain tap: the link's own click does the work
    const x = parseFloat((d.th.style.transform.match(/-?[\d.]+/) || [0])[0]); d.th.style.transition = ''; d.th.style.transform = ''; d.w.classList.remove('drag');
    d.w.__fromX = x; d.w.__noclick = Date.now(); side(d.w, x > d.half / 2 ? 'ab' : 'rw', 'drag');
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('[data-ab-sw]')) e.preventDefault() });
  document.addEventListener('click', e => { const w = e.target.closest && e.target.closest('[data-ab-sw]'); if (w && w.__noclick && Date.now() - w.__noclick < 400 && !w.__drag) { e.preventDefault(); e.stopPropagation() } w && (w.__drag = false) }, true);
  document.addEventListener('keydown', e => { const w = e.target.closest && e.target.closest('[data-ab-sw]'); if (!w) return;
    if (e.key === 'ArrowRight' && w.dataset.on !== 'ab') { e.preventDefault(); side(w, 'ab') } else if (e.key === 'ArrowLeft' && w.dataset.on !== 'rw') { e.preventDefault(); side(w, 'rw') } });
})();
// the flight: a small plane takes off from Rwanda, climbs over the switch leaving a contrail, and lands on Abroad — and flies home the other way
// liquid glass: the lens stretches toward where it is going, overshoots a touch and settles with a small wobble
function abLiquid(w, to, from) {
  const th = $('.ab-th', w); if (!th || reduce || !th.animate) return;
  const r = { width: w.offsetWidth }, half = (r.width - 6) / 2, b = to === 'ab' ? half : 0, a = from != null ? Math.max(0, Math.min(half, from)) : (to === 'ab' ? 0 : half), d = b - a, s = Math.sign(d) || 1;
  if (w.__liq) w.__liq.cancel(); w.classList.add('liq');
  const k = (x, sx, sy, o) => ({ transform: `translateX(${x.toFixed(2)}px) scale(${sx},${sy})`, offset: o });
  const A = th.animate([k(a, 1.12, 1.16, 0), k(a + d * .22, 1.46, .82, .26), k(a + d * .8, 1.2, .9, .52), k(b + s * 3, .9, 1.1, .7), k(b - s, 1.05, .96, .85), k(b, 1, 1, 1)], { duration: 640, easing: 'cubic-bezier(.25,.6,.3,1)' });
  w.__liq = A; A.onfinish = A.oncancel = () => { if (w.__liq === A) { w.__liq = null; w.classList.remove('liq') } };
}
// a light ripple runs through the glass navbar, starting from the side you chose
function navRipple(o) {
  const n = $('.nav-in'); if (!n || reduce) return; const a = n.getBoundingClientRect(), b = o.getBoundingClientRect();
  n.style.setProperty('--sx', (b.left + b.width / 2 - a.left).toFixed(1) + 'px'); n.classList.remove('ripple'); void n.offsetWidth; n.classList.add('ripple');
  clearTimeout(n.__rip); n.__rip = setTimeout(() => n.classList.remove('ripple'), 1100);
}
// the glass droplet in the navbar: it rests on the page you are on and flows to the link under your pointer
function navDrop() {
  $$('.nav-links').forEach(L => {
    let dp = $('.nl-drop', L); if (!dp) { dp = document.createElement('span'); dp.className = 'nl-drop'; dp.setAttribute('aria-hidden', 'true'); L.prepend(dp); L.classList.add('has-drop');
      L.addEventListener('pointerover', e => { const t = e.target.closest('a'); if (t && t.offsetWidth) dropTo(L, t) });
      L.addEventListener('pointerleave', () => dropTo(L, $('a[aria-current=page]', L)));
      L.addEventListener('focusin', e => { const t = e.target.closest('a'); if (t) dropTo(L, t) }) }
    dropTo(L, $('a[aria-current=page]', L), true);
  });
}
function dropTo(L, t, still) {
  const dp = $('.nl-drop', L); if (!dp) return;
  if (!t || !t.offsetWidth) { dp.classList.remove('on'); return }
  const L1 = t.offsetLeft, R1 = L1 + t.offsetWidth, was = dp.__at, on = dp.classList.contains('on');
  dp.__at = [L1, R1]; dp.style.transform = `translateX(${L1}px)`; dp.style.width = (R1 - L1) + 'px'; dp.classList.add('on');
  if (still || !was || !on || reduce || !dp.animate || (was[0] === L1 && was[1] === R1)) return;
  const [L0, R0] = was, right = L1 > L0, lead = (p, q, f) => p + (q - p) * f;
  const f = (l, r, sy, o) => ({ transform: `translateX(${l.toFixed(1)}px) scaleY(${sy})`, width: (r - l).toFixed(1) + 'px', offset: o });
  const K = right ? [f(L0, R0, 1, 0), f(lead(L0, L1, .12), lead(R0, R1, .78), .84, .38), f(lead(L0, L1, .92), R1 + 4, .94, .72), f(L1, R1, 1, 1)]
                  : [f(L0, R0, 1, 0), f(lead(L0, L1, .78), lead(R0, R1, .12), .84, .38), f(L1 - 4, lead(R0, R1, .92), .94, .72), f(L1, R1, 1, 1)];
  if (dp.__a) dp.__a.cancel(); dp.__a = dp.animate(K, { duration: 520, easing: 'cubic-bezier(.3,.7,.25,1)' });
}
function abFly(w, to) {
  if (reduce) return;
  const r = w.getBoundingClientRect(), half = (r.width - 6) / 2, h = r.height, y = h / 2, a = 3 + half / 2, b = 3 + half * 1.5, home = to === 'rw';
  const x0 = home ? b : a, x1 = home ? a : b, lift = Math.max(9, h * .4), d = `M${x0} ${y} C ${x0 + (x1 - x0) * .3} ${y}, ${x0 + (x1 - x0) * .45} ${y - lift}, ${(x0 + x1) / 2} ${y - lift} S ${x1 - (x1 - x0) * .15} ${y}, ${x1} ${y}`;
  $$('.ab-fly', w).forEach(n => n.remove()); (w.__anims || []).forEach(x => x.cancel());
  const f = document.createElement('span'); f.className = 'ab-fly'; f.setAttribute('aria-hidden', 'true');
  f.innerHTML = `<svg class="ab-trail" viewBox="0 0 ${r.width} ${h}" width="${r.width}" height="${h}"><g><path d="${d}"/></g></svg><span class="ab-pl"><svg viewBox="0 0 24 24"><path transform="rotate(90 12 12)" fill="currentColor" d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg></span>`;
  w.append(f); w.classList.add('flying', 'air'); buzz(4);
  // the plane moves on the graphics chip: its path is turned into transform keyframes, so it stays smooth while the new page is drawn
  // the route as two curves, worked out with plain maths (no waiting on the page)
  const P = [[x0, y], [x0 + (x1 - x0) * .3, y], [x0 + (x1 - x0) * .45, y - lift], [(x0 + x1) / 2, y - lift]], P2 = [P[3], [2 * P[3][0] - P[2][0], 2 * P[3][1] - P[2][1]], [x1 - (x1 - x0) * .15, y], [x1, y]];
  const bz = (Q, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * Q[0][i] + 3 * u * u * t * Q[1][i] + 3 * u * t * t * Q[2][i] + t * t * t * Q[3][i]) }, at = e => e < .5 ? bz(P, e * 2) : bz(P2, (e - .5) * 2);
  const N = 30, K = [], T = 520;
  for (let k = 0; k <= N; k++) { const t = k / N, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, p = at(e), q = at(Math.min(1, e + .01)), ang = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, sc = .6 + Math.sin(Math.PI * t) * .55;
    K.push({ transform: `translate(${p[0].toFixed(2)}px,${p[1].toFixed(2)}px) rotate(${(k === N ? (home ? 180 : 0) : ang).toFixed(1)}deg) scale(${sc.toFixed(3)})`, opacity: t < .08 ? t / .08 : t > .9 ? (1 - t) / .1 : 1 }) }
  const g = $('g', f), A = [$('.ab-pl', f).animate(K, { duration: T, easing: 'linear', fill: 'forwards' }),
    g.animate([{ transform: 'scaleX(0)', opacity: .9 }, { transform: 'scaleX(1)', opacity: .8, offset: .7 }, { transform: 'scaleX(1)', opacity: 0 }], { duration: T + 200, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' })];
  g.style.transformOrigin = `${x0}px ${y}px`; w.__anims = A;
  A[0].finished.then(() => { w.classList.remove('air'); buzz(6); setTimeout(() => { f.remove(); w.classList.remove('flying') }, 420) }).catch(() => {});
}
// open the other side ahead of time, so the switch never waits for the network
function abPrefetch() { const o = $('[data-ab-sw] [data-sw]:not([aria-current])'); if (!o) return; const go = () => fetchPage(o.href).catch(() => {}); 'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 1500) }
function markNav() {
  const p = bare(location.pathname);
  $$('.nav-links a').forEach(a => { const h = bare(a.pathname); (h !== '/' && p.startsWith(h)) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current') });
  setTimeout(abPrefetch, 1200); requestAnimationFrame(navDrop);
  $$('[data-ab-sw]').forEach(w => { const ab = p.startsWith('/abroad/'); w.dataset.on = ab ? 'ab' : 'rw'; $$('[data-sw]', w).forEach(o => (o.dataset.sw === 'ab') === ab ? o.setAttribute('aria-current', 'page') : o.removeAttribute('aria-current')) });
}

// ---------------- app-like navigation (SPA) with magic move ----------------
const cache = new Map();
const same = a => a && a.origin === location.origin && !a.hasAttribute('download') && a.target !== '_blank' && !/\.(xml|txt|png|jpg|svg|pdf|webmanifest)$/.test(a.pathname);
// a slow or data-saving connection: skip the extras, keep what matters
let ejLooked = false; ['scroll', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { ejLooked = true }, { once: true, passive: true }));   // photos start changing only once someone is looking around
const slowNet = () => { const c = navigator.connection; return !!(c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || ''))) };
try { history.scrollRestoration = 'manual' } catch (e) {}
async function fetchPage(url) {
  if (cache.has(url)) return cache.get(url);
  const p = fetch(url, { credentials: 'same-origin' }).then(r => { if (!r.ok && r.status !== 404) throw new Error(r.status); return r.text() });
  cache.set(url, p); p.catch(() => cache.delete(url)); return p;
}

// ---------- the website feels native on every device ----------
// html[data-os] = ios | android | mac | win | other (set in <head> before the first paint).
const OS = document.documentElement.dataset.os || 'other';
const TABS = { 'urgent-board': 'urgent', home: 'home', jobs: 'jobs', job: 'jobs', careers: 'careers', career: 'careers', guides: 'careers', guide: 'careers', saved: 'saved' };
// phone tab bar: a glass droplet sits under the current tab and flows to the next one, with a bounce of the icon
function tbDrop() {
  $$('.tabbar').forEach(bar => {
    let dp = $('.tb-drop', bar); if (!dp) { dp = document.createElement('span'); dp.className = 'tb-drop'; dp.setAttribute('aria-hidden', 'true'); bar.prepend(dp) }
    const a = $('a[aria-current="page"]', bar); if (!a || !a.offsetWidth) { dp.classList.remove('on'); return }
    const x = a.offsetLeft + (a.offsetWidth - 64) / 2, was = dp.__x; dp.__x = x; dp.style.transform = `translateX(${x}px)`;
    if (was != null && was !== x && dp.classList.contains('on') && !reduce && dp.animate) { const m = (was + x) / 2;
      dp.animate([{ transform: `translateX(${was}px)` }, { transform: `translateX(${m}px) scale(1.35,.82)`, offset: .45 }, { transform: `translateX(${x + Math.sign(x - was) * 3}px) scale(.94,1.06)`, offset: .78 }, { transform: `translateX(${x}px)` }], { duration: 520, easing: 'cubic-bezier(.3,.7,.25,1)' });
      a.classList.remove('tb-bump'); void a.offsetWidth; a.classList.add('tb-bump') }
    dp.classList.add('on');
  });
}
addEventListener('resize', () => requestAnimationFrame(tbDrop));
function shellUpdate() {
  const m = $('main'), pg = m && m.dataset.page, cur = TABS[pg] || (location.hash === '#urgent' ? 'urgent' : '');
  $$('.tabbar a').forEach(a => a.setAttribute('aria-current', a.dataset.tab === cur ? 'page' : 'false'));
  requestAnimationFrame(tbDrop);
  // large title → small title in the bar once you scroll past it (iOS), app-bar title (Android)
  const h = m && $('h1', m), t = $('.nav-title');
  if (t) t.textContent = h ? h.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) : '';
  if (shellIO) shellIO.disconnect();
  document.documentElement.classList.remove('title-small');
  if (h && 'IntersectionObserver' in window) { shellIO = new IntersectionObserver(es => document.documentElement.classList.toggle('title-small', !es[0].isIntersecting && es[0].boundingClientRect.top < 0), { rootMargin: '-70px 0px 0px 0px' }); shellIO.observe(h) }
}
let shellIO = null;
document.addEventListener('click', e => { const a = e.target.closest('.tabbar a'); if (a) { buzz(8); if (a.getAttribute('aria-current') === 'page' && a.dataset.tab !== 'urgent') { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }) } } }, true);
// Android: the touch ripple
if (OS === 'android') document.addEventListener('pointerdown', e => {
  const el = e.target.closest('.btn,.tabbar a,.ctile,.gcard,.cf-chip,.pick,.us-n,.icon-btn,.cx-r,.chip a,.gp-next,.cf-nav a'); if (!el || reduce) return;
  const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, sp = document.createElement('span');
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.classList.add('rp-host'); sp.className = 'rp';
  Object.assign(sp.style, { width: d + 'px', height: d + 'px', left: e.clientX - r.left - d / 2 + 'px', top: e.clientY - r.top - d / 2 + 'px' });
  el.append(sp); setTimeout(() => sp.remove(), 650);
}, { passive: true });
// going back slides the other way (iOS) / fades through (Android)
addEventListener('popstate', () => { document.documentElement.dataset.dir = 'back'; setTimeout(() => delete document.documentElement.dataset.dir, 900) });
async function go(url, push = true) {
  let html; if (push) try { history.replaceState({ ...(history.state || {}), y: scrollY }, '') } catch (e) {}   // remember where we were, for Back
  NAVBAR.start();
  try { html = await fetchPage(url) } catch (e) { location.href = url; return } finally { NAVBAR.done() }
  const doc = new DOMParser().parseFromString(html, 'text/html'), nm = $('main', doc);
  if (!nm) { location.href = url; return }
  const swap = () => {
    document.title = doc.title;
    ['description'].forEach(n => { const a = $(`meta[name="${n}"]`), b = $(`meta[name="${n}"]`, doc); a && b && a.setAttribute('content', b.content) });
    const c1 = $('link[rel=canonical]'), c2 = $('link[rel=canonical]', doc); c1 && c2 && (c1.href = c2.href);
    $$('link[rel=alternate][hreflang]').forEach(l => l.remove()); $$('link[rel=alternate][hreflang]', doc).forEach(l => document.head.append(l.cloneNode(true)));
    $$('script[type="application/ld+json"]').forEach(s => s.remove());
    $$('script[type="application/ld+json"]', doc).forEach(s => document.head.append(s.cloneNode(true)));
    document.body.className = doc.body.className;
    $('main').replaceWith(document.adoptNode(nm));
    if (push) history.pushState({}, '', url);
    const h = new URL(url, location.href).hash, back = !push && history.state && history.state.y;
    if (h && $(h)) $(h).scrollIntoView(); else window.scrollTo(0, back || 0);
    initPage($('main')); shellUpdate();
  };
  closeDrawer();
  if (document.startViewTransition && !reduce) await document.startViewTransition(swap).finished.catch(() => {}); else swap();
  $('main').setAttribute('tabindex', '-1'); $('main').focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href]');
  if (a && same(a)) {
    if (bare(a.pathname) === bare(location.pathname) && a.hash) return; // in-page jump
    e.preventDefault(); buzz(); go(loc(a.href));
  }
});
addEventListener('popstate', () => { if (window.__usPop) { window.__usPop = false; return } go(location.href, false) });
// prefetch on hover / first touch so pages appear instantly
const pre = e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && same(a) && a.pathname !== location.pathname) fetchPage(a.href).catch(() => {}) };
document.addEventListener('pointerover', pre, { passive: true });
document.addEventListener('touchstart', pre, { passive: true });


// ---------------- Apply for an open job: 4 chapters (replaces WhatsApp) ----------------
// 1 You · 2 Where & when · 3 Background · 4 Documents. Everything is checked here for speed and again on the server.
// The application goes to the Hub's "Open jobs inquiry" rooms; the team calls the person back.
const OA_T = {
  en: { ch: ['You', 'Where & when', 'Background', 'Documents'], h: 'Apply', hg: 'Send us your application', first: 'First name', last: 'Last name', phone: 'Phone number', hasWa: 'This number has WhatsApp', wa: 'WhatsApp number', email: 'Email', gender: 'Gender', f: 'Female', m: 'Male', born: 'Date of birth', age: n => `Age ${n}`, id: 'National ID number', member: 'I’m a member of Elite Jobs Rwanda', memberP: 'Optional — tick it if you already joined us.',
    live: 'Where do you live?', work: 'Where do you want to work?', district: 'District', sector: 'Sector', anySector: 'Any sector in this district', shift: 'Shift — choose one', shifts: { day: 'Day', night: 'Night', full: 'Full-time', contract: 'Contract' }, avail: 'When are you available?', avails: { today: 'Today', d2: 'In 2 days', w1: 'After a week', w2: 'After 2 weeks', m1: 'After a month', anytime: 'Anytime' }, callt: 'When should we call you?', calltP: 'We call Monday – Saturday, 9:00 – 17:00 (Kigali time).', callts: { am: 'Morning · 9–12', mid: 'Midday · 12–14', pm: 'Afternoon · 14–17', any: 'Any time' }, salary: 'Salary you expect (RWF per month)', salPick: 'Choose a range', salNote: 'Ranges for this kind of job.',
    edu: 'Education', edus: { none: 'No formal school', primary: 'Primary', olevel: 'O-Level (S3)', alevel: 'A-Level (S6)', tvet: 'TVET certificate', diploma: 'Diploma (A1)', bachelor: 'Bachelor’s (A0)', master: 'Master’s or higher' }, school: 'School or field (optional)', exp: 'Work experience', expP: 'Your last jobs, newest first — up to 3.', at: 'Workplace', role: 'Your role', from: 'From', to: 'Until', still: 'I still work here', addJob: 'Add another job', noexp: 'No work experience yet', remove: 'Remove',
    photos: '3 photos of you', photosP: 'Clear photos of you: your face visible, no screenshots, no ID cards or documents. Taking them now with the camera is best.', take: 'Take photo', pick: 'Choose', cv: 'Your CV', cvP: 'Optional — PDF, Word or a photo, up to 1.9 MB.', cvR: 'Needed for this job — PDF, Word or a photo, up to 1.9 MB.', cert: 'Certificate or diploma', certP: 'Optional and private — only our reviewers can open it.', file: 'Choose file', consent: 'This is true, and Elite Jobs Rwanda may use it to find me work.',
    next: 'Continue', back: 'Back', send: 'Send application', sending: 'Sending…', ok: 'Application sent', okp: n => `We’ll call you on ${n}. Keep your phone near you.`, again: 'We already have your application for this — we’ll call you soon.', close: 'Close', err: 'It didn’t send. Check your connection and try again.',
    women: 'Women only — the employer’s requirement', men: 'Men only — the employer’s requirement' },
  rw: { ch: ['Wowe', 'Aho n’igihe', 'Amashuri n’akazi', 'Inyandiko'], h: 'Saba', hg: 'Twoherereze ubusabe bwawe', first: 'Izina', last: 'Irindi zina', phone: 'Nimero ya telefoni', hasWa: 'Iyi nimero ifite WhatsApp', wa: 'Nimero ya WhatsApp', email: 'Email', gender: 'Igitsina', f: 'Gore', m: 'Gabo', born: 'Itariki y’amavuko', age: n => `Imyaka ${n}`, id: 'Nimero y’indangamuntu', member: 'Ndi umunyamuryango wa Elite Jobs Rwanda', memberP: 'Si itegeko — kanda niba usanzwe uri umunyamuryango.',
    live: 'Utuye he?', work: 'Wifuza gukorera he?', district: 'Akarere', sector: 'Umurenge', anySector: 'Umurenge uwo ari wo wose', shift: 'Igihe cy’akazi — hitamo kimwe', shifts: { day: 'Ku manywa', night: 'Nijoro', full: 'Igihe cyose', contract: 'Amasezerano' }, avail: 'Uboneka ryari?', avails: { today: 'Uyu munsi', d2: 'Mu minsi 2', w1: 'Nyuma y’icyumweru', w2: 'Nyuma y’ibyumweru 2', m1: 'Nyuma y’ukwezi', anytime: 'Igihe cyose' }, callt: 'Tuguhamagare ryari?', calltP: 'Duhamagara kuva ku wa Mbere kugeza ku wa Gatandatu, 9:00 – 17:00.', callts: { am: 'Mu gitondo · 9–12', mid: 'Saa sita · 12–14', pm: 'Nyuma ya saa sita · 14–17', any: 'Igihe icyo ari cyo cyose' }, salary: 'Umushahara wifuza (RWF ku kwezi)', salPick: 'Hitamo ingano', salNote: 'Ingano zijyanye n’aka kazi.',
    edu: 'Amashuri', edus: { none: 'Nta mashuri', primary: 'Abanza', olevel: 'O-Level (S3)', alevel: 'A-Level (S6)', tvet: 'Impamyabumenyi ya TVET', diploma: 'Diploma (A1)', bachelor: 'Licence (A0)', master: 'Master cyangwa hejuru' }, school: 'Ishuri cyangwa ibyo wize (si itegeko)', exp: 'Uburambe mu kazi', expP: 'Akazi wakoze, uhereye ku gaheruka — kugeza kuri 3.', at: 'Aho wakoraga', role: 'Icyo wakoraga', from: 'Kuva', to: 'Kugeza', still: 'Ndacyahakora', addJob: 'Ongeraho akandi kazi', noexp: 'Nta burambe ndafite', remove: 'Kuraho',
    photos: 'Amafoto 3 yawe', photosP: 'Amafoto yawe agaragara neza: isura igaragara, nta screenshot, nta ndangamuntu cyangwa izindi nyandiko. Byiza ni ukwifotora ubu.', take: 'Ifotore', pick: 'Hitamo', cv: 'CV yawe', cvP: 'Si itegeko — PDF, Word cyangwa ifoto, kugeza kuri 1.9 MB.', cvR: 'Irakenewe kuri aka kazi — PDF, Word cyangwa ifoto, kugeza kuri 1.9 MB.', cert: 'Impamyabumenyi', certP: 'Si itegeko kandi ni ibanga — abasuzuma bacu bonyine ni bo bayifungura.', file: 'Hitamo dosiye', consent: 'Ibi ni ukuri, kandi Elite Jobs Rwanda ishobora kubikoresha inshakira akazi.',
    next: 'Komeza', back: 'Subira inyuma', send: 'Ohereza ubusabe', sending: 'Birimo koherezwa…', ok: 'Ubusabe bwoherejwe', okp: n => `Tuzaguhamagara kuri ${n}. Gumana telefoni yawe hafi.`, again: 'Ubusabe bwawe twarabubonye — tuzaguhamagara vuba.', close: 'Funga', err: 'Ntibyagenze. Reba interineti wongere ugerageze.',
    women: 'Abagore gusa — ni icyifuzo cy’umukoresha', men: 'Abagabo gusa — ni icyifuzo cy’umukoresha' },
  fr: { ch: ['Vous', 'Lieu et horaires', 'Parcours', 'Documents'], h: 'Postuler', hg: 'Envoyez-nous votre candidature', first: 'Prénom', last: 'Nom', phone: 'Numéro de téléphone', hasWa: 'Ce numéro a WhatsApp', wa: 'Numéro WhatsApp', email: 'E-mail', gender: 'Genre', f: 'Femme', m: 'Homme', born: 'Date de naissance', age: n => `${n} ans`, id: 'Numéro de carte d’identité', member: 'Je suis membre d’Elite Jobs Rwanda', memberP: 'Facultatif — cochez si vous êtes déjà membre.',
    live: 'Où habitez-vous ?', work: 'Où voulez-vous travailler ?', district: 'District', sector: 'Secteur', anySector: 'N’importe quel secteur du district', shift: 'Horaire — un seul choix', shifts: { day: 'Jour', night: 'Nuit', full: 'Temps plein', contract: 'Contrat' }, avail: 'Quand êtes-vous disponible ?', avails: { today: 'Aujourd’hui', d2: 'Dans 2 jours', w1: 'Dans une semaine', w2: 'Dans 2 semaines', m1: 'Dans un mois', anytime: 'À tout moment' }, callt: 'Quand vous appeler ?', calltP: 'Nous appelons du lundi au samedi, 9:00 – 17:00 (heure de Kigali).', callts: { am: 'Matin · 9–12', mid: 'Midi · 12–14', pm: 'Après-midi · 14–17', any: 'N’importe quand' }, salary: 'Salaire souhaité (RWF par mois)', salPick: 'Choisir une fourchette', salNote: 'Fourchettes pour ce type de poste.',
    edu: 'Études', edus: { none: 'Pas d’école', primary: 'Primaire', olevel: 'O-Level (S3)', alevel: 'A-Level (S6)', tvet: 'Certificat TVET', diploma: 'Diplôme (A1)', bachelor: 'Licence (A0)', master: 'Master ou plus' }, school: 'École ou domaine (facultatif)', exp: 'Expérience', expP: 'Vos derniers emplois, le plus récent d’abord — jusqu’à 3.', at: 'Employeur', role: 'Votre poste', from: 'Du', to: 'Au', still: 'J’y travaille encore', addJob: 'Ajouter un emploi', noexp: 'Pas encore d’expérience', remove: 'Retirer',
    photos: '3 photos de vous', photosP: 'Des photos nettes de vous : visage visible, sans capture d’écran, sans pièce d’identité ni document. Le mieux : les prendre maintenant.', take: 'Prendre', pick: 'Choisir', cv: 'Votre CV', cvP: 'Facultatif — PDF, Word ou photo, jusqu’à 1,9 Mo.', cvR: 'Requis pour ce poste — PDF, Word ou photo, jusqu’à 1,9 Mo.', cert: 'Certificat ou diplôme', certP: 'Facultatif et privé — seuls nos recruteurs peuvent l’ouvrir.', file: 'Choisir un fichier', consent: 'C’est exact, et Elite Jobs Rwanda peut l’utiliser pour me trouver du travail.',
    next: 'Continuer', back: 'Retour', send: 'Envoyer la candidature', sending: 'Envoi…', ok: 'Candidature envoyée', okp: n => `Nous vous appellerons au ${n}. Gardez votre téléphone près de vous.`, again: 'Nous avons déjà votre candidature — nous vous appelons bientôt.', close: 'Fermer', err: 'L’envoi a échoué. Vérifiez votre connexion et réessayez.',
    women: 'Femmes uniquement — exigence de l’employeur', men: 'Hommes uniquement — exigence de l’employeur' }
};
const oT = () => OA_T[lang] || OA_T.en;
// Jobs that don't need experience or a CV. Every other opening job asks for a CV. Same list in functions/api.
const NO_CV = /\b(clean(er|ing)?|house ?(keeper|help|girl|boy)|housekeeping|mucoma|maid|security|guard|bouncer|data entry|kitchen (help|helper|porter)|dish ?wash(er)?|car ?wash(er)?|gardener|porter|loader|delivery|rider|usher|promoter)\b/i;
const cvNeeded = ctx => !NO_CV.test(String((ctx && ctx.title) || ''));
const OA_ERR = {
  names: { en: 'Write your first name and your last name.', rw: 'Andika izina n’irindi zina.', fr: 'Écrivez votre prénom et votre nom.' },
  phone: { en: 'Write a Rwandan phone number, like 0788 123 456.', rw: 'Andika nimero yo mu Rwanda, nka 0788 123 456.', fr: 'Écrivez un numéro rwandais, comme 0788 123 456.' },
  wa: { en: 'Your WhatsApp number isn’t a Rwandan number.', rw: 'Nimero ya WhatsApp si iyo mu Rwanda.', fr: 'Le numéro WhatsApp n’est pas rwandais.' },
  email: { en: 'Write a full email address, like name@gmail.com.', rw: 'Andika email yuzuye, nka izina@gmail.com.', fr: 'Écrivez un e-mail complet, comme nom@gmail.com.' },
  emailDomain: { en: 'That email address can’t receive mail. Check the part after @.', rw: 'Iyi email ntishobora kwakira ubutumwa. Reba igice kiri nyuma ya @.', fr: 'Cette adresse ne peut pas recevoir d’e-mails. Vérifiez la partie après @.' },
  emailTemp: { en: 'Use your own email address, not a temporary one.', rw: 'Koresha email yawe bwite, si iy’igihe gito.', fr: 'Utilisez votre propre e-mail, pas une adresse temporaire.' },
  gender: { en: 'Choose your gender.', rw: 'Hitamo igitsina.', fr: 'Choisissez votre genre.' },
  genderJob: { en: g => `This job is for ${g === 'f' ? 'women' : 'men'} only — that is the employer’s requirement. Look at the other open jobs.`, rw: g => `Aka kazi ni ak’${g === 'f' ? 'abagore' : 'abagabo'} gusa — ni icyifuzo cy’umukoresha. Reba indi myanya ifunguye.`, fr: g => `Ce poste est réservé aux ${g === 'f' ? 'femmes' : 'hommes'} — exigence de l’employeur. Regardez les autres offres.` },
  born: { en: 'Check your date of birth — you need to be between 16 and 70.', rw: 'Reba itariki y’amavuko — ugomba kuba ufite imyaka hagati ya 16 na 70.', fr: 'Vérifiez votre date de naissance — entre 16 et 70 ans.' },
  id: { en: 'Your national ID number has 16 digits.', rw: 'Nimero y’indangamuntu igira imibare 16.', fr: 'Le numéro d’identité a 16 chiffres.' },
  live: { en: 'Choose the district and sector where you live.', rw: 'Hitamo akarere n’umurenge utuyemo.', fr: 'Choisissez le district et le secteur où vous habitez.' },
  work: { en: 'Choose the district and sector where you want to work.', rw: 'Hitamo akarere n’umurenge wifuza gukoreramo.', fr: 'Choisissez le district et le secteur où vous voulez travailler.' },
  shift: { en: 'Choose one shift.', rw: 'Hitamo igihe kimwe cy’akazi.', fr: 'Choisissez un horaire.' },
  avail: { en: 'Tick when you are available.', rw: 'Kanda igihe uboneka.', fr: 'Cochez quand vous êtes disponible.' },
  salary: { en: 'Choose the salary range you expect.', rw: 'Hitamo ingano y’umushahara wifuza.', fr: 'Choisissez la fourchette de salaire souhaitée.' },
  edu: { en: 'Choose your education level.', rw: 'Hitamo amashuri wize.', fr: 'Choisissez votre niveau d’études.' },
  exp: { en: 'Add where you worked, or tick “No work experience yet”.', rw: 'Ongeraho aho wakoze, cyangwa ukande “Nta burambe ndafite”.', fr: 'Ajoutez où vous avez travaillé, ou cochez « Pas encore d’expérience ».' },
  expBad: { en: 'Check the workplace, role and dates for each job you listed.', rw: 'Reba aho wakoze, icyo wakoraga n’amatariki.', fr: 'Vérifiez l’employeur, le poste et les dates.' },
  cv: { en: 'Add your CV — a PDF, Word file or a clear photo of it.', rw: 'Ongeraho CV yawe — PDF, Word cyangwa ifoto yayo igaragara neza.', fr: 'Ajoutez votre CV — PDF, Word ou une photo nette.' },
  photos: { en: 'Add 3 real photos of yourself.', rw: 'Ongeraho amafoto 3 nyayo yawe.', fr: 'Ajoutez 3 vraies photos de vous.' },
  consent: { en: 'Tick the box to confirm, then send.', rw: 'Kanda akazu wemeze, hanyuma wohereze.', fr: 'Cochez la case pour confirmer, puis envoyez.' }
};
const OA_X = {
  en: { same: 'Same place as where I live', ready: 'Have these ready', idr: 'your national ID number', ph3: '3 photos of you', cvr: 'your CV', d: 'Day', m: 'Month', y: 'Year', mo: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] },
  rw: { same: 'Aho ntuye ni ho nifuza gukorera', ready: 'Tegura ibi', idr: 'nimero y’indangamuntu yawe', ph3: 'amafoto 3 yawe', cvr: 'CV yawe', d: 'Umunsi', m: 'Ukwezi', y: 'Umwaka', mo: ['Mutarama', 'Gashyantare', 'Werurwe', 'Mata', 'Gicurasi', 'Kamena', 'Nyakanga', 'Kanama', 'Nzeri', 'Ukwakira', 'Ugushyingo', 'Ukuboza'] },
  fr: { same: 'Au même endroit que là où j’habite', ready: 'Préparez', idr: 'votre numéro de carte d’identité', ph3: '3 photos de vous', cvr: 'votre CV', d: 'Jour', m: 'Mois', y: 'Année', mo: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'] }
};
const oX = () => OA_X[lang] || OA_X.en;
// where each mistake is on screen: Continue takes the person to that field and says what to fix right beside it
let oaLastKey = '';
const OA_AT = { names: v => (v.first || '').length < 2 ? 'first' : 'last', phone: 'phone', wa: 'wa', email: 'email', emailTemp: 'email', emailDomain: 'email', gender: 'gender', genderJob: 'gender', born: v => !v.bd ? 'born_d' : !v.bm ? 'born_m' : 'born_y', id: 'idno',
  live: v => v.live_d ? 'live_s' : 'live_d', work: v => v.work_d ? 'work_s' : 'work_d', shift: 'shift', avail: 'avail', salary: '@[data-oa-tray=salary]', edu: 'edu', exp: 'at', expBad: 'at', photos: '@.oa-shots', cv: '@.oa-doc', consent: 'consent' };
function oaFlag(key, msg) {
  const f = $('#oa form'); if (!f || !OA) return; oaUnflag();
  let n = OA_AT[key]; if (typeof n === 'function') n = n(OA.v);
  const el = !n ? null : n[0] === '@' ? $(n.slice(1), f) : $(`[name="${n}"]`, f);
  if (!el) { const e = $('[data-oa-err]'); if (e) e.textContent = msg; return }
  const box = el.closest('.oa-dob, .inq-f, .oa-shots, .oa-doc, .inq-mem, .oa-tog, fieldset') || el;
  box.classList.add('oa-bad'); box.insertAdjacentHTML('afterend', `<p class="oa-fe" role="alert">${esc(msg)}</p>`);
  box.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  if (/^(INPUT|SELECT)$/.test(el.tagName) && !/^(radio|checkbox|file)$/.test(el.type)) setTimeout(() => el.focus({ preventScroll: true }), 350);
}
function oaUnflag() { $$('#oa .oa-fe').forEach(x => x.remove()); $$('#oa .oa-bad').forEach(x => x.classList.remove('oa-bad')) }
// date of birth as three simple lists (a phone calendar means scrolling back many years)
function oaDob(v) {
  const X = oX(), [y0, m0, d0] = String(v.born || '').split('-'), y = v.by || y0 || '', m = v.bm || String(+m0 || ''), d = v.bd || String(+d0 || ''), top = new Date().getFullYear() - 16;
  const o = (val, lab, cur) => `<option value="${val}" ${String(cur) === String(val) ? 'selected' : ''}>${lab}</option>`;
  return `<select name="born_d" aria-label="${X.d}">${o('', X.d, d)}${Array.from({ length: 31 }, (_, i) => o(i + 1, i + 1, d)).join('')}</select>
    <select name="born_m" aria-label="${X.m}">${o('', X.m, m)}${X.mo.map((l, i) => o(i + 1, l, m)).join('')}</select>
    <select name="born_y" aria-label="${X.y}">${o('', X.y, y)}${Array.from({ length: 56 }, (_, i) => o(top - i, top - i, y)).join('')}</select>`;
}
function oaNeed() { const X = oX(); return `<p class="oa-need">${X.ready}: ${[X.idr, X.ph3, cvNeeded(OA.ctx) ? X.cvr : ''].filter(Boolean).join(' · ')}</p>` }
const oE = (k, ...a) => { oaLastKey = k; const v = (OA_ERR[k] || {})[lang] || OA_ERR[k].en; return typeof v === 'function' ? v(...a) : v };

// ---- genuine photos: images only; screenshots, AI-made and filter-app photos are refused ----
// Read from the file itself before it is made smaller: EXIF camera details, editing software, C2PA / IPTC "made by AI" labels.
// Edited, filtered, AI-labelled, converted or camera-less photos are accepted and only marked for the reviewer. Refused: not an image, unreadable, a screenshot, too small, or the same photo twice.
const AI_RX = /trainedAlgorithmicMedia|compositeSynthetic|algorithmicMedia|midjourney|dall[-·.\s]?e|stable[\s_-]?diffusion|adobe firefly|firefly|imagen|openai|chatgpt|leonardo\.ai|ideogram|nightcafe|novelai|comfyui|automatic1111|flux\.1|bing image creator|meta ai|grok/i;
const FILTER_RX = /faceapp|facetune|meitu|beautyplus|beautycam|snapseed|picsart|snapchat|b612|\bsnow\b|vsco|lightroom|photoshop|remini|youcam|airbrush|lensa|prequel|perfect365|retrica|faceu|ulike|picsart|canva|fotor|pixlr/i;
const latin = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return s };
function exifTags(u) {
  // a small EXIF reader: IFD0 Make/Model/Software and the Exif sub-IFD DateTimeOriginal
  const out = {}; let i = 2;
  if (u[0] !== 0xFF || u[1] !== 0xD8) return out;
  while (i < u.length - 4) {
    if (u[i] !== 0xFF) break; const mk = u[i + 1], len = (u[i + 2] << 8) | u[i + 3];
    if (mk === 0xE1 && u[i + 4] === 0x45 && u[i + 5] === 0x78 && u[i + 6] === 0x69 && u[i + 7] === 0x66) {
      const t = i + 10, le = u[t] === 0x49, r16 = o => le ? u[t + o] | (u[t + o + 1] << 8) : (u[t + o] << 8) | u[t + o + 1], r32 = o => le ? (u[t + o] | (u[t + o + 1] << 8) | (u[t + o + 2] << 16) | (u[t + o + 3] << 24)) >>> 0 : ((u[t + o] << 24) | (u[t + o + 1] << 16) | (u[t + o + 2] << 8) | u[t + o + 3]) >>> 0;
      const str = (o, n) => { let s = ''; for (let k = 0; k < n - 1 && t + o + k < u.length; k++) { const c = u[t + o + k]; if (!c) break; s += String.fromCharCode(c) } return s.trim() };
      const ifd = (o, want) => { const n = r16(o); for (let k = 0; k < n && k < 300; k++) { const e = o + 2 + k * 12, tag = r16(e), cnt = r32(e + 4), val = cnt > 4 ? r32(e + 8) : e + 8; if (want[tag]) out[want[tag]] = tag === 0x8769 ? r32(e + 8) : str(val, cnt) } };
      try { ifd(r32(4), { 0x010F: 'make', 0x0110: 'model', 0x0131: 'software', 0x8769: 'exif' }); if (out.exif) ifd(out.exif, { 0x9003: 'taken' }); } catch (e) {}
      return out;
    }
    if (mk === 0xDA) break; i += 2 + len;
  }
  return out;
}
async function photoCheck(file, seen) {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type || '') && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name || '')) return { ok: false, why: 'type' };
  if (/screen ?shot|screenshot|screen_shot|capture d.?écran/i.test(file.name || '')) return { ok: false, why: 'screenshot' };
  const head = new Uint8Array(await file.slice(0, Math.min(file.size, 600e3)).arrayBuffer()), tail = file.size > 600e3 ? new Uint8Array(await file.slice(-150e3).arrayBuffer()) : new Uint8Array(0);
  const txt = latin(head) + latin(tail);
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', head.subarray(0, 200e3)))).slice(0, 12).join('.');
  if (seen.includes(hash)) return { ok: false, why: 'same' };
  const flags = [];   // kept for the human reviewer; they never block an upload
  if (AI_RX.test(txt) || /tEXtparameters[\s\S]{0,400}(Steps|Sampler|CFG scale)/.test(txt)) flags.push('ai-label');
  if (/screenshot|screen capture|iOS Screenshot/i.test(txt)) return { ok: false, why: 'screenshot' };
  const ex = exifTags(head), soft = (ex.software || '') + ' ' + txt.slice(0, 4000);
  if (FILTER_RX.test(ex.software || '') || /<xmp:CreatorTool>[^<]*(faceapp|facetune|meitu|snapseed|picsart|snapchat|lightroom|photoshop|remini|lensa)/i.test(txt)) flags.push('edited');
  const camera = [ex.make, ex.model].filter(Boolean).join(' ').replace(/\s+/g, ' ').slice(0, 60);
  let w = 0, h = 0; try { const b = await createImageBitmap(file); w = b.width; h = b.height; b.close && b.close() } catch (e) { return { ok: false, why: 'read' } }
  if (Math.min(w, h) < 480) return { ok: false, why: 'small' };
  void soft;
  return { ok: true, hash, camera, taken: (ex.taken || '').slice(0, 16), flags: camera ? flags : ['no-camera', ...flags] };
}
const PH_WHY = {
  type: { en: 'That isn’t a photo. Use a JPG photo of yourself.', rw: 'Iyo si ifoto. Koresha ifoto yawe ya JPG.', fr: 'Ce n’est pas une photo. Utilisez une photo JPG de vous.' },
  screenshot: { en: 'This looks like a screenshot or a saved picture. Take a real photo with the camera.', rw: 'Iyi isa na screenshot cyangwa ifoto yabitswe. Ifotore ukoresheje kamera.', fr: 'Ça ressemble à une capture d’écran. Prenez une vraie photo avec l’appareil.' },
  small: { en: 'This photo is too small. Use a clearer photo.', rw: 'Iyi foto ni nto cyane. Koresha ifoto igaragara neza.', fr: 'Photo trop petite. Utilisez une photo plus nette.' },
  same: { en: 'You already added this photo. Use 3 different photos.', rw: 'Iyi foto wayishyizemo. Koresha amafoto 3 atandukanye.', fr: 'Photo déjà ajoutée. Utilisez 3 photos différentes.' },
  read: { en: 'This photo couldn’t be opened. Try another one, or take a new photo.', rw: 'Iyi foto ntiyafunguka. Gerageza indi.', fr: 'Impossible d’ouvrir cette photo. Essayez-en une autre.' }
};
const phWhy = k => (PH_WHY[k] || PH_WHY.read)[lang] || PH_WHY[k].en;

// salary ranges (RWF per month). Each job shows only the ranges that make sense for it:
// cleaning up to 120,000; hospitality (waiter, waitress, cashier, counter, bar…) up to 250,000; managers, supervisors, office: all.
// Admin can set a job's highest range in the Hub (Website jobs → Highest salary range).
const SAL = [[0, 50000], [40000, 100000], [70000, 120000], [100000, 150000], [150000, 200000], [180000, 250000], [250000, 0]];
const salLabel = r => r[1] ? `${r[0].toLocaleString('en-US')} – ${r[1].toLocaleString('en-US')}` : `${r[0].toLocaleString('en-US')} ${lang === 'rw' ? 'no hejuru' : lang === 'fr' ? 'et plus' : 'and above'}`;
function salCap(c) {
  if (c.salmax !== undefined && c.salmax !== '') return Number(c.salmax) || 0;      // set by Admin on the job (0 = no limit)
  const t = String(c.title || '').toLowerCase(), cat = String(c.catId || c.cat || '').toLowerCase();
  if (/manager|supervisor|head |chef|accountant|engineer|developer|officer|administrator|coordinator/.test(t)) return 0;
  if (/clean|housekeep|maid|laundry|gardener|nanny|house ?help|cleaning/.test(t + ' ' + cat)) return 120000;
  if (/waiter|waitress|bar(man|maid|tender)?|cashier|counter|reception|cook|kitchen|server|host|hospitality/.test(t + ' ' + cat)) return 250000;
  return 0;
}
const salAllowed = c => { const cap = salCap(c); return SAL.map((r, i) => [r, i]).filter(([r]) => !cap || (r[1] && r[1] <= cap)) };
let OA = null, oaFocus = null, RWGEO = null;
const oaGeo = () => RWGEO ? Promise.resolve(RWGEO) : fetch('/rw.json').then(r => r.json()).then(d => (RWGEO = d));
function oaDistricts(sel) { return `<option value="">—</option>` + (RWGEO || []).map(p => `<optgroup label="${esc(p.p)}">${p.d.map(d => `<option ${d.n === sel ? 'selected' : ''}>${esc(d.n)}</option>`).join('')}</optgroup>`).join('') }
function oaSectors(d, sel, any) { const x = (RWGEO || []).flatMap(p => p.d).find(y => y.n === d); return `<option value="">—</option>${any ? `<option value="any" ${sel === 'any' ? 'selected' : ''}>${esc(oT().anySector)}</option>` : ''}` + (x ? x.s.map(s => `<option ${s === sel ? 'selected' : ''}>${esc(s)}</option>`).join('') : '') }
function oaEl() {
  let el = $('#oa'); if (el) return el;
  el = document.createElement('div'); el.id = 'oa'; el.className = 'oa'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="oa-bg" data-oa-close></div><form class="oa-in" role="dialog" aria-modal="true" aria-labelledby="oa-t" novalidate><i class="inq-grab" aria-hidden="true"></i></form>`;
  document.body.append(el);
  el.addEventListener('click', oaClick); el.addEventListener('change', oaChange); el.addEventListener('input', oaInput);
  $('form', el).addEventListener('submit', e => { e.preventDefault(); oaNext() });
  return el;
}

// ---------------- Job view: the full job before anyone applies (opening jobs, positions and urgent jobs) ----------------
// Made from the position name with /jobguide.js. The employer's own details (pay, place, openings, rules, description)
// always come from the real post and are shown first; the rest describes this kind of work in general.
const JV_CAT = { hosp: 'Hospitality & food', clean: 'Cleaning & household', secur: 'Security', drive: 'Driving & logistics', tech: 'IT & technology', fin: 'Finance & accounting', sales: 'Sales & marketing', health: 'Health & care', build: 'Construction & trades', edu: 'Education & childcare', office: 'Office & administration', gen: 'Other' };
const JV_T = {
  en: { duty: 'What you will do', def: 'Definition', also: 'Also called', rel: 'Related jobs', relP: 'See also — tap one to read its entry.', payc: 'Pay & conditions', payNone: 'Pay is agreed with the employer — we tell you when we call.', contents: 'Contents', job: 'job', duties2: 'Duties', skills2: 'Skills', about: 'About the job', employer: 'From the employer', duties: 'Responsibilities', req: 'Requirements', must: 'Must have', nice: 'Nice to have', quals: 'Qualifications', skills: 'Skills', day: 'A typical day', cond: 'Working conditions', wear: 'What to wear to the interview', match: 'How you match', matchP: 'Tick what is true for you. Only you see this.', iv: 'Interview prep', ivP: 'Questions employers often ask for this job — tap one for a tip.', call: 'What we will ask when we call you', bring: 'What to bring', how: 'How to apply', path: 'Where it can lead', apply: 'Apply now', save: 'Save', share: 'Share', close: 'Close', note: 'This page describes this kind of work in general. The employer’s exact tasks, pay and hours are confirmed when we call you.', pay: 'Pay', open: 'openings', ends: 'Ends in', lvl: { 'Entry level': 'Entry level', 'Experienced': 'Experienced', 'Leadership': 'Leadership' }, w: 'Women only — employer’s requirement', m: 'Men only — employer’s requirement', cv: 'CV required', dip: 'Diploma required', neg: 'Negotiable', ben: 'Benefits', steps: ['Read this page so you know the job well', 'Press Apply and fill in the form — it takes a few minutes', 'We call you to talk about the job', 'Come for your interview at our office, BK Arena', 'If it is a fit, we introduce you to the employer'], m0: 'Switch on what is true for you below.', mAll: 'You match all the must-haves — apply now.', mSome: n => `You match ${n} — apply anyway; we will talk about the rest.`, mNone: 'Apply anyway if you are willing to learn — we will talk about it.' },
  fr: { duty: 'Ce que vous ferez', def: 'Définition', also: 'Aussi appelé', rel: 'Métiers liés', relP: 'Voir aussi — touchez-en un pour lire sa fiche.', payc: 'Salaire et conditions', payNone: 'Le salaire est fixé avec l’employeur — nous vous le disons au téléphone.', contents: 'Sommaire', job: 'métier', duties2: 'Missions', skills2: 'Compétences', about: 'Le poste', employer: 'De l’employeur', duties: 'Responsabilités', req: 'Exigences', must: 'Indispensable', nice: 'Un plus', quals: 'Qualifications', skills: 'Compétences', day: 'Une journée type', cond: 'Conditions de travail', wear: 'Tenue pour l’entretien', match: 'Votre profil', matchP: 'Cochez ce qui est vrai pour vous. Vous seul le voyez.', iv: 'Préparer l’entretien', ivP: 'Questions fréquentes pour ce poste — touchez-en une pour un conseil.', call: 'Ce que nous vous demanderons au téléphone', bring: 'À apporter', how: 'Comment postuler', path: 'Évolution possible', apply: 'Postuler', save: 'Enregistrer', share: 'Partager', close: 'Fermer', note: 'Cette page décrit ce type de travail en général. Les tâches, le salaire et les horaires exacts sont confirmés lors de notre appel.', pay: 'Salaire', open: 'postes', ends: 'Fin dans', lvl: { 'Entry level': 'Débutant', 'Experienced': 'Expérimenté', 'Leadership': 'Encadrement' }, w: 'Femmes uniquement — exigence de l’employeur', m: 'Hommes uniquement — exigence de l’employeur', cv: 'CV requis', dip: 'Diplôme requis', neg: 'Négociable', ben: 'Avantages', steps: ['Lisez cette page pour bien connaître le poste', 'Touchez Postuler et remplissez le formulaire', 'Nous vous appelons pour parler du poste', 'Venez à l’entretien à notre bureau, BK Arena', 'Si cela correspond, nous vous présentons à l’employeur'], m0: 'Activez ci-dessous ce qui est vrai pour vous.', mAll: 'Vous avez tout l’indispensable — postulez.', mSome: n => `Vous en avez ${n} — postulez quand même ; nous parlerons du reste.`, mNone: 'Postulez si vous êtes prêt à apprendre — nous en parlerons.' },
  rw: { duty: 'Ibyo uzakora', def: 'Igisobanuro', also: 'Andi mazina', rel: 'Indi myuga ifitanye isano', relP: 'Reba na — kanda umwe usome ibisobanuro byawo.', payc: 'Umushahara n’uko akazi gakorwa', payNone: 'Umushahara wumvikanwaho n’umukoresha — tuzakubwira tuguhamagaye.', contents: 'Ibirimo', job: 'umwuga', duties2: 'Inshingano', skills2: 'Ubumenyi', about: 'Ibyerekeye akazi', employer: 'Ibivuye ku mukoresha', duties: 'Inshingano', req: 'Ibisabwa', must: 'Ni ngombwa', nice: 'Byiyongera', quals: 'Amashuri n’impamyabumenyi', skills: 'Ubumenyi', day: 'Umunsi usanzwe', cond: 'Uko akazi gakorwa', wear: 'Uko wambara ku kiganiro', match: 'Uko uhuye n’akazi', matchP: 'Hitamo ibikureba. Ni wowe wenyine ubibona.', iv: 'Kwitegura ikiganiro', ivP: 'Ibibazo bikunze kubazwa kuri aka kazi — kanda kimwe ubone inama.', call: 'Ibyo tuzakubaza tuguhamagaye', bring: 'Ibyo uzazana', how: 'Uko usaba', path: 'Aho kakugeza', apply: 'Saba ubu', save: 'Bika', share: 'Sangiza', close: 'Funga', note: 'Iyi paji isobanura ubwoko bw’aka kazi muri rusange. Imirimo nyayo, umushahara n’amasaha byemezwa iyo tuguhamagaye.', pay: 'Umushahara', open: 'imyanya', ends: 'Birangira mu', lvl: { 'Entry level': 'Utangira', 'Experienced': 'Ufite uburambe', 'Leadership': 'Umuyobozi' }, w: 'Abagore gusa — icyifuzo cy’umukoresha', m: 'Abagabo gusa — icyifuzo cy’umukoresha', cv: 'CV irasabwa', dip: 'Impamyabumenyi irasabwa', neg: 'Biganirwaho', ben: 'Ibindi uhabwa', steps: ['Soma iyi paji umenye akazi neza', 'Kanda Saba wuzuze ifishi', 'Turaguhamagara tuvugane ku kazi', 'Uza ku kiganiro ku biro byacu, BK Arena', 'Niba bihuye, tukumenyekanisha ku mukoresha'], m0: 'Hitamo hasi ibikureba.', mAll: 'Wujuje ibya ngombwa byose — saba ubu.', mSome: n => `Wujuje ${n} — saba nubwo; ibindi tuzabiganiraho.`, mNone: 'Saba niba witeguye kwiga — tuzabiganiraho.' }
};
const jvT = () => JV_T[lang] || JV_T.en;
let JV = null;
function jvGuide() {
  if (window.EJGUIDE) return Promise.resolve(window.EJGUIDE);
  if (jvGuide.p) return jvGuide.p;
  const v = (($('script[src*="app.js"]') || {}).src || '').split('?')[1] || '';
  return (jvGuide.p = new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/jobguide.js' + (v ? '?' + v : ''); s.onload = () => ok(window.EJGUIDE); s.onerror = no; document.head.append(s) }));
}
// which known position and field a title belongs to
function jvFind(title, hint) {
  const n = ejNorm(title); let hit = EJ_POS_ALL.find(x => ejNorm(x.n) === n);
  if (!hit) { const t = ' ' + n.split(' ').map(ejStem).join(' ') + ' '; let best = null;
    EJ_POS_ALL.forEach(x => { const w = ejNorm(x.n).split(' ').map(ejStem); if (w.every(k => t.includes(' ' + k + ' ')) && (!best || w.length > best.w)) best = { x, w: w.length } }); hit = best && best.x }
  return { name: hit ? hit.n : String(title || '').trim(), field: hit ? hit.c : (hint || 'Other') };
}
function jvMoney(m, T) {
  if (!m) return ''; const f = v => Number(v).toLocaleString('en-US');
  const per = { month: '/ month', day: '/ day', hour: '/ hour', week: '/ week', year: '/ year', shift: '/ shift' }[m.per] || '';
  const c = curOf(m), s = m.salMin && m.salMax ? `${f(m.salMin)}–${f(m.salMax)} ${c}` : m.salMax ? `up to ${f(m.salMax)} ${c}` : m.salMin ? `from ${f(m.salMin)} ${c}` : '';
  return s ? `${s} ${per}${m.neg ? ' · ' + T.neg : ''}` : (m.neg ? T.neg : '');
}
// ctx: { title, kind: 'position'|'job'|'urgent', job?, post? } — go() opens the application form
async function jvOpen(ctx, go) {
  let G; try { G = await jvGuide() } catch (e) { return go() }   // the guide never blocks applying
  const T = jvT(), p = ctx.post, m = (p && p.meta) || {}, job = ctx.job;
  const titles = p && p.positions && p.positions.length ? p.positions.map(x => typeof x === 'string' ? x : (x.t || x.title || x.n || '')).filter(Boolean) : [];
  const base = titles[0] || ctx.title || (p && (p.role || p.title)) || '';
  const fieldHint = p ? JV_CAT[m.cat] : job ? ((window.CAREERS || []).find(c => c.u === job.k) || {}).n : '';
  const where = jvFind(base, fieldHint), g = G.build(where.name, where.field);
  const rules = (p && p.rules) || {}, gender = p ? rules.gender : (job && job.g) || '';
  const place = ((p && (m.loc || p.place)) || (job && job.l) || 'Kigali') + (p && p.country && p.country !== 'RW' ? ', ' + ctryName(p.country) : '');
  const photo = (job && job.i) ? job.i + '?auto=format&fit=crop&w=1200&q=70' : (p && p.img) || '';
  const title = p ? p.title : g.title;
  // App Store–style info strip: only real facts
  const info = [];
  if (p && p.expires) info.push(['ends', T.ends.replace(/ in$| dans$| mu$/i, '') , leftTxt(p.expires - Date.now()), 'hot']);
  { const k = v => v >= 1e6 ? (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'K' : String(v), per = { month: '/ month', day: '/ day', hour: '/ hour', week: '/ week', year: '/ year', shift: '/ shift' }[m.per] || '';
    const sp = m.salMin && m.salMax ? k(m.salMin) + '–' + k(m.salMax) : m.salMax ? '≤ ' + k(m.salMax) : m.salMin ? k(m.salMin) + '+' : '';
    if (sp) info.push(['pay', T.pay, sp + ' ' + curOf(m) + ' ' + per]); else if (m.neg) info.push(['pay', T.pay, T.neg]); }
  info.push(['lvl', 'Level', T.lvl[g.level] || g.level]);
  if (m.openings > 0) info.push(['open', T.open.replace(/^./, c => c.toUpperCase()), String(m.openings)]);
  if (m.type) info.push(['type', 'Type', m.type]);
  info.push(['where', 'Where', place]);
  const flags = [];
  if (gender === 'f' || gender === 'm') flags.push(gender === 'f' ? T.w : T.m);
  if (rules.cv) flags.push(T.cv); if (rules.dip) flags.push(T.dip);
  const rows = (a, cls) => `<ul class="jv-group${cls ? ' ' + cls : ''}">${a.map(x => `<li><i aria-hidden="true"></i><span>${esc(x)}</span></li>`).join('')}</ul>`;
  const head = (k, ic, txt) => `<div class="jv-sh"><span class="jv-tile t-${k}" aria-hidden="true">${JV_ICONS[ic]}</span><h3>${esc(txt)}</h3></div>`;
  const emp = p ? [m.desc || p.text ? `<p class="jv-p">${esc(m.desc || p.text)}</p>` : '', (m.duties || []).length ? `<h4>${esc(T.duty || 'What you will do')}</h4>${rows(m.duties)}` : '', (m.req || []).length ? `<h4>${esc(T.req)}</h4>${rows(m.req)}` : '', (m.ben || []).length ? `<h4>${esc(T.ben)}</h4><div class="jv-tags">${m.ben.map(b => `<span>${esc(b)}</span>`).join('')}</div>` : '', m.exp || m.edu ? `<p class="jv-mini">${[m.exp, m.edu].filter(Boolean).map(esc).join(' · ')}</p>` : ''].join('') : '';
  const saveId = job ? job.id : (!p && ctx.kind === 'position') ? (() => { const c = (window.CAREERS || []).find(x => x.n === where.field); return c ? 'p:' + c.u + '|' + where.name : '' })() : '';
  // dictionary entry: the same numbered order for every job
  const also = EJ_POS_ALL.filter(x => x.n.toLowerCase() !== where.name.toLowerCase() && g.famId >= 0 && G.build(x.n, x.c).famId === g.famId).map(x => x.n);
  const seen = new Set([where.name.toLowerCase(), ...also.map(x => x.toLowerCase())]);
  const rel = g.path.filter(x => !seen.has(x.toLowerCase()) && EJ_POS_ALL.some(y => y.n.toLowerCase() === x.toLowerCase().split(' / ')[0])).map(x => x.split(' / ')[0])
    .concat(EJ_POS_ALL.filter(x => x.c === where.field && !seen.has(x.n.toLowerCase())).map(x => ({ n: x.n, d: Math.abs(G.build(x.n, x.c).famId - g.famId) })).sort((a, b) => a.d - b.d || a.n.localeCompare(b.n)).map(x => x.n)).filter((x, k, a) => a.indexOf(x) === k).slice(0, 8);
  const payTxt = jvMoney(m, T);
  const S = [['def', T.def], ['duties', T.duties2], ['req', T.req], ['skills', T.skills2], ['day', T.day], ['pay', T.payc], ['match', T.match], ['iv', T.iv], ['how', T.how], ['path', T.path], ['rel', T.rel]];
  const no = k => S.findIndex(x => x[0] === k) + 1;
  const sec = (k, body, extra) => `<section class="jv-card${extra || ''}" id="jv-${k}"><div class="jv-sh"><span class="jv-num t-${k}" aria-hidden="true">${no(k)}</span><h3>${esc(S[no(k) - 1][1])}</h3></div>${body}</section>`;
  const senses = a => `<ol class="jv-group jv-senses">${a.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ol>`;
  const el = jvEl();
  $('.jv-in', el).innerHTML = `
  <i class="jv-grab" aria-hidden="true"></i>
  <header class="jv-top"><button type="button" class="jv-x" data-jv-close aria-label="${esc(T.close)}">${JV_X}</button>
    <p class="jv-bart" aria-hidden="true">${esc(title)}</p>
    <div class="jv-acts">${saveId ? `<button type="button" class="jv-ic" data-save="${esc(saveId)}" aria-pressed="false" aria-label="${esc(T.save)}">${HEART}</button>` : ''}<button type="button" class="jv-ic" data-jv-share aria-label="${esc(T.share)}">${JV_SHARE}</button></div></header>
  <div class="jv-scroll">
   <section class="jv-hero${photo ? ' has-ph' : ''}">${photo ? `<img src="${esc(photo)}" alt="" decoding="async">` : '<span class="jv-orb" aria-hidden="true"></span>'}
    <div class="jv-ht"><h2 id="jv-t">${esc(title)}</h2>
    <p class="jv-pos"><i>${esc(T.job)}</i> · ${esc(where.field)} · ${esc(T.lvl[g.level] || g.level)}</p>${titles.length > 1 ? `<p class="jv-k2">${titles.map(esc).join(' · ')}</p>` : ''}
    ${flags.length ? `<div class="jv-flags">${flags.map(f => `<span>${esc(f)}</span>`).join('')}</div>` : ''}</div></section>
   <div class="jv-info" role="list">${info.map(([k, l, v, hot]) => `<div class="jv-cell${hot ? ' hot' : ''}" role="listitem"><small>${esc(l)}</small><b>${esc(v)}</b></div>`).join('')}</div>
   <nav class="jv-nav" aria-label="${esc(T.contents)}"><div class="jv-navin">${S.map(([k, l], n) => `<a href="#jv-${k}" data-jv-go="${k}"><b>${n + 1}</b>${esc(l)}</a>`).join('')}</div></nav>
   ${emp ? `<section class="jv-card jv-emp"><div class="jv-sh"><span class="jv-tile t-emp" aria-hidden="true">${JV_ICONS.brief}</span><h3>${esc(T.employer)}</h3></div>${emp}</section>` : ''}
   ${sec('def', `<p class="jv-lead">${esc(g.overview)}</p>${also.length ? `<div class="jv-also"><h4>${esc(T.also)}</h4><div class="jv-tags">${also.slice(0, 8).map(x => `<button type="button" data-jv-rel="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>` : ''}`)}
   ${sec('duties', senses(g.responsibilities))}
   ${sec('req', `<h4>${esc(T.must)}</h4>${rows(g.mustHave, 'must')}<h4>${esc(T.nice)}</h4>${rows(g.niceToHave, 'soft')}<h4>${esc(T.quals)}</h4><p class="jv-p">${esc(g.qualifications)}</p>`)}
   ${sec('skills', `<div class="jv-tags">${g.skills.map(x => `<span>${esc(x)}</span>`).join('')}</div>`)}
   ${sec('day', `<ol class="jv-time">${g.day.map(d => `<li><span>${esc(d)}</span></li>`).join('')}</ol>`)}
   ${sec('pay', `${payTxt || m.type || (m.ben || []).length ? `<dl class="jv-dl">${payTxt ? `<dt>${esc(T.pay)}</dt><dd>${esc(payTxt)}</dd>` : ''}${m.type ? `<dt>Type</dt><dd>${esc(m.type)}</dd>` : ''}${(m.ben || []).length ? `<dt>${esc(T.ben)}</dt><dd>${m.ben.map(esc).join(', ')}</dd>` : ''}</dl>` : ''}${payTxt ? '' : `<p class="jv-p jv-paynote">${esc(T.payNone)}</p>`}<h4>${esc(T.cond)}</h4>${rows(g.conditions, 'soft')}`)}
   ${sec('match', `<div class="jv-ringrow"><svg class="jv-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" class="trk"/><circle cx="60" cy="60" r="50" class="val" pathLength="100" stroke-dasharray="0 100" data-jv-ring/></svg>
       <div><b class="jv-pct" data-jv-pct>0%</b><p class="jv-fitr" data-jv-fitr aria-live="polite">${esc(T.m0)}</p></div></div>
     <p class="jv-mini">${esc(T.matchP)}</p>
     <div class="jv-group jv-fit">${g.mustHave.map((x, i) => `<label><span>${esc(x)}</span><input type="checkbox" role="switch" data-jv-fit="${i}"><i class="jv-sw" aria-hidden="true"></i></label>`).join('')}</div>`)}
   ${sec('iv', `<p class="jv-mini">${esc(T.ivP)}</p><div class="jv-qs">${g.interview.map(x => `<details class="jv-q"><summary><span>${esc(x.q)}</span><i aria-hidden="true">${JV_CHEV}</i></summary><p>${esc(x.a)}</p></details>`).join('')}</div>
     <h4>Tips</h4>${rows(g.tips, 'soft')}<h4>${esc(T.wear)}</h4><p class="jv-p">${esc(g.wear)}</p>`)}
   ${sec('how', `<ol class="jv-time steps">${T.steps.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ol><h4>${esc(T.call)}</h4>${rows(g.callAsks, 'soft')}<h4>${esc(T.bring)}</h4>${rows(g.bring, 'soft')}`)}
   ${sec('path', `<div class="jv-path">${g.path.map((x, i) => `<span${i === g.path.length - 1 ? ' class="top"' : ''}>${esc(x)}</span>`).join('<i aria-hidden="true"></i>')}</div>`)}
   ${rel.length ? sec('rel', `<p class="jv-mini">${esc(T.relP)}</p><div class="jv-group jv-links">${rel.map(x => `<button type="button" data-jv-rel="${esc(x)}"><span>${esc(x)}</span>${JV_CHEV}</button>`).join('')}</div>`) : ''}
   <p class="jv-note">${esc(T.note)}</p>
  </div>
  <footer class="jv-foot"><button type="button" class="jv-apply" data-jv-apply><span>${esc(T.apply)}</span>${JV_ARROW}</button></footer>`;
  JV = { go, ctx, title, g, url: job ? location.origin + '/jobs/' + job.id + '/' : p ? shUrl(p) : location.origin + '/p/' + encodeURIComponent(String(title).replace(/ /g, '-')) };   // every job shares its own link, never the whole field
  syncSaved(el);
  const sc = $('.jv-scroll', el), hero = $('.jv-hero', el);
  sc.onscroll = () => { el.classList.toggle('scrolled', sc.scrollTop > hero.offsetHeight - 70) };
  lastFocus = document.activeElement;
  el.classList.remove('scrolled'); el.classList.add('on'); el.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
  sc.scrollTop = 0; setTimeout(() => $('.jv-x', el).focus({ preventScroll: true }), 60);
  try { history.pushState({ jv: 1 }, '') } catch (e) {}
}
const JV_CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
const JV_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const JV_ICONS = (() => { const s = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`; return {
  brief: s('<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/>'),
  info: s('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.2"/>'), list: s('<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2"/>'),
  star: s('<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>'), clock: s('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  target: s('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>'), chat: s('<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 20 12z"/>'),
  send: s('<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>'), up: s('<path d="M4 17l6-6 4 4 6-8"/><path d="M14 7h6v6"/>') } })();
const JV_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const JV_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
const JV_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>';
const JV_TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const I_MSG_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
function jvEl() {
  let el = $('#jv'); if (el) return el;
  el = document.createElement('div'); el.id = 'jv'; el.className = 'jv'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="jv-bg" data-jv-close></div><div class="jv-in" role="dialog" aria-modal="true" aria-labelledby="jv-t"></div>';
  document.body.append(el);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-jv-close],[data-jv-apply],[data-jv-share],[data-jv-go],[data-jv-rel]'); if (!b) return;
    if (b.matches('[data-jv-rel]')) { buzz(6); const t = b.dataset.jvRel; try { if (history.state && history.state.jv) history.replaceState(null, '') } catch (x) {} return jvOpen({ title: t, kind: 'position' }, () => openApp(t, 'position')) }
    if (b.matches('[data-jv-close]')) return jvClose();
    if (b.matches('[data-jv-go]')) { e.preventDefault(); const s = $('#jv-' + b.dataset.jvGo, el); if (s) s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); return }
    if (b.matches('[data-jv-share]')) { const t = JV.title; const d = { title: t + ' — Elite Jobs Rwanda', text: t + ' — Elite Jobs Rwanda', url: JV.url }; if (navigator.share) navigator.share(d).catch(() => {}); else { try { navigator.clipboard.writeText(d.url); toast('Link copied') } catch (x) {} } return }
    if (b.matches('[data-jv-apply]')) { buzz(10); const go = JV.go; jvClose(true, true); try { if (history.state && history.state.jv) history.replaceState(null, '') } catch (x) {} return go() }
  });
  el.addEventListener('change', e => { if (!e.target.matches('[data-jv-fit]')) return; const all = $$('[data-jv-fit]', el), n = all.filter(i => i.checked).length, T = jvT(), pc = Math.round(n / all.length * 100);
    $('[data-jv-fitr]', el).textContent = n === all.length ? T.mAll : n ? T.mSome(n + ' / ' + all.length) : T.mNone; $('[data-jv-pct]', el).textContent = pc + '%'; $('[data-jv-ring]', el).setAttribute('stroke-dasharray', pc + ' 100'); el.classList.toggle('full', n === all.length); buzz(n === all.length ? [8, 40, 12] : 4) });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('on')) jvClose() });
  addEventListener('popstate', () => { if (el.classList.contains('on')) jvClose(true, true) });
  return el;
}
function jvClose(silent, fromPop) {
  const el = $('#jv'); if (!el || !el.classList.contains('on')) return;
  el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  if (!fromPop) { try { if (history.state && history.state.jv) history.back() } catch (e) {} }
  if (!silent && lastFocus) try { lastFocus.focus({ preventScroll: true }) } catch (e) {}
}

function openInq(title, kind) { return openApp(title, kind) }
// "apply with my profile": the account's name and phone fill the form; what this person typed before still wins
function acPre() { let a = null; try { a = JSON.parse(localStorage.getItem('ej-acct') || 'null') } catch (e) {} if (!a) return {}; const [first, ...rest] = String(a.name || '').split(' '); return { first: first || '', last: rest.join(' '), phone: a.phone || '', email: a.email || '' } }
function openApp(title, kind) {
  if (!signedIn()) return needSignIn({ t: 'open', title: title || '', kind: kind || '' });
  const el = oaEl(), job = title && (window.JOBS || []).find(j => j.t === title);
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('ej-me2') || '{}') } catch (e) {}
  OA = { step: 0, ctx: job ? { kind: 'job', job: job.id, title: job.t, cat: job.c, catId: job.k || '', loc: job.l || 'Kigali', img: job.i || '', g: job.g || '', salmax: job.sm === undefined ? '' : job.sm } : title ? { kind: kind || 'position', title } : { kind: 'general', title: 'General application' },
    v: Object.assign({ hasWa: true, exp: [{}], avail: [] }, acPre(), saved), photos: [null, null, null], checks: [null, null, null], cv: null, cert: null, busy: false, done: null };
  oaFocus = document.activeElement;
  el.classList.add('on'); el.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; buzz([3, 40, 3]);
  try { history.pushState({ oa: 1 }, '') } catch (e) {}
  oaDraftLoad();
  oaGeo().catch(() => {}).finally(() => { oaRender(); afOpen(); setTimeout(() => { const f = $('#oa input:not([type=hidden]),#oa select'); f && f.focus({ preventScroll: true }) }, 80) });
  oaRender();
}
let oaBack = false;
function oaClose(fromBack) {
  const el = $('#oa'); if (!el || !el.classList.contains('on')) return;
  oaKeep(); el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  if (!fromBack) { try { if (history.state && history.state.oa) { oaBack = true; history.back() } } catch (e) {} }
  oaFocus && oaFocus.focus && oaFocus.focus({ preventScroll: true });
}
// remember the easy fields on this phone (never the ID number, files or photos)
function oaKeep() { if (!OA || OA.noKeep) return; oaDraft(); const v = OA.v; try { localStorage.setItem('ej-me2', JSON.stringify({ first: v.first, last: v.last, phone: v.phone, hasWa: v.hasWa, wa: v.wa, email: v.email, gender: v.gender, born: v.born, member: v.member, live_d: v.live_d, live_s: v.live_s, same: v.same, edu: v.edu, school: v.school })) } catch (e) {} }
const oaAge = b => { if (!/^\d{4}-\d{2}-\d{2}$/.test(b || '')) return 0; return Math.floor((Date.now() - Date.parse(b)) / 31557600000) };
function oaRender() { oaRender0(); if (OA && OA.filled && OA.step === 0) afBanner($('#oa form'), OA.filled) }
function oaRender0() {
  const el = $('#oa'); if (!el || !OA) return; const T = oT(), v = OA.v, c = OA.ctx, f = $('form', el), s = OA.step;
  if (OA.done) { f.innerHTML = `<i class="inq-grab" aria-hidden="true"></i><div class="inq-done"><span class="inq-tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><h2>${esc(OA.done.again ? '✓' : T.ok)}</h2><p>${esc(OA.done.again ? T.again : T.okp(OA.done.nice))}</p><button class="btn btn-g" type="button" data-oa-close>${esc(T.close)}</button></div>`; return }
  const seg = (name, opts, cur) => `<div class="oa-seg" role="radiogroup">${opts.map(([k, l]) => `<label class="${cur === k ? 'on' : ''}"><input type="radio" name="${name}" value="${k}" ${cur === k ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>`;
  const gReq = c.g ? `<p class="oa-req">${esc(c.g === 'f' ? T.women : T.men)}</p>` : '';
  const ch = [
    () => `<div class="oa-2"><label class="inq-f"><span>${T.first}</span><input name="first" autocomplete="given-name" maxlength="40" value="${esc(v.first || '')}"></label><label class="inq-f"><span>${T.last}</span><input name="last" autocomplete="family-name" maxlength="40" value="${esc(v.last || '')}"></label></div>
      <label class="inq-f"><span>${T.phone}</span><span class="inq-tel"><b>+250</b><input name="phone" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="16" placeholder="788 123 456" value="${esc(v.phone || '')}"></span></label>
      <label class="oa-tog"><input type="checkbox" name="hasWa" ${v.hasWa ? 'checked' : ''}><i aria-hidden="true"></i><span>${T.hasWa}</span></label>
      ${v.hasWa ? '' : `<label class="inq-f"><span>${T.wa}</span><span class="inq-tel"><b>+250</b><input name="wa" type="tel" inputmode="tel" maxlength="16" placeholder="788 123 456" value="${esc(v.wa || '')}"></span></label>`}
      <label class="inq-f"><span>${T.email}</span><span class="oa-em"><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="name@gmail.com" value="${esc(v.email || '')}"><i class="oa-emst ${OA.emOk === true ? 'ok' : OA.emOk === false ? 'no' : ''}" aria-hidden="true"></i></span></label>
      <div class="inq-f"><span>${T.gender}</span>${seg('gender', [['f', T.f], ['m', T.m]], v.gender)}${gReq}</div>
      <div class="inq-f oa-dob"><span>${T.born} ${oaAge(v.born) ? `<small class="oa-age">${T.age(oaAge(v.born))}</small>` : ''}</span><div class="oa-3">${oaDob(v)}</div></div>
      
      <label class="inq-f"><span>${T.id}</span><input name="idno" inputmode="numeric" autocomplete="off" maxlength="22" placeholder="1 1998 8 0012345 0 12" value="${esc(v.idno || '')}"></label>
      <p class="oa-warn" data-oa-idw hidden></p>
      <label class="inq-mem"><input type="checkbox" name="member" ${v.member ? 'checked' : ''}><span class="inq-box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span><b>${T.member}</b><small>${T.memberP}</small></span></label>`,
    () => `<fieldset class="oa-place"><legend>${T.live}</legend><div class="oa-2"><label class="inq-f"><span>${T.district}</span><select name="live_d">${oaDistricts(v.live_d)}</select></label><label class="inq-f"><span>${T.sector}</span><select name="live_s" ${v.live_d ? '' : 'disabled'}>${oaSectors(v.live_d, v.live_s)}</select></label></div></fieldset>
      <fieldset class="oa-place"><legend>${T.work}</legend><label class="oa-tog"><input type="checkbox" name="same" ${v.same !== false ? 'checked' : ''}><i aria-hidden="true"></i><span>${oX().same}</span></label>${v.same !== false ? '' : `<div class="oa-2"><label class="inq-f"><span>${T.district}</span><select name="work_d">${oaDistricts(v.work_d)}</select></label><label class="inq-f"><span>${T.sector}</span><select name="work_s" ${v.work_d ? '' : 'disabled'}>${oaSectors(v.work_d, v.work_s, true)}</select></label></div>`}</fieldset>
      <div class="inq-f"><span>${T.shift}</span>${seg('shift', Object.entries(T.shifts), v.shift)}</div>
      <div class="inq-f"><span>${T.avail}</span><div class="oa-chips" role="radiogroup">${Object.entries(T.avails).map(([k, l]) => `<label class="${v.avail[0] === k ? 'on' : ''}"><input type="radio" name="avail" value="${k}" ${v.avail[0] === k ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div></div>
      <div class="inq-f"><span>${T.callt}</span><div class="oa-seg oa-callt" role="radiogroup">${Object.entries(T.callts).map(([k, l]) => `<label class="${(v.callt || 'any') === k ? 'on' : ''}"><input type="radio" name="callt" value="${k}" ${(v.callt || 'any') === k ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div><small class="oa-hint">${T.calltP}</small></div>
      <div class="inq-f"><span>${T.salary}</span>${oaTray('salary', salAllowed(c).map(([r, i]) => [String(i), salLabel(r) + ' RWF']), v.salary, T.salPick)}<small class="oa-help">${T.salNote}</small></div>`,
    () => `<div class="oa-2"><label class="inq-f"><span>${T.edu}</span><select name="edu"><option value="">—</option>${Object.entries(T.edus).map(([k, l]) => `<option value="${k}" ${v.edu === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label><label class="inq-f"><span>${T.school}</span><input name="school" maxlength="100" value="${esc(v.school || '')}"></label></div>
      <div class="inq-f"><span>${T.exp}</span><small class="oa-help">${T.expP}</small></div>
      ${v.noexp ? '' : v.exp.map((x, i) => `<div class="oa-job" data-i="${i}"><div class="oa-2"><label class="inq-f"><span>${T.at}</span><input name="at" maxlength="80" value="${esc(x.at || '')}"></label><label class="inq-f"><span>${T.role}</span><input name="role" maxlength="60" value="${esc(x.role || '')}"></label></div>
        <div class="oa-2"><label class="inq-f"><span>${T.from}</span><input name="from" type="month" max="${new Date().toISOString().slice(0, 7)}" value="${esc(x.from || '')}"></label><label class="inq-f"><span>${T.to}</span><input name="to" type="month" max="${new Date().toISOString().slice(0, 7)}" value="${esc(x.to || '')}" ${x.now ? 'disabled' : ''}></label></div>
        <div class="oa-jrow"><label class="oa-tog sm"><input type="checkbox" name="now" ${x.now ? 'checked' : ''}><i aria-hidden="true"></i><span>${T.still}</span></label>${v.exp.length > 1 ? `<button type="button" class="oa-link" data-oa-rm="${i}">${T.remove}</button>` : ''}</div></div>`).join('')}
      ${!v.noexp && v.exp.length < 3 ? `<button type="button" class="btn btn-g oa-add" data-oa-add>+ ${T.addJob}</button>` : ''}
      <label class="oa-tog"><input type="checkbox" name="noexp" ${v.noexp ? 'checked' : ''}><i aria-hidden="true"></i><span>${T.noexp}</span></label>`,
    () => `<div class="inq-f"><span>${T.photos}</span><small class="oa-help">${T.photosP}</small></div>
      <div class="oa-shots">${[0, 1, 2].map(i => { const p = OA.photos[i], ck = OA.checks[i]; return `<div class="oa-shot ${p ? 'has' : ''} ${ck && ck.err ? 'bad' : ''}">${p ? `<img alt="" src="${p.url}">` : `<span class="oa-shot-ic" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><path d="M4 8.5c0-1.1.9-2 2-2h1.6l1.4-2h6l1.4 2H18c1.1 0 2 .9 2 2V17c0 1.1-.9 2-2 2H6c-1.1 0-2-.9-2-2z"/><circle cx="12" cy="12.6" r="3.4"/></svg></span>`}
        <div class="oa-shot-a"><label class="oa-mini"><input type="file" accept="image/*" capture="user" data-oa-photo="${i}">${T.take}</label><label class="oa-mini"><input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" data-oa-photo="${i}">${T.pick}</label></div>
        ${ck ? `<small class="oa-ck ${ck.err ? 'no' : ck.flags && ck.flags.includes('no-camera') ? 'warn' : 'ok'}">${ck.busy ? SPIN : ck.err ? esc(ck.err) : ck.camera ? '✓ ' + esc(ck.camera) : '✓ ' + (lang === 'rw' ? 'Ifoto' : 'Photo')}</small>` : ''}</div>` }).join('')}</div>
      <div class="oa-docs"><label class="oa-doc ${OA.cv ? 'has' : ''}"><input type="file" accept="application/pdf,.pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png" data-oa-doc="cv"><span class="oa-doc-ic" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M14 3.5V8h4M9 12.5h6M9 15.5h4"/></svg></span><span><b>${T.cv}${cvNeeded(OA.ctx) ? ' *' : ''}</b><small>${OA.cv ? esc(OA.cv.name) : cvNeeded(OA.ctx) ? T.cvR : T.cvP}</small></span></label>
      <label class="oa-doc ${OA.cert ? 'has' : ''}"><input type="file" accept="application/pdf,.pdf,.doc,.docx,image/jpeg,image/png" data-oa-doc="cert"><span class="oa-doc-ic" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><rect x="5.5" y="4" width="13" height="17" rx="1.6"/><path d="M12 8.6a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/><path d="M10.6 14.4 10 19l2-1.2 2 1.2-.6-4.6"/></svg></span><span><b>${T.cert} 🔒</b><small>${OA.cert ? esc(OA.cert.name) : T.certP}</small></span></label></div>
      <label class="inq-mem"><input type="checkbox" name="consent" ${v.consent ? 'checked' : ''}><span class="inq-box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span><b>${T.consent}</b></span></label>`
  ];
  const art = c.img ? `<img alt="" src="${esc(c.img)}?auto=format&fit=crop&w=160&h=200&q=70" onerror="this.remove()">` : `<svg class="ico" viewBox="0 0 24 24"><path d="M4 6.5c0-1.1.9-2 2-2h12c1.1 0 2 .9 2 2v8c0 1.1-.9 2-2 2h-6.5L7 20v-3.5H6c-1.1 0-2-.9-2-2z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/></svg>`;
  f.innerHTML = `<i class="inq-grab" aria-hidden="true"></i><button class="inq-x" type="button" data-oa-close aria-label="Close"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>
    <header class="inq-head"><span class="inq-art" aria-hidden="true">${art}</span><div><small>${esc(c.kind === 'job' ? [c.cat, c.loc].filter(Boolean).join(' · ') : c.kind === 'position' ? (lang === 'rw' ? 'Umwanya' : lang === 'fr' ? 'Poste' : 'Position') : 'Elite Jobs Rwanda')}</small><h2 id="oa-t">${esc(c.kind === 'general' ? T.hg : c.title)}</h2></div></header>
    <ol class="oa-steps" aria-label="Chapters">${T.ch.map((n, i) => `<li class="${i < s ? 'done' : ''}" ${i === s ? 'aria-current="step"' : ''}><span>${i < s ? '✓' : i + 1}</span><b>${esc(n)}</b></li>`).join('')}</ol>
    <div class="oa-body" data-oa-body>${OA.kept && !OA.done ? `<p class="oa-kept" role="status"><span>✓ ${kpT('kept')}</span><button type="button" class="oa-kept-x" data-oa-fresh>${kpT('again')}</button></p>` : ''}${s === 0 ? oaNeed() : ''}${ch[s]()}</div>
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <p class="inq-err" data-oa-err role="alert">${esc(OA.err || '')}</p>
    <div class="oa-foot">${s ? `<button type="button" class="btn btn-g" data-oa-back>${T.back}</button>` : '<span></span>'}<button type="submit" class="btn btn-p" ${OA.busy ? 'disabled aria-busy="true"' : ''}>${OA.busy ? SPIN + T.sending : s < 3 ? T.next : T.send}</button></div>`;
  if (s === 0) oaIdWarn();
}
// a tray: tap to open the list, choose one, it closes (works with keyboard too)
function oaTray(name, opts, cur, ph) {
  const sel = opts.find(o => o[0] === cur), open = OA && OA.tray === name;
  return `<div class="oa-tray ${open ? 'open' : ''}"><button type="button" class="oa-tray-b" data-oa-tray="${name}" aria-expanded="${open}"><span>${esc(sel ? sel[1] : ph)}</span><i aria-hidden="true"></i></button>
    <div class="oa-tray-l" role="radiogroup" ${open ? '' : 'hidden'}>${opts.map(([k, l]) => `<label class="${k === cur ? 'on' : ''}"><input type="radio" name="${name}" value="${k}" ${k === cur ? 'checked' : ''}><span>${esc(l)}</span><i aria-hidden="true"></i></label>`).join('')}</div></div>`;
}
function oaIdWarn() {
  const w = $('[data-oa-idw]'); if (!w || !OA) return; const v = OA.v, d = String(v.idno || '').replace(/\D/g, ''), msgs = [];
  if (d.length === 16 && /^\d{4}/.test(v.born || '') && d.slice(1, 5) !== v.born.slice(0, 4)) msgs.push(lang === 'rw' ? 'Umwaka uri ku ndangamuntu ntuhuye n’itariki y’amavuko.' : lang === 'fr' ? 'L’année sur la carte ne correspond pas à la date de naissance.' : 'The year in your ID number doesn’t match your date of birth.');
  if (d.length === 16 && v.gender && /[78]/.test(d[5]) && (d[5] === '7') !== (v.gender === 'f')) msgs.push(lang === 'rw' ? 'Indangamuntu yerekana ikindi gitsina — reba neza.' : lang === 'fr' ? 'Le numéro d’identité indique un autre genre — vérifiez.' : 'Your ID number shows a different gender — please check.');
  w.hidden = !msgs.length; w.textContent = msgs.join(' ');
}
function oaRead() {
  // copy what is on screen into OA.v (each chapter only has its own fields)
  const f = $('#oa form'); if (!f || !OA) return; const v = OA.v, val = n => f.elements[n] ? f.elements[n].value.trim() : undefined;
  ['first', 'last', 'phone', 'wa', 'email', 'born', 'idno', 'live_d', 'live_s', 'work_d', 'work_s', 'edu', 'school'].forEach(n => { const x = val(n); if (x !== undefined) v[n] = x });
  ['hasWa', 'member', 'noexp', 'consent', 'same'].forEach(n => { if (f.elements[n] && f.elements[n].type === 'checkbox') v[n] = f.elements[n].checked });
  if (f.elements.born_y) { v.bd = val('born_d'); v.bm = val('born_m'); v.by = val('born_y'); const dt = new Date(+v.by, +v.bm - 1, +v.bd); v.born = v.bd && v.bm && v.by && dt.getDate() === +v.bd ? `${v.by}-${v.bm.padStart(2, '0')}-${v.bd.padStart(2, '0')}` : '' }
  if (v.same !== false && f.elements.same) { v.work_d = v.live_d; v.work_s = v.live_s }
  const r = $$('input[name=gender]', f).find(x => x.checked); if (r) v.gender = r.value;
  const sh = $$('input[name=shift]', f).find(x => x.checked); if (sh) v.shift = sh.value;
  const sl = $$('input[name=salary]', f).find(x => x.checked); if (sl) v.salary = sl.value;
  if ($('input[name=avail]', f)) v.avail = $$('input[name=avail]', f).filter(x => x.checked).map(x => x.value);
  if ($('input[name=callt]', f)) v.callt = ($('input[name=callt]:checked', f) || {}).value || 'any';
  $$('.oa-job', f).forEach(j => { const i = +j.dataset.i, x = v.exp[i] = v.exp[i] || {}; ['at', 'role', 'from', 'to'].forEach(n => { x[n] = $(`[name=${n}]`, j).value.trim() }); x.now = $('[name=now]', j).checked });
}
const oaDigits = p => String(p || '').replace(/\D/g, '').replace(/^250/, '').replace(/^0/, '');
async function oaValidate(s) {
  const v = OA.v, okP = p => /^7[2389]\d{7}$/.test(oaDigits(p));
  if (s === 0) {
    if ((v.first || '').length < 2 || (v.last || '').length < 2) return oE('names');
    if (!okP(v.phone)) return oE('phone');
    if (!v.hasWa && !okP(v.wa)) return oE('wa');
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.email || '')) return oE('email');
    const em = await oaEmail(v.email); if (em && !em.ok) return oE(em.why === 'disposable' ? 'emailTemp' : em.why === 'domain' ? 'emailDomain' : 'email');
    if (!v.gender) return oE('gender');
    if (OA.ctx.g && OA.ctx.g !== v.gender) return oE('genderJob', OA.ctx.g);
    const a = oaAge(v.born); if (a < 16 || a > 70) return oE('born');
    if (!/^[1-3]\d{15}$/.test(String(v.idno || '').replace(/\D/g, ''))) return oE('id');
  }
  if (s === 1) {
    if (!v.live_d || !v.live_s) return oE('live');
    if (v.same !== false) { v.work_d = v.live_d; v.work_s = v.live_s }
    if (!v.work_d || !v.work_s) return oE('work');
    if (!v.shift) return oE('shift');
    if (!v.avail.length) return oE('avail');
    if (!salAllowed(OA.ctx).some(([, i]) => String(i) === String(v.salary))) return oE('salary');
  }
  if (s === 2) {
    if (!v.edu) return oE('edu');
    if (!v.noexp) { const e = v.exp.filter(x => x.at || x.role || x.from); if (!e.length) return oE('exp'); if (e.some(x => !x.at || !x.role || !x.from || (!x.now && (!x.to || x.to < x.from)))) return oE('expBad') }
  }
  if (s === 3) {
    if (OA.photos.some(p => !p) || OA.checks.some(c => !c || c.err || c.busy)) return oE('photos');
    if (cvNeeded(OA.ctx) && !OA.cv && !acHasCv()) return oE('cv');
    if (!v.consent) return oE('consent');
  }
  return '';
}
const OA_EM = {};
function oaEmail(e) { e = String(e || '').trim().toLowerCase(); if (OA_EM[e]) return OA_EM[e]; return (OA_EM[e] = fetch('/api/email-check?e=' + encodeURIComponent(e)).then(r => r.json()).catch(() => ({ ok: true })).then(x => { if (OA && OA.v.email && OA.v.email.toLowerCase() === e) { OA.emOk = !!x.ok; const i = $('.oa-emst'); if (i) i.className = 'oa-emst ' + (x.ok ? 'ok' : 'no') } return x })) }
async function oaNext() {
  if (OA.busy) return; oaRead(); OA.err = '';
  const sb = $('#oa [type=submit]'), wait = setTimeout(() => { if (sb && !sb.querySelector('.spin')) { sb.insertAdjacentHTML('afterbegin', SPIN); sb.setAttribute('aria-busy', 'true') } }, 150);
  const m = await oaValidate(OA.step);
  clearTimeout(wait); if (sb) { const sp = sb.querySelector('.spin'); if (sp) sp.remove(); sb.removeAttribute('aria-busy') }
  if (m) { buzz([10, 40, 10]); oaFlag(oaLastKey, m); return }
  if (OA.step < 3) { OA.step++; oaKeep(); buzz(6); oaSwap(); return }
  oaSend();
}
function oaSwap() { const go = () => { oaRender(); const b = $('#oa .oa-in'); if (b) b.scrollTop = 0; const f = $('#oa [data-oa-body] input:not([type=hidden]):not([type=file]), #oa [data-oa-body] select'); f && f.focus({ preventScroll: true }) };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) { const t = document.startViewTransition(go); [t.ready, t.finished, t.updateCallbackDone].forEach(x => x && x.catch(() => {})) } else go() }
async function oaSend() {
  const v = OA.v, T = oT(), fd = new FormData(), c = OA.ctx;
  ['kind', 'job', 'title', 'cat', 'loc', 'img'].forEach(k => fd.append(k, c[k] || ''));
  fd.append('first', v.first); fd.append('last', v.last); fd.append('phone', '0' + oaDigits(v.phone)); fd.append('wa', v.hasWa ? '' : '0' + oaDigits(v.wa));
  fd.append('email', v.email); fd.append('gender', v.gender); fd.append('born', v.born); fd.append('idno', String(v.idno).replace(/\D/g, '')); fd.append('member', v.member ? 'yes' : '');
  fd.append('live_d', v.live_d); fd.append('live_s', v.live_s); fd.append('work_d', v.work_d); fd.append('work_s', v.work_s); fd.append('shift', v.shift); fd.append('avail', v.avail.join(',')); fd.append('callt', v.callt || 'any');
  fd.append('salary', String(v.salary)); fd.append('edu', v.edu); fd.append('school', v.school || '');
  fd.append('exp', JSON.stringify(v.noexp ? [] : v.exp.filter(x => x.at))); fd.append('noexp', v.noexp ? 'yes' : '');
  OA.photos.forEach((p, i) => fd.append('p' + i, p.blob, 'photo' + (i + 1) + '.jpg'));
  fd.append('checks', JSON.stringify(OA.checks.map(x => ({ camera: x.camera || '', taken: x.taken || '', flags: x.flags || [] }))));
  if (OA.cv) fd.append('cv', OA.cv.blob, OA.cv.name); if (OA.cert) fd.append('cert', OA.cert.blob, OA.cert.name);
  fd.append('website', ($('#oa [name=website]') || {}).value || ''); fd.append('lang', lang);
  OA.busy = true; oaRender();
  try {
    const r = await fetch('/api/inquire', { method: 'POST', body: fd }), j = await r.json().catch(() => ({}));
    if (j.needAccount) { OA.busy = false; return needSignIn({ t: 'open', title: OA.ctx.title || '', kind: OA.ctx.kind || '' }) }
    if (j.limit) throw new Error(EJ_LIMIT[lang] || j.error);
    if (!r.ok) throw new Error(j.error || T.err);
    KEEP.del(oaKey()); const d = oaDigits(v.phone); OA.done = { again: !!j.again, nice: '0' + d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6) }; OA.busy = false; oaKeep(); buzz([6, 30, 6, 30, 14]); oaSwap();
  } catch (x) { OA.busy = false; OA.err = x.message || T.err; oaRender(); buzz([10, 40, 10]) }
}
function oaClick(e) {
  const t = e.target;
  if (t.closest('[data-oa-close]')) { buzz(); return oaClose() }
  if (t.closest('[data-oa-back]')) { oaRead(); OA.err = ''; OA.step = Math.max(0, OA.step - 1); buzz(6); return oaSwap() }
  if (t.closest('[data-oa-add]')) { oaRead(); if (OA.v.exp.length < 3) OA.v.exp.push({}); buzz(6); oaRender(); const j = $$('#oa .oa-job'); const l = j[j.length - 1]; l && $('input', l).focus(); return }
  const tr = t.closest('[data-oa-tray]'); if (tr) { oaRead(); OA.tray = OA.tray === tr.dataset.oaTray ? null : tr.dataset.oaTray; buzz(4); oaRender(); return }
  const rm = t.closest('[data-oa-rm]'); if (rm) { oaRead(); OA.v.exp.splice(+rm.dataset.oaRm, 1); buzz(6); return oaRender() }
}
function oaInput(e) { if (!OA) return; const n = e.target.name; const bx = e.target.closest && e.target.closest('.oa-bad'); if (bx) { bx.classList.remove('oa-bad'); const fe = bx.nextElementSibling; if (fe && fe.classList.contains('oa-fe')) fe.remove() } if (n === 'idno' || n === 'born') { oaRead(); oaIdWarn() } if (OA.err) { OA.err = ''; const x = $('[data-oa-err]'); if (x) x.textContent = '' } if (n === 'email') { OA.emOk = null; const i = $('.oa-emst'); if (i) i.className = 'oa-emst' } }
async function oaChange(e) {
  const t = e.target; if (!OA) return;
  if (t.name === 'email' && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(t.value.trim())) oaEmail(t.value);
  if (t.name === 'salary') { oaRead(); OA.tray = null; buzz(6); oaRender(); const b = $('[data-oa-tray=salary]'); b && b.focus(); return }
  if (['hasWa', 'noexp', 'now', 'live_d', 'work_d', 'gender', 'shift', 'avail', 'callt', 'born', 'born_d', 'born_m', 'born_y', 'same'].includes(t.name)) { oaRead(); if (t.name === 'live_d') OA.v.live_s = ''; if (t.name === 'work_d') OA.v.work_s = ''; if (t.name === 'noexp' && !OA.v.noexp && !OA.v.exp.length) OA.v.exp = [{}]; buzz(4); oaRender(); return }
  if (t.dataset.oaPhoto !== undefined && t.files[0]) {
    const i = +t.dataset.oaPhoto, file = t.files[0]; OA.checks[i] = { busy: true }; oaRender();
    const seen = OA.checks.filter((c, k) => k !== i && c && c.hash).map(c => c.hash), ck = await photoCheck(file, seen);
    if (!ck.ok) { OA.photos[i] = null; OA.checks[i] = { err: phWhy(ck.why) }; buzz([10, 40, 10]); return oaRender() }
    const blob = await shrink(file); if (!blob) { OA.checks[i] = { err: phWhy('read') }; return oaRender() }
    if (OA.photos[i]) URL.revokeObjectURL(OA.photos[i].url);
    OA.photos[i] = { blob, url: URL.createObjectURL(blob) }; OA.checks[i] = ck; FILES.put(oaKey() + ':p' + i, { blob, ck }); keepSoon('oa', oaDraft); buzz([6, 20, 6]); return oaRender();
  }
  if (t.dataset.oaDoc && t.files[0]) {
    let file = t.files[0], k = t.dataset.oaDoc;
    if (/^image\//.test(file.type) && file.size > 1.8e6) { const b = await shrink(file); if (b) file = new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) }
    if (!/^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|image\/(jpeg|png|webp))$/.test(file.type) || file.size > 1.9e6) { OA.err = lang === 'rw' ? 'Koresha PDF, Word cyangwa ifoto itarenze 1.9 MB.' : lang === 'fr' ? 'Utilisez un PDF, Word ou une photo de 1,9 Mo maximum.' : 'Use a PDF, Word file or photo up to 1.9 MB.'; buzz([10, 40, 10]); return oaRender() }
    OA[k] = { blob: file, name: file.name.slice(0, 80) }; FILES.put(oaKey() + ':' + k, OA[k]); OA.err = ''; buzz(6); return oaRender();
  }
}
addEventListener('popstate', () => { const el = $('#oa'); if (oaBack || (el && el.classList.contains('on'))) window.__usPop = true; oaBack = false; oaClose(true) });
document.addEventListener('keydown', e => { if (e.key === 'Escape') oaClose() });


// ---------------- global buttons ----------------
function closeDrawer() { const d = $('#drawer'); if (d && d.classList.contains('on')) { d.classList.remove('on'); const m = $('[data-menu]'); m && m.setAttribute('aria-expanded', 'false') } }
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-close]'); if (!b) return;
  if (b.matches('[data-inq]')) { buzz(10); const t = b.dataset.inq, k = b.dataset.inqKind;
    if (t && !b.hasAttribute('data-direct')) { const job = (window.JOBS || []).find(j => j.t === t); return jvOpen({ title: t, kind: job ? 'job' : (k || 'position'), job }, () => openApp(t, k)) }
    return openApp(t, k) }
  if (b.matches('[data-wa]')) { buzz(10); return whatsapp(waText(b.dataset.wa)) }
  if (b.matches('[data-wa-text]')) { buzz(10); return whatsapp(b.dataset.waText) }
  if (b.matches('[data-call]')) { buzz(); return call() }
  if (b.matches('[data-theme-btn]')) { buzz(); return toggleTheme() }
  if (b.matches('[data-lang-btn]')) { buzz(); lang = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]; store.set('ej-lang', lang); applyLang(); initOpenNow(document); { const ab = $('[data-abroad]'); if (ab && ABR) abPaint(ab) } try { history.replaceState(history.state, '', loc(location.href)) } catch (e) {} return }
  if (b.matches('[data-menu]')) { const d = $('#drawer'), on = !d.classList.contains('on'); d.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on)); if (on) $('a', d).focus(); return }
  if (b.matches('[data-close]')) { closeSheet(); closeDrawer(); closeSpot() }
  if (b.matches('[data-install]')) return install();
  if (b.matches('[data-save]')) { e.preventDefault(); return toggleSave(b) }
  if (b.matches('[data-share]')) return share(b.dataset.share);
  if (b.matches('[data-spot]')) return openSpot();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); closeDrawer(); closeSpot() } });

// ---------------- installable app (PWA) ----------------
// One button, every device. Where the browser can install by itself (Chrome, Edge, Samsung, Android browsers…) the tap opens its own
// install window. Everywhere else a card shows the exact steps for that browser, in the visitor's language.
let deferred = null;
const UAx = navigator.userAgent;
const isIOS = /iphone|ipad|ipod/i.test(UAx) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches || navigator.standalone === true || (() => { try { return localStorage.getItem('ej-installed') === '1' && matchMedia('(display-mode: browser)').matches === false } catch (e) { return false } })();
const standalone = isInstalled();
const IN_APP = [['Instagram', /Instagram/i], ['Facebook', /FBAN|FBAV|FB_IAB|FBIOS/i], ['TikTok', /musical_ly|BytedanceWebview|TikTok/i], ['Snapchat', /Snapchat/i], ['LinkedIn', /LinkedInApp/i], ['X (Twitter)', /Twitter/i], ['WeChat', /MicroMessenger/i], ['Telegram', /Telegram/i]];
function instKind() {
  const app = (IN_APP.find(([, r]) => r.test(UAx)) || [])[0] || (/; wv\)/.test(UAx) ? 'this app' : '');
  if (isIOS) return app ? ['ios-inapp', app] : /CriOS|EdgiOS|FxiOS|OPiOS|GSA\//.test(UAx) ? ['ios-other'] : ['ios-safari'];
  if (/Android/.test(UAx)) return app ? ['and-inapp', app] : /SamsungBrowser/.test(UAx) ? ['samsung'] : /HuaweiBrowser|HarmonyOS|HMSCore/.test(UAx) ? ['huawei'] : /Firefox/.test(UAx) ? ['and-firefox'] : /Chrome\//.test(UAx) && !/OPR|MiuiBrowser|XiaoMi|UCBrowser|EdgA|YaBrowser/.test(UAx) ? ['and-chrome'] : ['and-other'];
  if (/OpenHarmony|HarmonyOS|ArkWeb/.test(UAx)) return ['huawei'];
  if (/Edg\//.test(UAx)) return ['edge'];
  if (/Firefox\//.test(UAx)) return ['firefox'];
  if (/Safari\//.test(UAx) && !/Chrome|Chromium|OPR/.test(UAx)) return ['mac-safari'];
  return ['chrome'];
}
const IG = {   // the small pictures used inside the steps, drawn the way each browser draws them
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V3.5M8 7l4-4 4 4"/><path d="M7.5 10.5H6a1.5 1.5 0 0 0-1.5 1.5v7.5A1.5 1.5 0 0 0 6 21h12a1.5 1.5 0 0 0 1.5-1.5V12a1.5 1.5 0 0 0-1.5-1.5h-1.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="18.5" r="1.4"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M4.5 7h15M4.5 12h15M4.5 17h15"/></svg>',
  inst: '<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 7.5v6M9.3 10.8 12 13.5l2.7-2.7"/></svg>',
  dock: '<svg viewBox="0 0 24 24"><rect x="3" y="15" width="18" height="5" rx="2"/><rect x="9.5" y="4" width="5" height="5" rx="1.4"/><path d="M12 9v4"/></svg>'
};
const igi = k => `<i class="ins-ic">${IG[k]}</i>`;
const INS = {
  en: { h: 'Install Elite Jobs', sub: 'Free · Opens like an app · Works without internet for pages you opened', ok: 'Done', copy: 'Copy the link', copied: 'Link copied', safari: 'Open in Safari', chrome: 'Open in Chrome', installing: 'Installing — Elite Jobs will appear with your apps.', installed: 'Elite Jobs is installed. Open it from your home screen or app list.', already: 'Elite Jobs is already installed on this device.',
    s: {
      'ios-safari': [`Tap the Share button ${igi('share')} at the bottom of Safari (on iPad: at the top). Don't see it? Tap ${igi('more')} first.`, `Scroll down and tap “Add to Home Screen” ${igi('plus')}.`, 'Tap “Add”. Elite Jobs is now on your home screen.'],
      'ios-other': [`Tap the Share button ${igi('share')} next to the address bar (Firefox: tap ${igi('menu')} first, then Share).`, `Tap “Add to Home Screen” ${igi('plus')}.`, 'Tap “Add”. Older iPhone and no such option? Open this page in Safari.'],
      'ios-inapp': ['You are inside {app}. Apps like this can’t add pages to your home screen.', `Tap ${igi('more')} at the top and choose “Open in browser” (or “Open in Safari”) — or use the button below.`, 'In Safari, tap “Install the app” again.'],
      'and-inapp': ['You are inside {app}. Apps like this can’t install other apps.', `Tap ${igi('dots')} at the top and choose “Open in Chrome” (or “Open in browser”) — or use the button below.`, 'In Chrome, tap “Install the app” again.'],
      'and-chrome': [`Tap ${igi('dots')} at the top right of Chrome.`, 'Tap “Install app” (or “Add to Home screen”, then “Install”).', 'Elite Jobs appears with your other apps.'],
      'samsung': [`Tap ${igi('menu')} at the bottom of Samsung Internet — or the install icon ${igi('inst')} in the address bar.`, 'Tap “Add page to”, then “Home screen”.', 'Tap “Add”. Elite Jobs appears on your home screen.'],
      'huawei': [`Tap ${igi('menu')} or ${igi('dots')} in the browser.`, 'Tap “Add to home screen” (on some phones it is under “Add to” or “Share”).', 'Tap “Add”. Elite Jobs appears on your home screen.'],
      'and-firefox': [`Tap ${igi('dots')} in Firefox.`, 'Tap “Install” (or “Add to Home screen”).', 'Tap “Add”. Elite Jobs appears on your home screen.'],
      'and-other': [`Open your browser’s menu — ${igi('dots')} or ${igi('menu')}.`, 'Tap “Install app” or “Add to home screen”.', 'Tap “Add”. No such option? Open this page in Chrome and tap “Install the app” again.'],
      'chrome': [`Click the install icon ${igi('inst')} at the right end of the address bar.`, `No icon? Open ${igi('dots')} → “Cast, save and share” → “Install page as app”.`, 'Click “Install”. Elite Jobs opens in its own window and stays in your Start menu, Dock or app list.'],
      'edge': [`Click the install icon ${igi('inst')} in the address bar.`, `No icon? Open ${igi('more')} → “Apps” → “Install this site as an app”.`, 'Click “Install”. Elite Jobs is added to Start and can be pinned to your taskbar.'],
      'mac-safari': [`In the menu bar, click File → “Add to Dock” ${igi('dock')} (or the Share button ${igi('share')} → “Add to Dock”).`, 'Click “Add”. Elite Jobs opens from your Dock like any Mac app.', 'Needs macOS Sonoma or newer. On an older Mac, use Chrome or Edge.'],
      'firefox': ['Firefox on computers can’t install websites as apps yet.', 'Open this page in Chrome or Edge, then click “Install the app”.', 'Copy the link below to open it there.']
    } },
  fr: { h: 'Installer Elite Jobs', sub: 'Gratuit · S’ouvre comme une application · Fonctionne sans internet pour les pages déjà ouvertes', ok: 'Terminé', copy: 'Copier le lien', copied: 'Lien copié', safari: 'Ouvrir dans Safari', chrome: 'Ouvrir dans Chrome', installing: 'Installation — Elite Jobs apparaîtra avec vos applications.', installed: 'Elite Jobs est installée. Ouvrez-la depuis l’écran d’accueil ou la liste des applications.', already: 'Elite Jobs est déjà installée sur cet appareil.',
    s: {
      'ios-safari': [`Touchez le bouton Partager ${igi('share')} en bas de Safari (sur iPad : en haut). Vous ne le voyez pas ? Touchez d’abord ${igi('more')}.`, `Faites défiler et touchez « Sur l’écran d’accueil » ${igi('plus')}.`, 'Touchez « Ajouter ». Elite Jobs est sur votre écran d’accueil.'],
      'ios-other': [`Touchez le bouton Partager ${igi('share')} près de la barre d’adresse (Firefox : touchez d’abord ${igi('menu')}, puis Partager).`, `Touchez « Sur l’écran d’accueil » ${igi('plus')}.`, 'Touchez « Ajouter ». Ancien iPhone sans cette option ? Ouvrez cette page dans Safari.'],
      'ios-inapp': ['Vous êtes dans {app}. Ces applications ne peuvent pas ajouter de page à l’écran d’accueil.', `Touchez ${igi('more')} en haut et choisissez « Ouvrir dans le navigateur » (ou « Ouvrir dans Safari ») — ou utilisez le bouton ci-dessous.`, 'Dans Safari, touchez à nouveau « Installer l’application ».'],
      'and-inapp': ['Vous êtes dans {app}. Ces applications ne peuvent pas installer d’autres applications.', `Touchez ${igi('dots')} en haut et choisissez « Ouvrir dans Chrome » (ou « Ouvrir dans le navigateur ») — ou utilisez le bouton ci-dessous.`, 'Dans Chrome, touchez à nouveau « Installer l’application ».'],
      'and-chrome': [`Touchez ${igi('dots')} en haut à droite de Chrome.`, 'Touchez « Installer l’application » (ou « Ajouter à l’écran d’accueil », puis « Installer »).', 'Elite Jobs apparaît avec vos autres applications.'],
      'samsung': [`Touchez ${igi('menu')} en bas de Samsung Internet — ou l’icône d’installation ${igi('inst')} dans la barre d’adresse.`, 'Touchez « Ajouter la page à », puis « Écran d’accueil ».', 'Touchez « Ajouter ». Elite Jobs apparaît sur votre écran d’accueil.'],
      'huawei': [`Touchez ${igi('menu')} ou ${igi('dots')} dans le navigateur.`, 'Touchez « Ajouter à l’écran d’accueil » (parfois sous « Ajouter à » ou « Partager »).', 'Touchez « Ajouter ». Elite Jobs apparaît sur votre écran d’accueil.'],
      'and-firefox': [`Touchez ${igi('dots')} dans Firefox.`, 'Touchez « Installer » (ou « Ajouter à l’écran d’accueil »).', 'Touchez « Ajouter ». Elite Jobs apparaît sur votre écran d’accueil.'],
      'and-other': [`Ouvrez le menu du navigateur — ${igi('dots')} ou ${igi('menu')}.`, 'Touchez « Installer l’application » ou « Ajouter à l’écran d’accueil ».', 'Touchez « Ajouter ». Pas d’option ? Ouvrez cette page dans Chrome et touchez à nouveau « Installer l’application ».'],
      'chrome': [`Cliquez sur l’icône d’installation ${igi('inst')} à droite de la barre d’adresse.`, `Pas d’icône ? Ouvrez ${igi('dots')} → « Caster, enregistrer et partager » → « Installer la page en tant qu’application ».`, 'Cliquez sur « Installer ». Elite Jobs s’ouvre dans sa propre fenêtre et reste dans le menu Démarrer, le Dock ou vos applications.'],
      'edge': [`Cliquez sur l’icône d’installation ${igi('inst')} dans la barre d’adresse.`, `Pas d’icône ? Ouvrez ${igi('more')} → « Applications » → « Installer ce site en tant qu’application ».`, 'Cliquez sur « Installer ». Elite Jobs est ajoutée au menu Démarrer et peut être épinglée à la barre des tâches.'],
      'mac-safari': [`Dans la barre de menus, cliquez sur Fichier → « Ajouter au Dock » ${igi('dock')} (ou Partager ${igi('share')} → « Ajouter au Dock »).`, 'Cliquez sur « Ajouter ». Elite Jobs s’ouvre depuis le Dock comme toute application Mac.', 'Nécessite macOS Sonoma ou plus récent. Sur un Mac plus ancien, utilisez Chrome ou Edge.'],
      'firefox': ['Firefox sur ordinateur ne peut pas encore installer de sites comme applications.', 'Ouvrez cette page dans Chrome ou Edge, puis cliquez sur « Installer l’application ».', 'Copiez le lien ci-dessous pour l’y ouvrir.']
    } },
  rw: { h: 'Shyira Elite Jobs muri telefoni', sub: 'Ni ubuntu · Ifunguka nka porogaramu · Ikora nta interineti ku mapaji wafunguye', ok: 'Byarangiye', copy: 'Koporora umurongo', copied: 'Umurongo wakoporowe', safari: 'Fungura muri Safari', chrome: 'Fungura muri Chrome', installing: 'Birimo gushyirwamo — Elite Jobs iragaragara hamwe n’izindi porogaramu zawe.', installed: 'Elite Jobs yashyizwemo. Yifungure ku rupapuro rw’ibanze cyangwa mu rutonde rwa porogaramu.', already: 'Elite Jobs isanzwe iri kuri iki gikoresho.',
    s: {
      'ios-safari': [`Kanda buto yo Gusangiza ${igi('share')} hasi muri Safari (kuri iPad: hejuru). Ntuyibona? Banza ukande ${igi('more')}.`, `Manura ukande “Add to Home Screen” ${igi('plus')}.`, 'Kanda “Add”. Elite Jobs iri ku rupapuro rw’ibanze rwa telefoni yawe.'],
      'ios-other': [`Kanda buto yo Gusangiza ${igi('share')} iruhande rw’aho wandikira aderesi (Firefox: banza ukande ${igi('menu')}, hanyuma Share).`, `Kanda “Add to Home Screen” ${igi('plus')}.`, 'Kanda “Add”. iPhone ishaje itagira ibyo? Fungura uru rupapuro muri Safari.'],
      'ios-inapp': ['Uri muri {app}. Porogaramu nk’iyi ntishobora gushyira urupapuro ku rupapuro rw’ibanze.', `Kanda ${igi('more')} hejuru uhitemo “Open in browser” (cyangwa “Open in Safari”) — cyangwa ukoreshe buto iri hepfo.`, 'Muri Safari, ongera ukande “Shyira porogaramu muri telefoni”.'],
      'and-inapp': ['Uri muri {app}. Porogaramu nk’iyi ntishobora gushyiramo izindi porogaramu.', `Kanda ${igi('dots')} hejuru uhitemo “Open in Chrome” (cyangwa “Open in browser”) — cyangwa ukoreshe buto iri hepfo.`, 'Muri Chrome, ongera ukande “Shyira porogaramu muri telefoni”.'],
      'and-chrome': [`Kanda ${igi('dots')} hejuru iburyo muri Chrome.`, 'Kanda “Install app” (cyangwa “Add to Home screen”, hanyuma “Install”).', 'Elite Jobs iragaragara hamwe n’izindi porogaramu zawe.'],
      'samsung': [`Kanda ${igi('menu')} hasi muri Samsung Internet — cyangwa akamenyetso ko gushyiramo ${igi('inst')} aho wandikira aderesi.`, 'Kanda “Add page to”, hanyuma “Home screen”.', 'Kanda “Add”. Elite Jobs iragaragara ku rupapuro rw’ibanze.'],
      'huawei': [`Kanda ${igi('menu')} cyangwa ${igi('dots')} muri mushakisha.`, 'Kanda “Add to home screen” (kuri telefoni zimwe iri muri “Add to” cyangwa “Share”).', 'Kanda “Add”. Elite Jobs iragaragara ku rupapuro rw’ibanze.'],
      'and-firefox': [`Kanda ${igi('dots')} muri Firefox.`, 'Kanda “Install” (cyangwa “Add to Home screen”).', 'Kanda “Add”. Elite Jobs iragaragara ku rupapuro rw’ibanze.'],
      'and-other': [`Fungura menu ya mushakisha yawe — ${igi('dots')} cyangwa ${igi('menu')}.`, 'Kanda “Install app” cyangwa “Add to home screen”.', 'Kanda “Add”. Nta bihari? Fungura uru rupapuro muri Chrome wongere ukande “Shyira porogaramu muri telefoni”.'],
      'chrome': [`Kanda akamenyetso ko gushyiramo ${igi('inst')} ku iherezo ry’aho wandikira aderesi.`, `Nta kamenyetso? Fungura ${igi('dots')} → “Cast, save and share” → “Install page as app”.`, 'Kanda “Install”. Elite Jobs ifunguka mu idirishya ryayo kandi iguma muri Start, Dock cyangwa mu rutonde rwa porogaramu.'],
      'edge': [`Kanda akamenyetso ko gushyiramo ${igi('inst')} aho wandikira aderesi.`, `Nta kamenyetso? Fungura ${igi('more')} → “Apps” → “Install this site as an app”.`, 'Kanda “Install”. Elite Jobs ishyirwa muri Start, ushobora no kuyishyira kuri taskbar.'],
      'mac-safari': [`Hejuru, kanda File → “Add to Dock” ${igi('dock')} (cyangwa Share ${igi('share')} → “Add to Dock”).`, 'Kanda “Add”. Elite Jobs ifunguka muri Dock nk’indi porogaramu ya Mac.', 'Bisaba macOS Sonoma cyangwa nshya. Kuri Mac ishaje, koresha Chrome cyangwa Edge.'],
      'firefox': ['Firefox kuri mudasobwa ntirashobora gushyiramo imbuga nka porogaramu.', 'Fungura uru rupapuro muri Chrome cyangwa Edge, hanyuma ukande “Shyira porogaramu muri telefoni”.', 'Koporora umurongo uri hepfo kugira ngo uwufungurireyo.']
    } }
};
const insT = () => INS[lang] || INS.en;
function instShow() { const on = !isInstalled(); $$('[data-install]').forEach(b => b.classList.toggle('on', on)) }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; instShow() });
addEventListener('appinstalled', () => { deferred = null; try { localStorage.setItem('ej-installed', '1') } catch (e) {} closeInstall(); toast(insT().installed); $$('[data-install]').forEach(b => b.classList.remove('on')) });
instShow();
try { navigator.getInstalledRelatedApps && navigator.getInstalledRelatedApps().then(a => { if (a && a.length) { try { localStorage.setItem('ej-installed', '1') } catch (e) {} $$('[data-install]').forEach(b => b.dataset.has = '1') } }).catch(() => {}) } catch (e) {}
function closeInstall() { const c = $('#ins'); if (!c) return; c.classList.remove('on'); setTimeout(() => c.remove(), 300); document.body.style.overflow = '' }
async function install() {
  const T = insT();
  if (isInstalled()) return toast(T.already);
  if (!deferred && $('[data-install][data-has]')) return toast(T.already);
  if (deferred) {   // the browser installs it itself: Chrome, Edge, Samsung, Opera, most Android browsers — on PC it becomes a Start-menu / Dock app
    const d = deferred; deferred = null; try { await d.prompt(); const c = await d.userChoice; if (c && c.outcome === 'accepted') { toast(T.installing); try { localStorage.setItem('ej-installed', '1') } catch (e) {} } else deferred = d } catch (e) { deferred = null; instCard() } return
  }
  instCard();
}
function instCard() {
  const T = insT(), [k, app] = instKind(), steps = (T.s[k] || T.s.chrome).map(x => x.replace('{app}', app && app !== 'this app' ? app : ({ fr: 'cette application', rw: 'iyi porogaramu' }[lang] || 'this app'))), url = location.origin + bare(location.pathname);
  const btns = [];
  if (k === 'ios-inapp') btns.push(`<a class="btn btn-p" href="x-safari-${esc(url)}">${esc(T.safari)}</a>`);
  if (k === 'and-inapp') btns.push(`<a class="btn btn-p" href="intent://${esc(url.replace(/^https?:\/\//, ''))}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end">${esc(T.chrome)}</a>`);
  if (/inapp|firefox/.test(k)) btns.push(`<button type="button" class="btn btn-g" data-ins-copy>${esc(T.copy)}</button>`);
  btns.push(`<button type="button" class="btn ${btns.length ? 'btn-g' : 'btn-p'}" data-ins-x>${esc(T.ok)}</button>`);
  $$('#ins').forEach(x => x.remove());
  const c = document.createElement('div'); c.id = 'ins'; c.className = 'ins'; c.innerHTML = `<div class="ins-bg" data-ins-x></div><div class="ins-in" role="dialog" aria-modal="true" aria-labelledby="ins-h">
    <div class="ins-top"><img src="/icons/icon-192.png" alt="" width="64" height="64"><div><h2 id="ins-h">${esc(T.h)}</h2><p>${esc(T.sub)}</p></div></div>
    <ol class="ins-steps">${steps.map(x => `<li>${x}</li>`).join('')}</ol>
    ${/^ios-(safari|other)$/.test(k) ? '<i class="ins-arrow" aria-hidden="true"></i>' : ''}<div class="ins-b">${btns.join('')}</div></div>`;
  document.body.append(c); document.body.style.overflow = 'hidden'; requestAnimationFrame(() => c.classList.add('on')); buzz(6);
  setTimeout(() => { const f = $('.ins-b .btn', c); f && f.focus() }, 60);
}
document.addEventListener('click', async e => {
  if (e.target.closest('[data-ins-x]')) return closeInstall();
  const cp = e.target.closest('[data-ins-copy]'); if (cp) { const u = location.origin + bare(location.pathname); try { await navigator.clipboard.writeText(u) } catch (x) { const t = document.createElement('textarea'); t.value = u; document.body.append(t); t.select(); try { document.execCommand('copy') } catch (y) {} t.remove() } cp.textContent = '✓ ' + insT().copied; buzz(6) }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeInstall() });
// the top pill: drops in as a small dot under the navbar, opens out to say what happened, then folds back
function toast(msg, ic = 'ok') {
  $$('.toast').forEach(o => o.remove()); clearTimeout(toast.t1); clearTimeout(toast.t2);
  const d = document.createElement('div'); d.className = 'toast isl'; d.setAttribute('role', 'status');
  const I = { ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', off: '<path d="M6 12h12"/>', info: '<path d="M12 8h.01M12 11v6"/>' };
  d.innerHTML = `<span class="isl-ic" aria-hidden="true"><svg viewBox="0 0 24 24">${I[ic] || I.ok}</svg></span><span class="isl-t"></span>`; $('.isl-t', d).textContent = msg;
  document.body.append(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('open')));
  toast.t1 = setTimeout(() => d.classList.remove('open'), 2900); toast.t2 = setTimeout(() => d.remove(), 3500);
}
if ('serviceWorker' in navigator && window.isSecureContext) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
// ---- no internet: a pill at the top says so on every page; when the internet is back it turns green and the page refreshes itself ----
const NET_T = { en: ['Offline', 'showing saved pages', 'Back online'], fr: ['Hors ligne', 'pages enregistrées', 'De retour en ligne'], rw: ['Nta interineti', 'impapuro zabitswe', 'Interineti yagarutse'] };
const netT = () => NET_T[lang] || NET_T.en;
const WIFI_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 9.5a11 11 0 0 1 15 0M7.3 12.6a7 7 0 0 1 9.4 0M10 15.6a3 3 0 0 1 4 0"/><circle cx="12" cy="18.6" r="1.1"/><path d="M4 4l16 16"/></svg>';
function netPill(state) {
  let el = $('#net'); if (!el) { el = document.createElement('div'); el.id = 'net'; el.className = 'net'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.append(el) }
  const T = netT();
  if (state === 'off') { el.className = 'net on'; el.innerHTML = `${WIFI_OFF}<b>${esc(T[0])}</b><span>· ${esc(T[1])}</span>` }
  else if (state === 'back') { el.className = 'net on back'; el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 9.5a11 11 0 0 1 15 0M7.3 12.6a7 7 0 0 1 9.4 0M10 15.6a3 3 0 0 1 4 0"/><circle cx="12" cy="18.6" r="1.1"/></svg><b>${esc(T[2])}</b>`; setTimeout(() => el.classList.remove('on'), 2200) }
}
function offPage() {   // the offline screen: list the pages saved on this device, try again, reconnect by itself
  const box = $('[data-off-page]'); if (!box || !('caches' in window)) return;
  caches.keys().then(ks => Promise.all(ks.map(k => caches.open(k).then(c => c.keys())))).then(all => {
    const seen = new Set(), list = [];
    all.flat().forEach(r => { const u = new URL(r.url); if (u.origin !== location.origin || !/\/$/.test(u.pathname) || u.search || seen.has(u.pathname)) return; seen.add(u.pathname); list.push(u.pathname) });
    const name = p => ({ '/': 'Home', '/jobs/': 'Open jobs', '/abroad/': 'Jobs abroad', '/careers/': 'Careers', '/saved/': 'Saved', '/contact/': 'Contact', '/employers/': 'For employers', '/account/': 'My account', '/guides/': 'Guides' }[bare(p)] || bare(p).split('/').filter(Boolean).pop().replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()));
    const L = list.sort((a, b) => (a === '/') ? -1 : (b === '/') ? 1 : a.localeCompare(b)).slice(0, 14);
    if (L.length) { $('[data-off-list]', box).innerHTML = L.map(p => `<a href="${esc(p)}">${esc(name(p))}</a>`).join(''); $('[data-off-saved]', box).hidden = false }
  }).catch(() => {});
}
document.addEventListener('click', e => { if (e.target.closest('[data-off-retry]')) { buzz(6); location.reload() } });
addEventListener('offline', () => netPill('off'));
addEventListener('online', () => { netPill('back'); if ($('[data-off-page]')) setTimeout(() => location.reload(), 900) });
if (!navigator.onLine) addEventListener('DOMContentLoaded', () => netPill('off'));
setTimeout(() => { if (!navigator.onLine) netPill('off'); offPage() }, 0);
// ---- the app opened with no internet: a full screen that says so, beautifully, and dissolves the moment the connection is back ----
// It checks for real internet (Wi-Fi switched on is not enough), so a phone on Wi-Fi without data sees it too.
const OFFX_T = { en: { h: 'You’re offline', p: 'Elite Jobs needs the internet for new jobs and to send applications. Pages you opened before are saved on this device.', retry: 'Try again', checking: 'Checking…', saved: 'Open saved pages', wait: 'Waiting for a connection', ok: 'Connected', still: 'Still no internet. Check Wi-Fi or mobile data.' },
  fr: { h: 'Vous êtes hors ligne', p: 'Elite Jobs a besoin d’internet pour les nouvelles offres et pour envoyer les candidatures. Les pages déjà ouvertes sont enregistrées sur cet appareil.', retry: 'Réessayer', checking: 'Vérification…', saved: 'Ouvrir les pages enregistrées', wait: 'En attente de connexion', ok: 'Connecté', still: 'Toujours pas d’internet. Vérifiez le Wi-Fi ou les données mobiles.' },
  rw: { h: 'Nta interineti ufite', p: 'Elite Jobs ikenera interineti kugira ngo ikwereke akazi gashya kandi yohereze ubusabe. Impapuro wafunguye mbere zabitswe kuri iki gikoresho.', retry: 'Ongera ugerageze', checking: 'Turagenzura…', saved: 'Fungura impapuro zabitswe', wait: 'Dutegereje interineti', ok: 'Interineti yagarutse', still: 'Nta interineti iraboneka. Reba Wi-Fi cyangwa data za telefoni.' } };
const offT = () => OFFX_T[lang] || OFFX_T.en;
const netOK = (ms = 3500) => new Promise(ok => { const t = setTimeout(() => ok(false), ms); fetch('/api/ping?' + Date.now(), { cache: 'no-store' }).then(r => { clearTimeout(t); ok(r.status > 0) }).catch(() => { clearTimeout(t); ok(false) }) });
let offxWatch = null;
function offx(show) {
  let el = $('#offx');
  if (!show) { if (!el) return; const T = offT(); el.classList.add('ok'); $('[data-offx-st]', el).textContent = T.ok; buzz([4, 50, 8]); clearInterval(offxWatch); setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); document.body.style.overflow = '' }, 650) }, 900); return }
  if (el) return; const T = offT();
  el = document.createElement('div'); el.id = 'offx'; el.className = 'offx'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'offx-h');
  el.innerHTML = `<div class="offx-sky" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="offx-in">
    <div class="offx-mark" aria-hidden="true"><img src="/icons/icon-192.png" alt="" width="96" height="96"><span class="offx-sig"><svg viewBox="0 0 48 48"><path class="a3" d="M6 19a26 26 0 0 1 36 0"/><path class="a2" d="M12.5 25.5a17 17 0 0 1 23 0"/><path class="a1" d="M19 32a8 8 0 0 1 10 0"/><circle cx="24" cy="38" r="2.6"/><path class="tick" d="M15 25l6.5 6.5L34 19"/></svg></span></div>
    <h1 id="offx-h">${esc(T.h)}</h1><p>${esc(T.p)}</p>
    <div class="offx-b"><button type="button" class="offx-try" data-offx-try>${esc(T.retry)}</button><button type="button" class="offx-saved" data-offx-saved>${esc(T.saved)}</button></div>
    <p class="offx-st"><i aria-hidden="true"></i><span data-offx-st>${esc(T.wait)}</span></p>
  </div>`;
  document.body.append(el); document.body.style.overflow = 'hidden'; requestAnimationFrame(() => el.classList.add('on'));
  clearInterval(offxWatch); offxWatch = setInterval(async () => { if (await netOK(3000)) offx(false) }, 5000);   // keeps checking by itself
}
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-offx-try]'); if (t) { const T = offT(), st = $('[data-offx-st]'); t.disabled = true; t.textContent = T.checking; buzz(4);
    const on = await netOK(); t.disabled = false; t.textContent = T.retry; if (on) { offx(false); if ($('[data-off-page]')) setTimeout(() => location.reload(), 1200) } else { st.textContent = T.still; $('#offx').classList.remove('shake'); void $('#offx').offsetWidth; $('#offx').classList.add('shake') } return }
  if (e.target.closest('[data-offx-saved]')) { const el = $('#offx'); el.classList.add('out'); clearInterval(offxWatch); setTimeout(() => { el.remove(); document.body.style.overflow = ''; if ($('[data-off-page]')) location.href = '/' }, 500); netPill('off') }
});
addEventListener('online', () => { netOK().then(on => { if (on) offx(false) }) });
// when the installed app opens (home screen, Dock, Start menu) — or any offline screen — check for real internet first
(async () => {
  const app = isInstalled() || /[?&]source=app/.test(location.search), offPg = !!$('[data-off-page]');
  if (!app && !offPg && navigator.onLine) return;
  if (!(await netOK())) offx(true);
})();

initPage(); shellUpdate();
/*LIQUID:START — shared by the Hub and the website: smart template choice + liquid job cards*/
const EJ_CATS = [['hosp', 'Hospitality & food'], ['clean', 'Cleaning & housekeeping'], ['secur', 'Security'], ['drive', 'Driving & logistics'], ['tech', 'IT & technology'], ['fin', 'Finance & accounting'], ['sales', 'Sales & marketing'], ['health', 'Health & care'], ['build', 'Construction & trades'], ['edu', 'Education & childcare'], ['office', 'Office & administration'], ['gen', 'Other']];
const EJ_GLYPH = {"cup": "<path d='M5 9.5h11v4.2A5.3 5.3 0 0 1 10.7 19h-.4A5.3 5.3 0 0 1 5 13.7z'/><path d='M16 11h1.4a2.6 2.6 0 0 1 0 5.2H15.6'/><path d='M8.2 6.6c0-1 1-1.3 1-2.3M11.4 6.6c0-1 1-1.3 1-2.3'/><path d='M4 21h14'/>", "sparkle": "<path d='M11 3.5c.6 3.9 2.1 5.4 6 6-3.9.6-5.4 2.1-6 6-.6-3.9-2.1-5.4-6-6 3.9-.6 5.4-2.1 6-6z'/><path d='M18 14.5c.3 1.9 1 2.6 2.9 2.9-1.9.3-2.6 1-2.9 2.9-.3-1.9-1-2.6-2.9-2.9 1.9-.3 2.6-1 2.9-2.9z'/>", "shield": "<path d='M12 3.2 19 6v5.6c0 4.4-2.9 8-7 9.2-4.1-1.2-7-4.8-7-9.2V6z'/><path d='m8.8 12.2 2.2 2.2 4.3-4.6'/>", "truck": "<path d='M2.8 6.5h11v9.8h-11z'/><path d='M13.8 9.5h3.8l3 3.4v3.4h-6.8'/><circle cx='7' cy='17.6' r='1.9'/><circle cx='17' cy='17.6' r='1.9'/>", "laptop": "<rect x='4.5' y='5' width='15' height='10.5' rx='1.6'/><path d='M2.5 18.8h19'/><path d='m10 8.6-2 1.7 2 1.7M14 8.6l2 1.7-2 1.7'/>", "note": "<rect x='3' y='6.5' width='18' height='11' rx='2'/><circle cx='12' cy='12' r='2.6'/><path d='M6.5 10v4M17.5 10v4'/>", "megaphone": "<path d='M4 10.2v3.6c0 .7.5 1.2 1.2 1.2H7l8.8 4V5L7 9H5.2C4.5 9 4 9.5 4 10.2z'/><path d='m8 15 1.3 4.4M19 9.5a3.4 3.4 0 0 1 0 5'/>", "pulse": "<path d='M12 20s-7.5-4.4-7.5-10A4.1 4.1 0 0 1 12 7.7 4.1 4.1 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z'/><path d='M7.2 12.6h2.3l1.2-2.2 1.9 4.2 1.3-2h2.9'/>", "hardhat": "<path d='M5.5 15.5v-1.8a6.5 6.5 0 0 1 13 0v1.8'/><path d='M10 8.6V6.4c0-.5.4-.9.9-.9h2.2c.5 0 .9.4.9.9v2.2'/><path d='M3.5 15.5h17v1.8c0 .7-.5 1.2-1.2 1.2H4.7c-.7 0-1.2-.5-1.2-1.2z'/>", "cap": "<path d='M2.5 9.5 12 5l9.5 4.5L12 14z'/><path d='M6.5 11.6v4c0 1.3 2.5 2.9 5.5 2.9s5.5-1.6 5.5-2.9v-4M21.5 9.5v5'/>", "folder": "<path d='M3.5 7.4c0-.9.7-1.6 1.6-1.6h4.2l2 2h7.6c.9 0 1.6.7 1.6 1.6v8.2c0 .9-.7 1.6-1.6 1.6H5.1c-.9 0-1.6-.7-1.6-1.6z'/><path d='M3.5 10.8h17'/>", "bolt": "<path d='M13.4 2.8 5.4 13.4h6l-.9 7.8 8.1-10.6h-6.1z'/>"};
// line icons drawn in the Apple / Huawei manner (24px grid, round joins) — no emoji anywhere
const ejIco = (n, c) => `<svg class="ico${c ? ' ' + c : ''}" viewBox="0 0 24 24" aria-hidden="true">${EJ_GLYPH[n] || EJ_GLYPH.bolt}</svg>`;
const EJ_TPL = {
  hosp:  { n: 'Hospitality', ic: '☕', g: 'cup', c: ['#FF8A3D', '#E8335A', '#FFC857'], kw: 'waiter waitress waiters server barista bartender barman barmaid chef cook kitchen restaurant hotel cafe coffee bar mucoma dishwasher steward catering food hospitality serveur serveuse cuisinier cuisine umutetsi umukarani' },
  clean: { n: 'Cleaning', ic: '✨', g: 'sparkle', c: ['#14B8A6', '#0EA5E9', '#A7C3F3'], kw: 'cleaner cleaning housekeeper housekeeping laundry janitor sweeper maid hygiene sanitation nettoyage menage umukozi isuku' },
  secur: { n: 'Security', ic: '🛡️', g: 'shield', c: ['#1E3A8A', '#2563EB', '#67E8F9'], kw: 'guard security watchman askari bouncer patrol cctv surveillance gardien securite' },
  drive: { n: 'Driving & logistics', ic: '🚚', g: 'truck', c: ['#F97316', '#374151', '#FDBA74'], kw: 'driver moto motorcycle rider delivery courier logistics warehouse loader truck transport dispatch chauffeur livreur umushoferi' },
  tech:  { n: 'Technology', ic: '💻', g: 'laptop', c: ['#6D28D9', '#06B6D4', '#A78BFA'], kw: 'developer software programmer engineer it network helpdesk support data analyst designer web android devops technician computer developpeur informatique' },
  fin:   { n: 'Finance', ic: '💰', g: 'note', c: ['#042F78', '#0D9488', '#FCD34D'], kw: 'accountant accounting cashier bookkeeper finance auditor teller payroll tax budget comptable caissier umubaruramari' },
  sales: { n: 'Sales & marketing', ic: '📣', g: 'megaphone', c: ['#DB2777', '#F43F5E', '#FDA4AF'], kw: 'sales marketing promoter agent brand merchandiser representative advertising commercial vendeur commercial umucuruzi' },
  health:{ n: 'Health & care', ic: '🩺', g: 'pulse', c: ['#0E7490', '#104EB9', '#FECDD3'], kw: 'nurse doctor pharmacist caregiver lab laboratory clinic hospital midwife dentist medical health care infirmier umuforomo' },
  build: { n: 'Construction & trades', ic: '🔧', g: 'hardhat', c: ['#CA8A04', '#475569', '#FDE047'], kw: 'mason builder plumber electrician carpenter welder mechanic painter construction foreman technician tiler carreleur macon umwubatsi' },
  edu:   { n: 'Education', ic: '🎓', g: 'cap', c: ['#0284C7', '#F59E0B', '#7DD3FC'], kw: 'teacher tutor nanny daycare trainer instructor lecturer school childcare nursery enseignant nounou umwarimu' },
  office:{ n: 'Office & admin', ic: '🗂️', g: 'folder', c: ['#4338CA', '#7C3AED', '#C4B5FD'], kw: 'receptionist secretary admin administrator assistant clerk manager supervisor hr officer coordinator customer service call center callcenter data entry reception secretaire gestionnaire' },
  gen:   { n: 'Urgent job', ic: '⚡', g: 'bolt', c: ['#6E5BB3', '#3A2C6E', '#B9A8F5'], kw: '' }
};
const ejNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const ejStem = w => w.length > 4 ? w.replace(/(ies|es|s)$/, m => m === 'ies' ? 'y' : '') : w;
// Chooses the template that fits a job from its TITLE and CATEGORY only.
// A clear word in the title (“Cleaner”) beats a loosely chosen category.
function ejPick(title, category) {
  const t = ejNorm(title), toks = t.split(' ').filter(Boolean).map(ejStem), score = {};
  for (const [id, T] of Object.entries(EJ_TPL)) {
    if (!T.kw) continue; let s = 0;
    for (const k of T.kw.split(' ')) {
      const ks = ejStem(k);
      if (toks.includes(ks) || toks.includes(k)) s += 4;
      else if (ks.length >= 5 && t.includes(ks)) s += 2.5;
      else if (k.includes(' ') && t.includes(k)) s += 4;
    }
    if (id === category) s += 3;
    score[id] = s;
  }
  let best = 'gen', top = 0;
  for (const [id, s] of Object.entries(score)) if (s > top) { top = s; best = id; }
  return top >= 2 ? best : (EJ_TPL[category] ? category : 'gen');
}
const ejNum = n => Number(n).toLocaleString('en-US');
const ejPer = { month: 'month', week: 'week', day: 'day', hour: 'hour', job: 'job' };
function ejPay(m) {
  const a = Number(m.salMin) || 0, b = Number(m.salMax) || 0;
  if (!a && !b) return { v: m.neg ? 'Negotiable' : 'Pay on request', u: '' };
  const v = a && b && a !== b ? ejNum(a) + ' – ' + ejNum(b) : ejNum(a || b);
  return { v: (a && b ? '' : a ? 'From ' : 'Up to ') + v, u: (m.cur || 'RWF') + ' / ' + (ejPer[m.per] || 'month') + (m.neg ? ' · negotiable' : '') };
}
// One liquid card. mini = tiny tab version (icon + title only).
function ejCard(p, mini) {
  const m = p.meta || {}, id = EJ_TPL[p.tpl] ? p.tpl : 'gen', T = EJ_TPL[id], pay = ejPay(m);
  const req = (m.req || []).slice(0, 4).map(r => `<li>${esc(r)}</li>`).join('');
  const ben = (m.ben || []).slice(0, 4).map(r => `<span>${esc(r)}</span>`).join('');
  return `<div class="lqw${mini ? ' mini' : ''}"><div class="lq lq-${id}" style="--a:${T.c[0]};--b:${T.c[1]};--c:${T.c[2]}">
  <i class="lq-b1"></i><i class="lq-b2"></i><i class="lq-b3"></i><i class="lq-d" aria-hidden="true"></i>
  <div class="lq-glass">
    <div class="lq-top"><span class="lq-ic" aria-hidden="true">${ejIco(T.g)}</span><span class="lq-cat">${esc((EJ_CATS.find(c => c[0] === (m.cat || id)) || [0, T.n])[1])}</span>${m.type ? `<span class="lq-type">${esc(m.type)}</span>` : ''}</div>
    <h4 class="lq-t">${esc(p.title)}</h4>
    ${mini ? '' : `<div class="lq-pay"><b>${esc(pay.v)}</b><small>${esc(pay.u)}</small></div>
    ${m.loc ? `<div class="lq-loc"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.6"/></svg>${esc(m.loc)}</div>` : ''}
    ${m.openings > 1 ? `<div class="lq-open">${esc(m.openings)} positions</div>` : ''}
    ${req ? `<ul class="lq-req">${req}</ul>` : ''}
    ${ben ? `<div class="lq-ben">${ben}</div>` : ''}
    ${m.desc ? `<p class="lq-dsc">${esc(m.desc)}</p>` : ''}`}
  </div><span class="lq-spec" aria-hidden="true"></span></div></div>`;
}
// ---- photo cards (Endover): two photos that swap, like the job cards on the Jobs page ----
// Job photos are our own copies of Pixabay photos (/api/media/…), chosen in the Hub. Posts without their own photo
// already arrive with the default photos for that kind of job, filled by the Hub — so the page only shows what it is given.
const ejOkPh = u => typeof u === 'string' && /^\/api\/media\/[A-Za-z0-9_-]{6,40}$/.test(u);
const ejSized = u => u;
// returns up to 2 photos {u, by} for a job
function ejPhotos(tpl, title, m) {
  m = m || {};
  return (Array.isArray(m.photos) ? m.photos : []).filter(ejOkPh).slice(0, 2).map((u, i) => ({ u, by: String((m.credit || [])[i] || '') }));
}
// Field and job photos on the fixed pages (careers, jobs): the page carries placeholders (data-fp="field:hospitality:0"),
// filled from the default photos the Hub chose on Pixabay. Without them the field's icon shows.
function ejFpS() { return window.__ejfp || (window.__ejfp = { map: null, p: null }); }
function ejFieldPics() { const F = ejFpS(); if (!F.p) F.p = fetch('/api/fieldpics').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(m => (F.map = m || {})); return F.p; }
function ejFp(tok) { const m = ejFpS().map || {}, x = /^fp:([a-z]+:[a-z-]+):(\d+)$/.exec(String(tok || '')); if (!x) return ''; const L = m[x[1]] || []; return L.length ? L[+x[2] % L.length] : ''; }
function ejFpFill(root) {
  return ejFieldPics().then(() => { (root || document).querySelectorAll('img[data-fp]').forEach(im => {
    const u = ejFp(im.dataset.fp); im.removeAttribute('srcset');
    if (!u) { (im.closest('.uj-pic, .sk-ph span') || im).remove(); return; }
    if (im.hasAttribute('data-src')) im.dataset.src = u; else im.src = u;
    im.removeAttribute('data-fp'); }); });
}
// One photo card. mini = just the first frame (small tab).
function ejPhotoCard(p, mini) {
  const m = p.meta || {}, id = EJ_TPL[p.tpl] ? p.tpl : 'gen', T = EJ_TPL[id], pay = ejPay(m), ph = ejPhotos(id, p.title, m);
  const cat = esc((EJ_CATS.find(c => c[0] === (m.cat && m.cat !== 'gen' ? m.cat : id)) || [0, T.n])[1]);
  const art = `<div class="pc-f pc-art"><span class="pc-ic" aria-hidden="true">${ejIco(T.g)}</span></div>`;
  const frames = ph.map(x => `<div class="pc-f"><img src="${esc(x.u)}" alt="" loading="eager" decoding="async" onerror="this.parentNode.classList.add('pc-art');this.remove()">${x.by && !mini ? `<span class="pc-cr">Photo: ${esc(x.by)} · Pixabay</span>` : ''}</div>`);
  while (frames.length < 2) frames.push(art);
  const fr = (mini ? frames.slice(0, 1) : frames).map((f, i) => i ? f : f.replace('class="pc-f', 'class="pc-f on')).join('');
  return `<div class="pcw${mini ? ' mini' : ''}"><div class="pc" style="--a:${T.c[0]};--b:${T.c[1]};--c:${T.c[2]}"><div class="pc-ph" data-pc-frames>${fr}${mini ? '' : '<span class="pc-pay">' + esc(pay.v) + (pay.u ? ' <small>' + esc(pay.u.split(' · ')[0]) + '</small>' : '') + '</span>'}</div>
  ${mini ? '' : `<div class="pc-body"><span class="pc-cat">${cat}</span><h3 class="pc-t">${esc(p.title)}</h3>${m.desc ? `<p class="pc-d">${esc(m.desc)}</p>` : ''}<div class="pc-foot">${m.loc ? `<span class="pc-loc">${esc(m.loc)}</span>` : '<span></span>'}${m.openings > 1 ? `<span class="pc-n">${esc(m.openings)} positions</span>` : ''}</div></div>`}</div></div>`;
}
// swaps the photo of a card: frame 0 now, frame 1 after `ms`
function ejPhotoSwap(root, i) { const fs = root.querySelectorAll('.pc-f'); fs.forEach((f, k) => f.classList.toggle('on', k === i)); }
// the card reacts to your finger / pointer: it tilts and its light follows you
function ejLiquidInit() {
  if (window.__lqOn) return; window.__lqOn = true;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; if (calm) return;
  const set = (el, e) => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%'); el.style.setProperty('--rx', ((.5 - y) * 11).toFixed(2) + 'deg'); el.style.setProperty('--ry', ((x - .5) * 13).toFixed(2) + 'deg'); el.classList.add('hot'); };
  const off = el => { el.classList.remove('hot'); ['--mx', '--my', '--rx', '--ry'].forEach(k => el.style.removeProperty(k)); };
  document.addEventListener('pointermove', e => { const el = e.target.closest && e.target.closest('.lqw:not(.mini) .lq'); if (el) set(el, e); }, { passive: true });
  document.addEventListener('pointerout', e => { const el = e.target.closest && e.target.closest('.lq'); if (el && !el.contains(e.relatedTarget)) off(el); }, { passive: true });
}
// Position catalog: broad, grouped, A–Z. “Other” lets a person type a position that isn’t listed.
const EJ_POS = {
  'Hospitality & food': 'Waiter|Waitress|Barman|Barmaid|Bartender|Barista|Chef|Head chef|Sous chef|Cook|Kitchen assistant|Kitchen porter|Dishwasher|Host / Hostess|Restaurant manager|Catering assistant|Caterer|Baker|Pastry chef|Butcher|Room attendant|Hotel receptionist|Front desk agent|Concierge|Bellboy|Banquet server|Food runner|Cafe attendant|Juice maker|Pizza maker|Grill cook|Mixologist|Sommelier|Hotel manager|Lodge manager|Food and beverage manager|Night auditor|Laundry attendant (hotel)',
  'Cleaning & household': 'Cleaner|Janitor|Housekeeper|Housekeeping supervisor|Laundry attendant|Ironing attendant|Window cleaner|Cleaning supervisor|Gardener|Groundskeeper|Pest control technician|Waste collector|Domestic worker|Houseboy|Housegirl|Home cook|Home caretaker|Nanny|Babysitter|Elderly caregiver|Car washer|Carpet cleaner',
  'Security': 'Security guard|Night guard|Day guard|Security supervisor|Security manager|Bouncer|CCTV operator|Bodyguard|Watchman|Gatekeeper|Patrol officer|Store detective|Alarm technician|Fire safety officer|Event security',
  'Driving & logistics': 'Driver|Truck driver|Bus driver|Taxi driver|Moto rider|Delivery rider|Courier|Chauffeur|Van driver|Forklift operator|Warehouse keeper|Storekeeper|Loader|Dispatcher|Logistics officer|Fleet manager|Turn boy|Bus conductor|Heavy equipment operator|Excavator operator|Crane operator|Tractor driver|Ambulance driver|Pilot|Cabin crew|Ground handler|Customs clerk|Clearing agent|Supply chain officer|Procurement officer|Inventory clerk|Mechanic assistant|Tyre fitter|Car mechanic|Driving school instructor',
  'IT & technology': 'Software developer|Web developer|Mobile app developer|Frontend developer|Backend developer|Full-stack developer|UI/UX designer|Graphic designer|Data analyst|Data scientist|Database administrator|Network engineer|System administrator|IT support|Helpdesk agent|Cybersecurity analyst|DevOps engineer|Cloud engineer|QA tester|Product manager|Scrum master|IT manager|Computer technician|Digital marketer|SEO specialist|Social media manager|Video editor|Photographer|Videographer|Animator|Content creator|Copywriter|Website administrator|ICT officer|Software engineer|Machine learning engineer|AI engineer|Phone repair technician|Electronics technician|Telecom technician',
  'Finance & accounting': 'Accountant|Senior accountant|Accounts assistant|Bookkeeper|Cashier|Bank teller|Auditor|Tax officer|Payroll officer|Finance manager|Financial analyst|Credit officer|Loan officer|Banker|Insurance agent|Underwriter|Microfinance officer|Mobile money agent|Treasury officer|Budget officer|Cost accountant|Revenue officer|Bank manager|Investment analyst|Actuary|Compliance officer|Risk officer|Finance officer|Procurement assistant',
  'Sales & marketing': 'Sales representative|Sales executive|Sales manager|Shop attendant|Shop assistant|Retail assistant|Merchandiser|Promoter|Brand ambassador|Marketing officer|Marketing manager|Business development officer|Account manager|Telesales agent|Customer service agent|Call center agent|Customer care officer|Field agent|Distributor|Market researcher|Public relations officer|Communications officer|Event planner|Event staff|Usher|Supermarket attendant|Fashion consultant|Pharmacy sales assistant|Shopkeeper|Stock clerk|Shelf stacker|Market vendor|Street vendor|Airtime seller|Phone seller|Fishmonger|Greengrocer',
  'Health & care': 'Nurse|Midwife|Doctor|General practitioner|Surgeon|Dentist|Pharmacist|Pharmacy assistant|Pharmacy technician|Laboratory technician|Laboratory scientist|Radiographer|Physiotherapist|Clinical officer|Community health worker|Caregiver|Nursing assistant|Paramedic|Veterinarian|Veterinary assistant|Optician|Nutritionist|Psychologist|Counsellor|Social worker|Hospital administrator|Medical receptionist|Medical records clerk|Health inspector|Dental assistant|Anaesthetist|Pediatrician|Gynaecologist|Traditional healer assistant',
  'Construction & trades': 'Mason|Bricklayer|Carpenter|Plumber|Electrician|Welder|Painter|Tiler|Plasterer|Steel fixer|Roofer|Foreman|Site supervisor|Site engineer|Civil engineer|Architect|Quantity surveyor|Land surveyor|Draughtsman|Mechanic|Auto electrician|Panel beater|Motorcycle mechanic|Technician|HVAC technician|Solar technician|Machine operator|Scaffolder|Glazier|Handyman|Labourer|Mine worker|Tailor|Seamstress|Cobbler|Furniture maker|Upholsterer|Fabricator|Interior designer|Landscaper|Water technician',
  'Education & childcare': 'Teacher|Primary school teacher|Secondary school teacher|Nursery teacher|Teaching assistant|Tutor|Lecturer|Head teacher|School administrator|School librarian|Librarian|Trainer|Instructor|Driving instructor|Music teacher|Language teacher|Daycare attendant|School bus attendant|Education officer|Researcher|Early childhood educator|Special needs teacher|Principal',
  'Office & administration': 'Receptionist|Secretary|Personal assistant|Executive assistant|Office assistant|Office manager|Administrative assistant|Data entry clerk|Clerk|Records officer|Filing clerk|HR officer|HR manager|Recruiter|Talent acquisition officer|Operations manager|Manager|General manager|Project manager|Supervisor|Team leader|Coordinator|Programme officer|Monitoring and evaluation officer|Legal officer|Lawyer|Paralegal|Notary|Translator|Interpreter|Office cleaner|Messenger|Executive director|Business analyst|Chief executive|Director',
  'Agriculture & environment': 'Farm worker|Farm manager|Agronomist|Agricultural extension officer|Livestock keeper|Dairy farmer|Poultry attendant|Fish farmer|Irrigation technician|Greenhouse worker|Tea picker|Coffee processor|Forestry officer|Environmental officer|Park ranger|Beekeeper|Food processor|Quality controller|Horticulturist|Veterinary officer|Cooperative officer',
  'Manufacturing & production': 'Production worker|Factory worker|Production supervisor|Quality control inspector|Packer|Packaging operator|Assembler|Line leader|Plant manager|Maintenance technician|Industrial engineer|Printer|Print operator|Textile worker|Brewery operator|Bottling operator|Cement worker|Recycling worker|Machine technician|Welder (factory)',
  'Tourism, beauty & media': 'Tour guide|Travel agent|Reservation agent|Ticketing agent|Safari guide|Driver guide|Journalist|Reporter|Presenter|Radio presenter|TV producer|Camera operator|Sound engineer|DJ|MC|Musician|Dancer|Actor|Artist|Sculptor|Makeup artist|Hairdresser|Barber|Beautician|Nail technician|Masseuse|Spa therapist|Fashion designer|Model|Stylist|Florist|Event decorator|Editor|Producer|Voice-over artist',
  'NGO & public service': 'Project officer|Programme manager|Field officer|Community mobilizer|Protection officer|Humanitarian officer|Policy analyst|Grants officer|Fundraiser|Volunteer coordinator|Local government officer|Customs officer|Immigration officer|Census enumerator|Survey enumerator|Data collector|Research assistant|Livelihoods officer|Gender officer',
  'Energy, mining & utilities': 'Electrical engineer|Mechanical engineer|Power technician|Lineman|Solar installer|Meter reader|Gas station attendant|Fuel attendant|Petroleum engineer|Geologist|Miner|Drill operator|Safety officer|HSE officer|Environmental engineer|Water engineer|Biogas technician',
  'Property': 'Real estate agent|Property manager|Caretaker|Estate manager|Building supervisor|Leasing agent|Valuer|Facility manager|House broker|Landlord assistant',
  'Sports & fitness': 'Football coach|Gym instructor|Personal trainer|Referee|Lifeguard|Sports manager|Swimming instructor|Yoga instructor|Sports analyst|Groundsman',
  'Other': 'Intern|Volunteer|Apprentice|Casual worker|Any available job'
};
const EJ_POS_ALL = (() => { const m = new Map(); for (const [c, v] of Object.entries(EJ_POS)) for (const n of v.split('|')) { const k = n.toLowerCase(); if (!m.has(k)) m.set(k, { n, c }); } return [...m.values()].sort((a, b) => a.n.localeCompare(b.n)); })();
/*LIQUID:END*/
// the bridge My Elite (me.js) uses: the helpers and account pieces of this app, nothing more
window.EJ = { get lang() { return lang }, $, $$, esc, buzz, store, acApi, acCache,
  matchData, loadUrgent, onComplete, getSaved, setSaved, syncSaved, toggleSave, ctryName, hx: HX, openApp, get countries() { return CT().LIST || [] }, get urgent() { return { rw: URG || [], abroad: ABR || [] } },
  openUrgent(id) { const p = (URG || []).concat(ABR || []).find(x => x.id === id); if (p) jvOpen({ kind: 'urgent', post: p }, () => openApply(p)); return !!p } };
})();

// ---- email addresses always shown as written (repairs any "[email protected]" a host or old saved copy left behind) ----
(() => {
  const dec = h => { try { const k = parseInt(h.slice(0, 2), 16); let s = ''; for (let i = 2; i < h.length; i += 2) s += String.fromCharCode(parseInt(h.slice(i, i + 2), 16) ^ k); return decodeURIComponent(escape(s)) } catch (e) { return '' } };
  const fix = () => {
    document.querySelectorAll('.__cf_email__[data-cfemail]').forEach(el => { const t = dec(el.dataset.cfemail); if (t) el.replaceWith(document.createTextNode(t)) });
    document.querySelectorAll('a[href*="/cdn-cgi/l/email-protection#"]').forEach(a => { const t = dec(a.getAttribute('href').split('#')[1] || ''); if (t) a.setAttribute('href', 'mailto:' + t) });
  };
  fix(); document.addEventListener('DOMContentLoaded', fix);
})();
// the Message us tab slides away while the page scrolls, and comes back when you stop (phones; see site.css)
(() => { let t = 0; addEventListener('scroll', () => { const h = document.documentElement; if (!h.classList.contains('ej-scrolling')) h.classList.add('ej-scrolling'); clearTimeout(t); t = setTimeout(() => h.classList.remove('ej-scrolling'), 650) }, { passive: true }) })();

/* brand: rotating slogan, contact icons, hero video */
(()=>{
const svg=(bg,d)=>`<svg class="ej-ic" aria-hidden="true" viewBox="0 0 24 24" style="background:${bg}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const phone='<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>';
const ICONS=[
 ['a[href*="wa.me"],a[href*="whatsapp.com/channel"]',svg('#25D366','<path d="M3 21l1.650-4.950a9 9 0 1 1 3.300 3.300z"/><path d="M9 9c0 3 3 6 6 6l1-1.500-2.500-1-1 1c-1-.500-2-1.500-2.500-2.500l1-1-1-2.500z"/>')],
 ['a[href^="mailto:"]',svg('#EA4335','<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>')],
 ['a[href^="tel:"]',svg('#2563EB',phone)],
 ['a[href*="instagram.com"]',svg('linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)','<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.010"/>')],
 ['a[href*="tiktok.com"]',svg('#010101','<path d="M14 4v11a4 4 0 1 1-4-4M14 4c.500 3 2.500 4.500 5 5"/>')],
 ['a[href*="google.com/maps"]',svg('#D93025','<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.500"/>')]
];
const lines=[['Rwanda',''],['Empowering Careers',''],['Elevating Companies','blue']];
let n=0;
function paint(){
 ICONS.forEach(([q,icon])=>document.querySelectorAll(q).forEach(a=>{
  if(a.dataset.ej||a.matches('.btn,.brand'))return;a.dataset.ej=1;
  const old=a.querySelector('svg');
  if(old)old.outerHTML=icon;else a.insertAdjacentHTML('afterbegin',icon);
 }));
}
function video(){
 const hero=document.querySelector('.hero');
 if(!hero||!document.querySelector('meta[name=ej-video]')||matchMedia('(prefers-reduced-motion:reduce)').matches||navigator.connection?.saveData)return;
 const v=document.createElement('video');
 Object.assign(v,{className:'ej-video',muted:true,loop:true,autoplay:true,playsInline:true,src:'/video/kigali.mp4'});
 v.setAttribute('aria-hidden','true');
 v.onloadeddata=()=>{
  hero.classList.add('has-video');
  const b=document.createElement('button');b.type='button';b.className='ej-pause';b.textContent='Pause video';
  b.onclick=()=>{if(v.paused){v.play();b.textContent='Pause video'}else{v.pause();b.textContent='Play video'}};
  hero.append(b);
 };
 v.onerror=()=>v.remove();
 hero.prepend(v);
}
function start(){
 paint();video();
 new MutationObserver(paint).observe(document.body,{childList:true,subtree:true});
 setInterval(()=>{
  const els=document.querySelectorAll('.ej-r');els.forEach(e=>e.classList.add('out'));
  setTimeout(()=>{n=(n+1)%lines.length;els.forEach(e=>{e.textContent=lines[n][0];e.className='ej-r '+lines[n][1];});},500);
 },3200);
}
document.readyState==='loading'?addEventListener('DOMContentLoaded',start):start();
})();

/* hero: two audiences, auto-advance with pause, swipe, keyboard; stats count up and end on the exact figure */
(()=>{const RM=matchMedia('(prefers-reduced-motion:reduce)').matches,S=new WeakMap();
 const L=h=>[...h.querySelectorAll('.ej-slide')],T=h=>[...h.querySelectorAll('[data-eh-tab]')];
 function go(h,i){const s=S.get(h),l=L(h);i=(i+l.length)%l.length;s.i=i;
  h.dataset.ehI=i;l.forEach((el,k)=>{el.classList.toggle('on',k===i);el.inert=k!==i});
  T(h).forEach((t,k)=>{t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1});
  const nx=l[(i+1)%l.length].querySelector('img');if(nx)nx.loading='eager';return T(h)[i]}
 function tick(h){const s=S.get(h),b=h.querySelector('[data-eh-play]');clearInterval(s.t);
  if(!s.paused&&!s.hold&&!document.hidden)s.t=setInterval(()=>go(h,s.i+1),7000);
  if(b){b.setAttribute('aria-pressed',String(!s.paused));b.classList.toggle('paused',s.paused)}}
 const user=h=>{const s=S.get(h);s.paused=true;tick(h)};
 function count(el){const to=+el.dataset.ejN,f=n=>n.toLocaleString('en-US');if(RM){el.textContent=f(to);return}
  const t0=performance.now(),d=1400;(function f2(t){const p=Math.min(1,(t-t0)/d);el.textContent=f(p<1?Math.round(to*(1-Math.pow(1-p,3))):to);if(p<1)requestAnimationFrame(f2)})(t0)}
 function boot(){document.querySelectorAll('[data-eh]:not([data-eh-on])').forEach(h=>{h.dataset.ehOn=1;
  S.set(h,{i:0,paused:RM,hold:false});tick(h);
  h.addEventListener('mouseenter',()=>{S.get(h).hold=true;tick(h)});h.addEventListener('mouseleave',()=>{S.get(h).hold=false;tick(h)});
  h.addEventListener('focusin',()=>{S.get(h).hold=true;tick(h)});h.addEventListener('focusout',()=>{S.get(h).hold=false;tick(h)});
  const st=h.querySelector('[data-eh-stage]');let x0=null;
  st.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
  st.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50){user(h);go(h,S.get(h).i+(dx<0?1:-1))}});
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.disconnect();h.querySelectorAll('[data-ej-n]').forEach(count)}}));io.observe(h)})}
 document.addEventListener('click',e=>{const t=e.target.closest('[data-eh-tab],[data-eh-step],[data-eh-play]');if(!t)return;const h=t.closest('[data-eh]'),s=S.get(h);if(!s)return;
  if(t.hasAttribute('data-eh-play')){s.paused=!s.paused;tick(h);return}
  user(h);go(h,t.dataset.ehTab!==undefined?+t.dataset.ehTab:s.i+ +t.dataset.ehStep)});
 document.addEventListener('keydown',e=>{const t=e.target.closest&&e.target.closest('[data-eh-tab]');if(!t)return;const h=t.closest('[data-eh]'),s=S.get(h);
  const k={ArrowRight:s.i+1,ArrowLeft:s.i-1,Home:0,End:1}[e.key];if(k===undefined)return;e.preventDefault();user(h);go(h,k).focus()});
 document.addEventListener('visibilitychange',()=>document.querySelectorAll('[data-eh-on]').forEach(tick));
 boot();new MutationObserver(boot).observe(document.body,{childList:true,subtree:true})})();
