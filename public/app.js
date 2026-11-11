/* Elite Jobs Rwanda — the app layer.
   Makes the site feel like an app: instant page changes with a "magic move" (SPA),
   installable and offline (PWA), language and theme switches, WhatsApp sheets. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const S = window.SITE || { whatsapp: [], phones: [], email: '' };
const store = { get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} } };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz = (p = 8) => { try { navigator.vibrate && navigator.vibrate(p) } catch (e) {} };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------- languages: English first; Kinyarwanda and French ----------------
// Kinyarwanda and French texts should be checked by a native speaker before launch.
const T = {
  rw: {
    'gx.p': 'Komeza umanure — iyi myanya yose irafunguye ubu.', 'gx.all': 'Reba imyanya yose ifunguye', 'nav.careers': 'Imyuga', 'nav.guides': 'Inama', 'cx.h': 'Menya imyuga yo mu Rwanda.', 'cx.p': 'Imirimo yose dushyiramo abantu: uko imeze, ibyo abakoresha basaba, n’uko watangira. Bona uwawe, hanyuma udusigire nimero yawe.', 'gd.h': 'Inama ku bashaka akazi', 'gd.p': 'Ibisomwa bigufi kandi bifatika: CV, ikiganiro cy’akazi, icyumweru cya mbere no kwirinda uburiganya.', skip: 'Jya ku bikubiyemo', theme: 'Urumuri cyangwa umwijima', 'nav.saved': 'Imyanya wabitse', 'nav.urgent': 'Byihutirwa', 'u.tag': 'Abakozi bakenewe uyu munsi', 'u.h': 'Akazi kihutirwa', 'u.p': 'Abakoresha bakeneye abantu ubu. Kanda ku kazi usabe mu ntambwe 3 ngufi.', 'u.apply': 'Saba ubu', 'u.all': 'Akazi kose kihutirwa', 'u.view': 'Reba akazi kose kihutirwa', 'u.pick': 'Kanda ku kazi ushaka', 'u.close': 'Funga', 'u.see': 'Reba yose', 'u.share': 'Sangiza', 'cn.h': 'Umwuga mwiza wose utangirira ku kiganiro kimwe cy’ukuri.', 'cn.p': 'Elite Jobs Rwanda ibereyeho icyo kiganiro. Tubwire uwo uri we n’ibyo ushoboye — tuzakubwira aho ukwiye. I Kigali, kuva ku wa Mbere kugeza ku wa Gatandatu.', 'cn.d1': 'Ndashaka akazi', 'cn.d1p': 'Dusigire izina na nimero yawe. Umuntu nyawe wo mu ikipe yacu araguhamagara — si imashini.', 'cn.d2': 'Ndashaka abakozi', 'cn.d2p': 'Tubwire imyanya n’umubare w’abantu. Turabashaka, tukabagenzura, tukabaha urutonde rw’abakwiye.', 'cn.d3': 'Mfite ikibazo', 'cn.d3p': 'Ubufatanye, itangazamakuru, CV yo kohereza, cyangwa ikindi. Twandikire — buri email isomwa n’umuntu.', 'cn.hire': 'Saba abakozi', 'cn.l': 'Imirongo itaziguye', 'cn.lp': 'Kuva ku wa Mbere kugeza ku wa Gatandatu, mu masaha y’akazi. Nituticyakira, turaguhamagara.', 'cn.wa': 'WhatsApp — ku bakoresha n’abafatanyabikorwa', 'cn.b': 'Ibyo twemera', 'cn.b1': 'Impano ziri hose. Amahirwe si ko ari hose.', 'cn.b1p': 'Abantu benshi basigaje gusa kumenyekanishwa ku kazi bagenewe. Ni twe tubamenyekanisha.', 'cn.b2': 'CV ni incamake. Umuntu ni inkuru.', 'cn.b2p': 'Niyo mpamvu tuguhamagara aho kugukuramo.', 'cn.b3': 'Akazi gakwiye ntikaguhemba gusa. Gahindura uwo uba we.', 'cn.b3p': 'Ntituzuza imyanya gusa. Dushyira abantu aho bakurira.', 'cn.q': 'Ikibazo si ukumenya niba witeguye akazi. Ni ukumenya niba akazi kakwiteguye.', 'cn.explore': 'Menya imyuga', 'cn.promise': 'Nimero yawe ikoreshwa gusa kukuvugisha ku kazi — ntigurishwa, ntisangizwa utabyemeye.', 'sh.h': 'Sangiza abandi aka kazi', 'sh.copy': 'Koporora umurongo', 'sh.save': 'Bika ifoto y’akazi', 'sh.saveP': 'Ifoto yo gushyira kuri status cyangwa story', 'sh.more': 'Izindi porogaramu', 'sh.moreP': 'Instagram, Snapchat n’izindi', 'u.ends': 'Birangira mu', 'u.note': 'Akazi kihutirwa gafunga iyo umukoresha abonye abo akeneye.', 'u.s1': 'Wowe', 'u.s2': 'Uburambe', 'u.s3': 'Amafoto', 'u.c1': 'Ibikwerekeye', 'u.c2': 'Uburambe bwawe', 'u.c3': 'Amafoto atatu', 'u.c3p': 'Amafoto asobanutse yafashwe na telefoni arahagije.', 'u.back': 'Subira inyuma', 'u.next': 'Komeza', 'u.submit': 'Ohereza', 'u.ok': 'Ubusabe bwoherejwe', 'u.okp': 'Itsinda ryacu rizaguhamagara vuba. Gumana telefoni yawe hafi.', 'path.h': 'Aho akazi gashobora kukugeza', 'path.p': 'Uko abantu bakunze kuzamuka bava ku mwanya umwe bajya ku wundi. Kanda ku mwanya urebe inzira yawo.', 'path.c0': 'Tangirira hano', 'path.c1': 'Ongera ubumenyi', 'path.c2': 'Yobora itsinda', 'path.c3': 'Yobora ikigo', 'job.day': 'Umunsi usanzwe', 'job.bring': 'Mbere yo gusaba', 'job.bringp': 'Tegura ibi. Bigenzure uko ubibonye; uru rutonde ruguma muri telefoni yawe.', 'job.next': 'Aho bishobora kukugeza', 'job.save': 'Bika', 'job.share': 'Sangiza', 'saved.h': 'Imyanya wabitse', 'saved.p': 'Imyanya wabitse kuri iki gikoresho. Saba igihe witeguye.', 'saved.none': 'Nta mwanya urabika. Kanda ku mutima ku mwanya uwo ari wo wose kugira ngo uwubike hano.', 'emp.build': 'Tegura ubusabe bw\u2019abakozi', 'b.h': 'Tegura ubusabe bw\u2019abakozi', 'b.p': 'Hitamo imyanya n\u2019umubare w\u2019abantu mukeneye. Ubutumwa bwiyandika ubwabwo; bwohereze kuri WhatsApp cyangwa kuri email.', 'b.biz': 'Izina ry\u2019ikigo', 'b.where': 'Aho ari', 'b.when': 'Itariki yo gutangira', 'b.notes': 'Ibindi', 'b.wa': 'Ohereza kuri WhatsApp', 'b.mail': 'Ohereza kuri email', 'b.hint': 'Ongeraho nibura umuntu umwe kugira ngo wohereze ubusabe.', 'nav.home': 'Ahabanza', 'nav.jobs': 'Akazi', 'nav.employers': 'Ku bakoresha', 'nav.contact': 'Twandikire', 'nav.privacy': 'Ibanga',
    'cta.wa': 'Tuvugane kuri WhatsApp', 'cta.msg': 'Twandikire', 'cta.msgapply': 'Saba — dusigire nimero yawe', 'cta.waapply': 'Saba kuri WhatsApp', apply: 'Saba', all: 'Byose', close: 'Funga', install: 'Shyira porogaramu muri telefoni',
    'hero.h': 'Bona akazi kawe gakurikira i Kigali.', 'hero.p': 'Dushakira abantu akazi mu mahoteli, za resitora, ibiro n’ibigo by’ubwikorezi i Kigali. Hitamo umwanya, udusigire izina na nimero yawe, ibindi tubikurikirane.',
    'hero.jobs': 'Reba imyanya ihari', 'facts.roles': 'imyanya ifunguye', 'facts.areas': 'ibice by’akazi', 'facts.where': 'n’ahandi mu Rwanda',
    'jobs.h': 'Imyanya ifunguye', 'jobs.p': 'Imyanya yose iri hano irakinguye ubu. Kanda ku mwanya urebe ibyo usabwa n’uko wasaba.', 'jobs.none': 'Nta mwanya uhuye n’ibyo washakishije. Gerageza irindi jambo, cyangwa utwandikire utubwire icyo ushaka.',
    'match.h': 'Ntuzi umwanya ukubereye?', 'match.p': 'Hitamo icyo ushoboye cyane, tukwereke imyanya wahera ho.', 'match.a': 'Kwakira abakiriya', 'match.as': 'Amahoteli, utubari, za resitora', 'match.b': 'Imibare na mudasobwa', 'match.bs': 'Kwakira amafaranga, inyandiko, kwakira abantu', 'match.c': 'Kuyobora itsinda', 'match.cs': 'Amatsinda y’akazi', 'match.d': 'Akazi ko kugenda', 'match.ds': 'Gutwara imodoka no gucuruza', 'match.r': 'Imyanya yo kureba mbere:',
    'how.h': 'Uko gusaba bikorwa', 'how.1': 'Hitamo umwanya', 'how.1p': 'Reba imyanya ifunguye uhitemo ukubereye.', 'how.2': 'Twandikire', 'how.2p': 'Kanda “Saba” udusigire izina na nimero ya telefoni. Ushobora no kuduhamagara.', 'how.3': 'Ohereza CV utangire', 'how.3p': 'Tugusaba CV, tugategura ikiganiro cy’akazi, tukaguhuza n’umukoresha.',
    'emp.h': 'Mukeneye abakozi? Tubwire abo mushaka.', 'emp.1': 'Abakozi bo mu tubari, resitora, amahoteli, ibiro, abacuruzi n’abashoferi', 'emp.2': 'Dushaka abakandida, tukabagenzura, tukaboherereza abatoranyijwe', 'emp.3': 'Umuntu umwe cyangwa itsinda ryose, i Kigali no mu Rwanda hose', 'emp.wa': 'Saba abakozi kuri WhatsApp', 'emp.mail': 'Twandikire kuri email',
    'c.h': 'Tuvugane', 'c.p': 'Twandikire, uduhamagare cyangwa utwoherereze email. Dusubiza mu masaha y’akazi, kuva ku wa mbere kugeza ku wa gatandatu.', 'c.call': 'Hamagara', 'c.email': 'Ohereza CV kuri email', 'c.cv': 'Ohereza CV kuri email',
    'job.what': 'Akazi', 'job.need': 'Ibyo usabwa', 'job.more': 'Indi myanya isa nawo', 'job.apply': 'Saba uyu mwanya', 'job.applyp': 'Dusigire izina na nimero ya telefoni. Tugusubiza kuri SMS cyangwa tukaguhamagara — nta WhatsApp ikenewe.',
    'off.h': 'Nta interineti ufite', 'off.p': 'Impapuro wafunguye mbere ziracyakora. Jya kuri interineti urebe imyanya mishya.',
    'sheet.wa': 'Hitamo nimero ya WhatsApp', 'sheet.call': 'Hitamo nimero yo guhamagara'
  },
  fr: {
    'gx.p': 'Continuez à défiler — tous ces postes sont ouverts maintenant.', 'gx.all': 'Voir toutes les offres, avec filtres', 'nav.careers': 'Métiers', 'nav.guides': 'Guides', 'cx.h': 'Découvrez les métiers au Rwanda.', 'cx.p': 'Tous les métiers pour lesquels nous plaçons des personnes : en quoi consiste le travail, ce que demandent les employeurs et comment commencer. Trouvez le vôtre, puis écrivez-nous par message.', 'gd.h': 'Guides pour chercheurs d’emploi', 'gd.p': 'Des lectures courtes et pratiques : CV, entretiens, première semaine et sécurité.', skip: 'Aller au contenu', theme: 'Clair ou sombre', 'nav.saved': 'Offres enregistrées', 'nav.urgent': 'Urgent', 'u.tag': 'On recrute aujourd\u2019hui', 'u.h': 'Recrutement urgent', 'u.p': 'Des employeurs cherchent du monde maintenant. Touchez une offre et postulez en 3 étapes.', 'u.apply': 'Postuler', 'u.all': 'Toutes les offres urgentes', 'u.view': 'Voir toutes les offres urgentes', 'u.pick': 'Touchez l\u2019offre que vous voulez', 'u.close': 'Fermer', 'u.see': 'Tout voir', 'u.share': 'Partager', 'cn.h': 'Toute grande carrière commence par une conversation honnête.', 'cn.p': 'Elite Jobs Rwanda existe pour cette conversation. Dites-nous qui vous êtes et ce que vous savez faire — nous vous dirons où est votre place. Kigali, du lundi au samedi.', 'cn.d1': 'Je cherche du travail', 'cn.d1p': 'Laissez votre nom et votre numéro. Une vraie personne de notre équipe vous rappelle — pas un robot.', 'cn.d2': 'Je recrute', 'cn.d2p': 'Dites-nous les postes et le nombre de personnes. Nous les trouvons, les vérifions et vous présentons une sélection utile.', 'cn.d3': 'J’ai une question', 'cn.d3p': 'Partenariats, presse, un CV à envoyer, ou autre chose. Écrivez-nous — chaque e-mail est lu par une personne.', 'cn.hire': 'Demander du personnel', 'cn.l': 'Lignes directes', 'cn.lp': 'Du lundi au samedi, aux heures de bureau. Si nous manquons votre appel, nous rappelons.', 'cn.wa': 'WhatsApp — pour les employeurs et partenaires', 'cn.b': 'Ce que nous croyons', 'cn.b1': 'Le talent est partout. L’accès, non.', 'cn.b1p': 'La plupart des gens sont à une présentation du travail fait pour eux. Cette présentation, c’est nous.', 'cn.b2': 'Un CV est un résumé. Une personne est une histoire.', 'cn.b2p': 'C’est pourquoi nous décrochons le téléphone au lieu de vous filtrer.', 'cn.b3': 'Le bon emploi ne fait pas que payer. Il change qui vous devenez.', 'cn.b3p': 'Nous ne remplissons pas des postes. Nous plaçons des personnes là où elles grandissent.', 'cn.q': 'La question n’est pas de savoir si vous êtes prêt pour le travail. C’est de savoir si le travail est prêt pour vous.', 'cn.explore': 'Explorer les métiers', 'cn.promise': 'Votre numéro sert à vous parler de travail — jamais vendu, jamais partagé sans votre accord.', 'sh.h': 'Partager cette offre', 'sh.copy': 'Copier le lien', 'sh.save': 'Enregistrer la carte', 'sh.saveP': 'Une image pour votre statut ou story', 'sh.more': 'Autres applications', 'sh.moreP': 'Instagram, Snapchat et les autres', 'u.ends': 'Se termine dans', 'u.note': 'Les offres urgentes ferment dès que l\u2019employeur a assez de personnes.', 'u.s1': 'Vous', 'u.s2': 'Expérience', 'u.s3': 'Photos', 'u.c1': 'À propos de vous', 'u.c2': 'Votre expérience', 'u.c3': 'Trois photos', 'u.c3p': 'Des photos nettes prises au téléphone suffisent.', 'u.back': 'Retour', 'u.next': 'Suivant', 'u.submit': 'Envoyer', 'u.ok': 'Candidature envoyée', 'u.okp': 'Notre équipe vous appellera bientôt. Gardez votre téléphone près de vous.', 'path.h': 'Où un emploi peut mener', 'path.p': 'Les évolutions courantes d\u2019un poste à l\u2019autre. Touchez un poste pour voir son parcours.', 'path.c0': 'Commencer ici', 'path.c1': 'Monter en compétences', 'path.c2': 'Diriger une équipe', 'path.c3': 'Diriger l\u2019entreprise', 'job.day': 'Une journée type', 'job.bring': 'Avant de postuler', 'job.bringp': 'Préparez ces documents. Cochez-les au fur et à mesure ; la liste reste sur votre téléphone.', 'job.next': 'Où cela peut mener', 'job.save': 'Enregistrer', 'job.share': 'Partager', 'saved.h': 'Offres enregistrées', 'saved.p': 'Les offres enregistrées sur cet appareil. Postulez quand vous êtes prêt.', 'saved.none': 'Rien d\u2019enregistré pour l\u2019instant. Touchez le cœur d\u2019une offre pour la garder ici.', 'emp.build': 'Préparer une demande', 'b.h': 'Préparez votre demande de personnel', 'b.p': 'Choisissez les postes et le nombre de personnes. Le message s\u2019écrit tout seul ; envoyez-le sur WhatsApp ou par e-mail.', 'b.biz': 'Nom de l\u2019entreprise', 'b.where': 'Lieu', 'b.when': 'Date de début', 'b.notes': 'Autres précisions', 'b.wa': 'Envoyer sur WhatsApp', 'b.mail': 'Envoyer par e-mail', 'b.hint': 'Ajoutez au moins une personne pour envoyer votre demande.', 'nav.home': 'Accueil', 'nav.jobs': 'Emplois', 'nav.employers': 'Employeurs', 'nav.contact': 'Contact', 'nav.privacy': 'Confidentialité',
    'cta.wa': 'Discuter sur WhatsApp', 'cta.msg': 'Écrivez-nous', 'cta.msgapply': 'Postuler — laissez votre numéro', 'cta.waapply': 'Postuler sur WhatsApp', apply: 'Postuler', all: 'Tout', close: 'Fermer', install: 'Installer l’application',
    'hero.h': 'Trouvez votre prochain emploi à Kigali.', 'hero.p': 'Nous plaçons des personnes dans des hôtels, restaurants, bureaux et entreprises de transport à Kigali. Choisissez un poste, laissez votre nom et votre numéro, et nous nous occupons du reste.',
    'hero.jobs': 'Voir les offres', 'facts.roles': 'postes ouverts', 'facts.areas': 'domaines', 'facts.where': 'et partout au Rwanda',
    'jobs.h': 'Offres d’emploi', 'jobs.p': 'Tous ces postes sont ouverts maintenant. Touchez-en un pour voir le travail et comment postuler.', 'jobs.none': 'Aucune offre ne correspond. Essayez un autre mot, ou écrivez-nous pour nous dire ce que vous cherchez.',
    'match.h': 'Vous ne savez pas quel poste vous convient ?', 'match.p': 'Choisissez ce que vous faites le mieux, nous vous montrons les postes à regarder en premier.', 'match.a': 'S’occuper des clients', 'match.as': 'Hôtels, bars, restaurants', 'match.b': 'Chiffres et ordinateurs', 'match.bs': 'Caisse, saisie, accueil', 'match.c': 'Diriger une équipe', 'match.cs': 'Équipes et services', 'match.d': 'Être en mouvement', 'match.ds': 'Conduite et vente', 'match.r': 'Postes à regarder en premier :',
    'how.h': 'Comment postuler', 'how.1': 'Choisissez un poste', 'how.1p': 'Parcourez les offres et choisissez celle qui vous convient.', 'how.2': 'Écrivez-nous', 'how.2p': 'Touchez Postuler et laissez votre nom et votre numéro. Vous pouvez aussi nous appeler.', 'how.3': 'Envoyez votre CV et commencez', 'how.3p': 'Nous vous demandons votre CV, organisons un entretien et vous mettons en contact avec l’employeur.',
    'emp.h': 'Besoin de personnel ? Dites-nous qui vous cherchez.', 'emp.1': 'Personnel de bar, restaurant, hôtel, bureau, vente et chauffeurs', 'emp.2': 'Nous trouvons et vérifions les candidats, puis vous envoyons une sélection', 'emp.3': 'Une personne ou une équipe entière, à Kigali et dans tout le Rwanda', 'emp.wa': 'Demander du personnel sur WhatsApp', 'emp.mail': 'Nous écrire',
    'c.h': 'Parlons-en', 'c.p': 'Écrivez, appelez ou envoyez un e-mail. Nous répondons aux heures de bureau, du lundi au samedi.', 'c.call': 'Appeler', 'c.email': 'Envoyer votre CV', 'c.cv': 'Envoyer votre CV',
    'job.what': 'Le poste', 'job.need': 'Ce qu’il faut', 'job.more': 'Postes similaires', 'job.apply': 'Postuler à ce poste', 'job.applyp': 'Laissez votre nom et votre numéro. Nous répondons par SMS ou par appel — pas besoin de WhatsApp.',
    'off.h': 'Vous êtes hors ligne', 'off.p': 'Les pages déjà ouvertes fonctionnent. Connectez-vous pour voir les dernières offres.',
    'sheet.wa': 'Choisissez un numéro WhatsApp', 'sheet.call': 'Choisissez un numéro à appeler'
  }
};
const EN = { 'sheet.wa': 'Choose a WhatsApp number', 'sheet.call': 'Choose a number to call', 'match.r': 'Roles to look at first:', close: 'Close' };
const LANGS = ['en', 'rw', 'fr'];
let lang = LANGS.includes(store.get('ej-lang')) ? store.get('ej-lang') : 'en';
const t = k => (lang !== 'en' && T[lang][k]) || EN[k] || k;
function applyLang(root = document) {
  document.documentElement.lang = lang === 'rw' ? 'rw' : lang;
  $$('[data-i18n]', root).forEach(el => {
    if (el.dataset.en == null) el.dataset.en = el.textContent;
    const k = el.dataset.i18n; el.textContent = lang === 'en' ? el.dataset.en : (T[lang][k] || el.dataset.en);
  });
  $$('[data-lang-btn]').forEach(b => b.textContent = lang.toUpperCase());
}

// ---------------- theme ----------------
function toggleTheme() {
  const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = cur === 'dark' ? 'light' : 'dark';
  const go = () => { document.documentElement.dataset.theme = next; store.set('ej-theme', next) };
  document.startViewTransition && !reduce ? document.startViewTransition(go) : go();
}

// ---------------- sheet: choose a number ----------------
const waText = title => title ? `Hello Elite Jobs Rwanda, I would like to apply for the ${title} position.` : 'Hello Elite Jobs Rwanda, I am reaching out about job opportunities.';
const WA_ICON = '<svg viewBox="0 0 24 24" fill="#1C9B5F" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z"/></svg>';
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
    document.startViewTransition && !reduce ? document.startViewTransition(run) : run();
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
  const g = $('[data-saved-grid]'); if (g) { let n = 0; $$('.job', g).forEach(c => { const id = $('h3 a', c).getAttribute('href').split('/')[2]; c.hidden = !saved.includes(id); if (!c.hidden) n++ }); $('[data-saved-empty]').hidden = n > 0 }
}
function toggleSave(btn) {
  const id = btn.dataset.save, saved = getSaved(), on = !saved.includes(id);
  buzz(on ? [10, 30, 14] : 8);
  setSaved(on ? [id, ...saved] : saved.filter(x => x !== id));
  btn.classList.remove('pop'); void btn.offsetWidth; if (on) btn.classList.add('pop');
  const title = (window.JOBS || []).find(j => j.id === id);
  toast(on ? `${title ? title.t : 'Job'} saved` : 'Removed from saved jobs');
}

// ---------------- spotlight search ----------------
const PAGES = [{ t: 'Home', u: '/', s: 'Start page' }, { t: 'All open jobs', u: '/jobs/', s: 'Browse and filter' }, { t: 'For employers', u: '/employers/', s: 'Request staff' }, { t: 'Contact', u: '/contact/', s: 'WhatsApp, call, email' }, { t: 'Explore careers', u: '/careers/', s: 'Every field and position' }, { t: 'Guides', u: '/guides/', s: 'CV, interviews, first week' }, { t: 'Saved jobs', u: '/saved/', s: 'On this device' }, { t: 'Privacy', u: '/privacy/', s: 'How we use your information' }];
let spotSel = 0, spotItems = [];
const hl = (text, q) => { const s = esc(text); if (!q) return s; const i = text.toLowerCase().indexOf(q); return i < 0 ? s : esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length)) };
function spotRender() {
  const q = $('#spot-q').value.trim().toLowerCase();
  const jobs = (window.JOBS || []).map(j => ({ t: j.t, s: j.c + ' \u2014 ' + j.s, u: `/jobs/${j.id}/`, score: !q ? 1 : j.t.toLowerCase().startsWith(q) ? 3 : j.t.toLowerCase().includes(q) ? 2 : (j.c + ' ' + j.s).toLowerCase().includes(q) ? 1 : 0 }));
  const pages = PAGES.map(p => ({ ...p, score: !q ? 0 : p.t.toLowerCase().includes(q) ? 2 : p.s.toLowerCase().includes(q) ? 1 : 0 }));
  const fields = (window.CAREERS || []).map(c => ({ t: c.n, s: 'Career field', u: `/careers/${c.u}/`, score: !q ? 0 : c.n.toLowerCase().includes(q) ? 2 : 0 }));
  const gds = (window.GUIDES || []).map(g => ({ t: g.t, s: 'Guide — ' + g.s, u: `/guides/${g.u}/`, score: !q ? 0 : g.t.toLowerCase().includes(q) ? 2 : g.s.toLowerCase().includes(q) ? 1 : 0 }));
  const poss = q.length < 2 ? [] : Object.entries(EJ_POS).flatMap(([field, l]) => { const c = (window.CAREERS || []).find(x => x.n === field); return l.split('|').filter(p => p.toLowerCase().includes(q)).map(p => ({ t: p, s: 'Position in ' + field, u: `/careers/${c ? c.u : 'other'}/`, score: p.toLowerCase().startsWith(q) ? 1.5 : .5 })) });
  spotItems = jobs.concat(pages, fields, gds, poss).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);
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
  if (e.key === 'Enter' && spotItems[spotSel]) { e.preventDefault(); const u = spotItems[spotSel].u; closeSpot(); go(new URL(u, location.href).href) }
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
  draw(); pick(nodes[0].dataset.node);
  addEventListener('resize', draw); box.addEventListener('scroll', draw, { passive: true });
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
  const data = { title: title + ' \u2014 Elite Jobs Rwanda', text: `${title} job in Kigali. Apply on WhatsApp:`, url: location.href.split('#')[0] };
  try { if (navigator.share) { await navigator.share(data); return } } catch (e) { if (e && e.name === 'AbortError') return }
  openSheet('Share this job', [
    { label: 'Send on WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(data.text + ' ' + data.url)}`, ext: true, icon: WA_ICON },
    { label: 'Copy link', href: data.url, icon: '', copy: true }
  ]);
  const c = $('#sheet-list a[href="' + data.url + '"]'); if (c) c.addEventListener('click', ev => { ev.preventDefault(); navigator.clipboard && navigator.clipboard.writeText(data.url).then(() => { closeSheet(); toast('Link copied') }, () => {}) }, { once: true });
}

// ---------------- employer request builder ----------------
function initBuilder(root) {
  const box = $('[data-builder]', root); if (!box) return;
  const counts = {};
  const val = n => ($(`[name="${n}"]`, box).value || '').trim();
  const msg = () => {
    const roles = Object.entries(counts).filter(([, n]) => n > 0);
    if (!roles.length) return '';
    const when = val('when') ? new Date(val('when') + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return ['Hello Elite Jobs Rwanda,', '', `${val('biz') || 'Our business'} needs staff:`, ...roles.map(([r, n]) => `\u2022 ${n} \u00d7 ${r}`), '',
      val('where') ? `Location: ${val('where')}` : '', when ? `Start date: ${when}` : '', val('notes') ? `Notes: ${val('notes')}` : '', '', 'Please send us suitable candidates. Thank you.'].filter((l, i, a) => l || (a[i - 1] && a[i - 1] !== '')).join('\n').trim();
  };
  const render = () => {
    const m = msg(), pv = $('[data-preview]', box), wa = $('[data-send="wa"]', box), ml = $('[data-send="mail"]', box);
    pv.textContent = m || 'Your message will appear here as you choose roles.';
    pv.style.opacity = m ? 1 : .6; wa.disabled = !m; ml.setAttribute('aria-disabled', String(!m));
    ml.href = m ? `mailto:${S.email}?subject=${encodeURIComponent('Staff request' + (val('biz') ? ' \u2014 ' + val('biz') : ''))}&body=${encodeURIComponent(m)}` : '#';
    $('[data-b-hint]', box).hidden = !!m;
  };
  $$('[data-step-role]', box).forEach(b => b.addEventListener('click', () => {
    const r = b.dataset.stepRole; counts[r] = Math.max(0, Math.min(50, (counts[r] || 0) + (+b.dataset.d)));
    $(`[data-count="${CSS.escape(r)}"]`, box).textContent = counts[r]; b.closest('.role-row').classList.toggle('on', counts[r] > 0); buzz(6); render();
  }));
  $$('input,textarea', box).forEach(i => i.addEventListener('input', render));
  $('[data-send="wa"]', box).addEventListener('click', () => { const m = msg(); if (m) { buzz(10); whatsapp(m) } });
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
let URG = null, urgT = null, urgIdx = 0, urgTimer = null, urgRot = null, urgFr = null, urgPaused = false, urgDay = -1;
const leftTxt = ms => { if (ms <= 0) return 'Closed'; const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4); return h >= 48 ? Math.floor(h / 24) + ' days' : h ? `${h} h ${m} min` : `${m} min` };
async function loadUrgent(force) {
  if (!force && URG && Date.now() - urgT < 20000) return URG;
  try { const r = await fetch('/api/urgent', { cache: 'no-store' }); URG = r.ok ? (await r.json()).posts || [] : [] } catch (e) { URG = URG || [] }
  urgT = Date.now(); $$('[data-urgent-link]').forEach(a => a.hidden = !URG.length); return URG;
}
// 0 = Monday … 6 = Sunday. Each day has its own way of advertising; it changes by itself at 00:00 and loops every week.
// ?stage=0…6 in the address previews another day.
function urgMotion() { const q = new URLSearchParams(location.search).get('stage'); return q !== null && /^[0-6]$/.test(q) ? +q : (new Date().getDay() + 6) % 7 }
const UST_NAMES = ['Duo', 'Cinema', 'Deck', 'Poster', 'Orbit', 'Bento', 'Spotlight'];
// the picture of a post, for backgrounds and the cards beside the main one
function urgPic(p) { if (!p) return ''; if (p.kind !== 'card') return p.img || ''; const ph = ejPhotos(EJ_TPL[p.tpl] ? p.tpl : 'gen', p.title, p.meta); return ph[0] ? ph[0].u : '' }
function urgNb(p) {
  if (!p) return ''; const u = urgPic(p), T = EJ_TPL[p.tpl] || EJ_TPL.gen;
  return u ? `<img src="${esc(u)}" alt="" loading="lazy" onerror="this.remove()">` : `<span class="u-nb-art" style="--a:${T.c[0]};--b:${T.c[1]}">${ejIco(T.g)}</span>`;
}
// ---- the stages (one per weekday). Every stage shares the same hooks, so the same engine drives all of them ----
const U_MEDIA = `<div class="u-media" role="button" tabindex="0" data-u-open data-mm="z" aria-label="Apply for this urgent job"><img data-u-img alt="" width="1080" height="1350"><div class="u-card" data-u-card hidden></div></div>`;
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
  }, p.kind === 'card' ? 15000 : 2000);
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
    tickUrgent(box);
    $$('[data-u-island]', box).forEach(is => { $('.ip-la-l', is).textContent = p.title; is.classList.remove('live'); void is.offsetWidth; is.classList.add('live') });
    // Endover cards: the two photos take turns every 3.5 s, and the next card comes after 15 s. Flyers change every 2 s.
    clearInterval(urgFr);
    if (cardKind && !reduce) { let f = 0; urgFr = setInterval(() => { const c = $('[data-u-card]', box); if (!c || !c.isConnected) return clearInterval(urgFr); f = 1 - f; ejPhotoSwap(c, f); buzz(2) }, 3500) }
  };
  box.style.setProperty('--dw', (p.kind === 'card' ? 15 : 2) + 's');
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
  b.setAttribute('aria-label', 'See all ' + URG.length + ' urgent jobs');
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
  $('[data-us-list]', el).innerHTML = URG.map((p, k) => `<li style="--i:${Math.min(k, 12)}"><button type="button" class="us-n" data-us-pick="${k}"${k === urgIdx ? ' aria-current="true"' : ''}>
    <span class="us-app"><img src="/img/logo.svg" alt="" width="38" height="38"></span>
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
  const box = $('[data-urgent]', root); await loadUrgent(force); if (!box) return;
  clearInterval(urgTimer); clearTimeout(urgRot); clearInterval(urgFr);
  if (!URG.length) { box.hidden = true; return }
  box.hidden = false;
  urgDay = urgMotion(); urgStage(box, urgDay);
  urgAllBtn(box); urgShareBtns(box); urgPinned = false; urgPinBar(box);
  $$('[data-u-dots]', box).forEach(d => d.innerHTML = URG.map((p, k) => `<button type="button" role="tab" aria-label="${esc(p.title)}" data-u-go="${k}"></button>`).join(''));
  $$('[data-u-list]', box).forEach(l => l.innerHTML = URG.map((p, k) => `<li><button type="button" data-u-go="${k}">${p.kind === 'card' ? `<span class="u-th">${ejPhotoCard(p, true)}</span>` : `<img src="${esc(p.img)}" alt="">`}<span class="u-lt">${esc(p.title)}</span></button></li>`).join(''));
  $$('[data-u-go]', box).forEach(b => b.addEventListener('click', () => { buzz(); if (+b.dataset.uGo !== urgIdx) showUrgent(root, +b.dataset.uGo, true) }));
  $$('[data-u-open]', box).forEach(b => { b.addEventListener('click', () => openApply(URG[urgIdx])); b.addEventListener('keydown', e => { if (e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openApply(URG[urgIdx]) } }) });
  ejLiquidInit();
  if (!box.__urgBound) {
    box.__urgBound = true;
    // a mouse resting on the ad pauses it; moving away lets it carry on by itself. Keyboard focus pauses it too.
    box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') urgPaused = true });
    box.addEventListener('pointerleave', () => { urgPaused = false });
    box.addEventListener('focusin', e => { try { if (e.target.matches(':focus-visible')) urgPaused = true } catch (x) {} });
    box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget)) urgPaused = false });
    box.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') urgPaused = false });
    if (!reduce && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); mmIn(box) } }, { threshold: .35 }); io.observe(box) }
  }
  document.documentElement.dataset.uMotion = String(urgDay);
  showUrgent(root, Math.min(urgIdx, URG.length - 1), false);
  urgTimer = setInterval(() => {
    if (!box.isConnected) return clearInterval(urgTimer);
    tickUrgent(box);
    if (urgMotion() !== urgDay) initUrgent(root, true); // 00:00 — the next day’s way of advertising starts by itself
  }, 1000);
  // a shared link (/j/ID → /?job=ID#urgent): the advertising phone shows only that job
  const want = new URLSearchParams(location.search).get('job');
  if (want && !box.__jobDone) { box.__jobDone = box.__urgScrolled = true; const k = URG.findIndex(p => p.id === want);
    if (k >= 0) setTimeout(() => urgPin(k), 350); else { box.scrollIntoView(); setTimeout(() => shSay('closed'), 400) }
    try { history.replaceState(history.state, '', location.pathname + '#urgent') } catch (e) {} }
  if (location.hash === '#urgent' && !box.__urgScrolled) { box.__urgScrolled = true; box.scrollIntoView() }
}

// the 3-chapter application
const UA = { post: null, ch: 0, files: [null, null, null] };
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
const UA_DUP = { en: 'You already applied for this job. We have your application — please wait for our call.', rw: 'Wamaze gusaba aka kazi. Ubusabe bwawe twarabubonye — tegereza ko tuguhamagara.', fr: 'Vous avez déjà postulé à cette offre. Nous avons votre candidature — attendez notre appel.' };
function openApply(p) {
  if (!p) return; UA.post = p; UA.ch = 0; UA.files = [null, null, null];
  const f = $('[data-ua-form]'); f.reset(); $$('.shot', f).forEach(s => { s.classList.remove('has'); $('.shot-img', s).style.backgroundImage = '' });
  { const cardKind = p.kind === 'card', im = $('[data-ua-img]'), mn = $('[data-ua-mini]'); im.hidden = cardKind; mn.hidden = !cardKind; if (cardKind) mn.innerHTML = ejPhotoCard(p, true); else im.src = p.img }
  posInit(); posPreset(p); $('[data-ua-memno]').hidden = true;
  $('[data-ua-title]').textContent = p.title; $('[data-ua-left]').textContent = 'Urgent — ends in ' + leftTxt(p.expires - Date.now());
  $('[data-ua-done]').hidden = true; $('[data-ua-foot]').hidden = false; $('[data-ua-err]').textContent = p.kind === 'card' && UA_DONE.has(p, p.title) ? (UA_DUP[lang] || UA_DUP.en) : '';
  lastFocus = document.activeElement;
  const show = () => { const u = $('#ua'); u.classList.add('on'); u.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; $('.pane-l') && ($('.pane-l').style.viewTransitionName = 'none'); setChapter(0) };
  buzz(10); document.startViewTransition && !reduce ? document.startViewTransition(show) : show();
  setTimeout(() => { const i = $('[data-ua-form] [name="name"]'); i && i.focus() }, 350);
}
function closeApply() {
  const u = $('#ua'); if (!u.classList.contains('on')) return;
  const hide = () => { u.classList.remove('on'); u.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; $('.pane-l') && ($('.pane-l').style.viewTransitionName = '') };
  document.startViewTransition && !reduce ? document.startViewTransition(hide) : hide();
  lastFocus && lastFocus.focus && lastFocus.focus();
}
function setChapter(n, back) {
  UA.ch = n; const f = $('[data-ua-form]');
  $$('.ua-ch', f).forEach(c => { const on = +c.dataset.ch === n; c.hidden = !on; c.classList.toggle('back', !!back) });
  $$('[data-ua-step]', f).forEach(li => { const k = +li.dataset.uaStep; li.toggleAttribute('aria-current', k === n); if (k === n) li.setAttribute('aria-current', 'step'); li.classList.toggle('done', k < n) });
  $('[data-ua-back]', f).hidden = n === 0; $('[data-ua-next]', f).hidden = n === 2; $('[data-ua-submit]', f).hidden = n !== 2;
  $('[data-ua-err]').textContent = ''; $('.ua-body', f).scrollTop = 0;
}
function checkChapter(n) {
  const f = $('[data-ua-form]'), v = k => (f.elements[k].value || '').trim(), mark = k => { f.elements[k].setAttribute('aria-invalid', 'true'); f.elements[k].focus() };
  $$('[aria-invalid]', f).forEach(x => x.removeAttribute('aria-invalid'));
  if (n === 0) {
    if (v('name').length < 3) { mark('name'); return 'Please write your full name.' }
    if (!/^[+0-9 ()-]{9,16}$/.test(v('phone'))) { mark('phone'); return 'Check your phone number, for example 0788 123 456.' }
    if (v('lives').length < 2) { mark('lives'); return 'Please say where you live.' }
    if (posValue().length < 2) { $('[data-ua-pos-q]').focus(); return 'Please choose the position you are applying for.' }
  }
  if (n === 1) {
    if (!v('experience')) { mark('experience'); return 'Choose how much experience you have.' }
    if (!v('start')) { mark('start'); return 'Choose when you can start.' }
  }
  if (n === 2) {
    const miss = UA.files.findIndex(x => !x); if (miss >= 0) { $(`[data-file="${miss}"]`, f).focus(); return 'Please add all 3 photos.' }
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
  const f = e.target, err = checkChapter(2); if (err) { buzz([30, 40, 30]); $('[data-ua-err]').textContent = err; return }
  const btn = $('[data-ua-submit]', f); btn.disabled = true; btn.classList.add('busy'); $('.lq-t', btn).textContent = 'Sending…';
  const fd = new FormData();
  ['name', 'phone', 'whatsapp', 'idno', 'born', 'lives', 'experience', 'lastJob', 'education', 'start', 'about', 'website'].forEach(k => fd.append(k, (f.elements[k].value || '').trim()));
  fd.append('position', posValue()); fd.append('member', f.elements.member.checked ? 'yes' : ''); fd.append('memberNo', f.elements.member.checked ? (f.elements.memberNo.value || '').trim() : '');
  fd.append('languages', $$('[data-langs] input:checked', f).map(i => i.value).join(', '));
  fd.append('consent', f.elements.consent.checked ? 'yes' : ''); fd.append('post', UA.post.id);
  UA.files.forEach((b, n) => fd.append('p' + n, b, `photo${n + 1}.jpg`));
  try {
    if (UA_DONE.has(UA.post, posValue())) throw new Error(UA_DUP[lang] || UA_DUP.en);
    const r = await fetch('/api/urgent/apply', { method: 'POST', body: fd }), j = await r.json().catch(() => ({}));
    if (j.dup) { UA_DONE.add(UA.post, posValue()); throw new Error(lang === 'en' ? j.error : (UA_DUP[lang] || j.error)) }
    if (!r.ok) throw new Error(j.error || 'The application didn’t go through. Check your connection and try again.');
    UA_DONE.add(UA.post, posValue());
    buzz([12, 40, 12, 40, 36]); $('[data-ua-err]').textContent = '';
    $$('.ua-ch', f).forEach(c => c.hidden = true); $('[data-ua-foot]').hidden = true; $('[data-ua-done]').hidden = false;
    $$('[data-ua-step]', f).forEach(li => { li.classList.add('done'); li.removeAttribute('aria-current') });
    $('[data-ua-ref]').textContent = `Your reference: ${j.ref}`;
  } catch (x) { buzz([30, 40, 30]); $('[data-ua-err]').textContent = x.message === 'Failed to fetch' ? 'You seem to be offline. Connect and press Submit again; your answers are still here.' : x.message }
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
      out.innerHTML = hit.length ? hit.map((x, i) => `<a class="cx-r" style="animation-delay:${i * 18}ms" href="/careers/${x.u}/">${esc(x.p)} <small>${esc(x.field)}</small></a>`).join('')
        : `<p class="muted">Nothing called “${esc(q.value)}” yet. <button class="btn btn-p btn-s" type="button" data-inq="${esc(q.value)}" data-inq-kind="position">Message us</button></p>`;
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
  const nums = $$('[data-count]', root);
  if (nums.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const el = e.target, to = +el.dataset.count, t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / 1400), v = Math.round(to * (1 - Math.pow(1 - k, 4))); el.textContent = v; if (k < 1) requestAnimationFrame(step); else buzz(4) }; el.textContent = '0'; requestAnimationFrame(step) }), { threshold: .6 });
    nums.forEach(n => io.observe(n));
  }
}
function initPage(root = document) { initScenes(root); initCareers(root); initJobs(root); initMatch(root); initSteps(root); initPaths(root); initChecklist(root); initBuilder(root); initUrgent(root); syncSaved(root); applyLang(root); markNav() }
function markNav() {
  const p = location.pathname;
  $$('.nav-links a').forEach(a => { const h = a.getAttribute('href'); (h !== '/' && p.startsWith(h)) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current') });
}

// ---------------- app-like navigation (SPA) with magic move ----------------
const cache = new Map();
const same = a => a && a.origin === location.origin && !a.hasAttribute('download') && a.target !== '_blank' && !/\.(xml|txt|png|jpg|svg|pdf|webmanifest)$/.test(a.pathname);
async function fetchPage(url) {
  if (cache.has(url)) return cache.get(url);
  const p = fetch(url, { credentials: 'same-origin' }).then(r => { if (!r.ok && r.status !== 404) throw new Error(r.status); return r.text() });
  cache.set(url, p); p.catch(() => cache.delete(url)); return p;
}

// ---------- the website feels native on every device ----------
// html[data-os] = ios | android | mac | win | other (set in <head> before the first paint).
const OS = document.documentElement.dataset.os || 'other';
const TABS = { home: 'home', jobs: 'jobs', job: 'jobs', careers: 'careers', career: 'careers', guides: 'careers', guide: 'careers', saved: 'saved' };
function shellUpdate() {
  const m = $('main'), pg = m && m.dataset.page, cur = TABS[pg] || (location.hash === '#urgent' ? 'urgent' : '');
  $$('.tabbar a').forEach(a => a.setAttribute('aria-current', a.dataset.tab === cur ? 'page' : 'false'));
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
  let html;
  try { html = await fetchPage(url) } catch (e) { location.href = url; return }
  const doc = new DOMParser().parseFromString(html, 'text/html'), nm = $('main', doc);
  if (!nm) { location.href = url; return }
  const swap = () => {
    document.title = doc.title;
    ['description'].forEach(n => { const a = $(`meta[name="${n}"]`), b = $(`meta[name="${n}"]`, doc); a && b && a.setAttribute('content', b.content) });
    const c1 = $('link[rel=canonical]'), c2 = $('link[rel=canonical]', doc); c1 && c2 && (c1.href = c2.href);
    $$('script[type="application/ld+json"]').forEach(s => s.remove());
    $$('script[type="application/ld+json"]', doc).forEach(s => document.head.append(s.cloneNode(true)));
    document.body.className = doc.body.className;
    $('main').replaceWith(document.adoptNode(nm));
    if (push) history.pushState({}, '', url);
    const h = new URL(url, location.href).hash;
    if (h && $(h)) $(h).scrollIntoView(); else window.scrollTo(0, 0);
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
    if (a.pathname === location.pathname && a.hash) return; // in-page jump
    e.preventDefault(); buzz(); go(a.href);
  }
});
addEventListener('popstate', () => { if (window.__usPop) { window.__usPop = false; return } go(location.href, false) });
// prefetch on hover / first touch so pages appear instantly
const pre = e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && same(a) && a.pathname !== location.pathname) fetchPage(a.href).catch(() => {}) };
document.addEventListener('pointerover', pre, { passive: true });
document.addEventListener('touchstart', pre, { passive: true });


// ---------------- "Message us": name + phone instead of WhatsApp ----------------
// The message goes to the Hub's "Open jobs inquiry" rooms; the team answers by SMS or calls. Nothing opens WhatsApp.
const INQ_T = {
  en: { h: 'Message us', hj: 'Apply for this job', p: 'Leave your name and phone number. We reply by SMS or call you — no WhatsApp needed.', n: 'Your full name', ph: 'Phone number', send: 'Send', sending: 'Sending…', ok: 'Sent', okp: n => `We’ll text or call you on ${n}. Keep your phone near you.`, again: 'We already have your number for this — we’ll reach you soon.', note: 'We use your number only to contact you about work.', m: 'I’m a member of Elite Jobs Rwanda', mp: 'Optional — tick it if you already joined us.', close: 'Close', err: 'It didn’t send. Check your connection and try again.' },
  rw: { h: 'Twandikire', hj: 'Saba aka kazi', p: 'Dusigire izina na nimero ya telefoni. Tugusubiza kuri SMS cyangwa tukaguhamagara — nta WhatsApp ikenewe.', n: 'Amazina yawe yose', ph: 'Nimero ya telefoni', send: 'Ohereza', sending: 'Birimo koherezwa…', ok: 'Byoherejwe', okp: n => `Tuzakwandikira cyangwa tuguhamagare kuri ${n}. Gumana telefoni yawe hafi.`, again: 'Nimero yawe twarayibonye — tuzakuvugisha vuba.', note: 'Nimero yawe tuyikoresha gusa tukuvugisha ku kazi.', m: 'Ndi umunyamuryango wa Elite Jobs Rwanda', mp: 'Si itegeko — kanda niba usanzwe uri umunyamuryango.', close: 'Funga', err: 'Ntibyagenze. Reba interineti wongere ugerageze.' },
  fr: { h: 'Écrivez-nous', hj: 'Postuler à ce poste', p: 'Laissez votre nom et votre numéro. Nous répondons par SMS ou par appel — pas besoin de WhatsApp.', n: 'Votre nom complet', ph: 'Numéro de téléphone', send: 'Envoyer', sending: 'Envoi…', ok: 'Envoyé', okp: n => `Nous vous écrirons ou vous appellerons au ${n}. Gardez votre téléphone près de vous.`, again: 'Nous avons déjà votre numéro pour ceci — nous vous contactons bientôt.', note: 'Votre numéro sert uniquement à vous contacter pour du travail.', m: 'Je suis membre d’Elite Jobs Rwanda', mp: 'Facultatif — cochez si vous êtes déjà membre.', close: 'Fermer', err: 'L’envoi a échoué. Vérifiez votre connexion et réessayez.' }
};
const iq = k => (INQ_T[lang] || INQ_T.en)[k];
let inqCtx = null, inqFocus = null;
function inqEl() {
  let el = $('#inq'); if (el) return el;
  el = document.createElement('div'); el.id = 'inq'; el.className = 'inq'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="inq-bg" data-inq-close></div><form class="inq-in" role="dialog" aria-modal="true" aria-labelledby="inq-t" novalidate>
    <i class="inq-grab" aria-hidden="true"></i><button class="inq-x" type="button" data-inq-close aria-label="Close"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>
    <div class="inq-form"><header class="inq-head"><span class="inq-art" data-inq-art aria-hidden="true"></span><div><small data-inq-kicker></small><h2 id="inq-t" data-inq-title></h2></div></header>
    <p class="inq-p" data-inq-p></p>
    <label class="inq-f"><span data-inq-ln></span><input name="name" autocomplete="name" maxlength="60" required></label>
    <label class="inq-f"><span data-inq-lp></span><span class="inq-tel"><b>+250</b><input name="phone" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="16" placeholder="788 123 456" required></span></label>
    <label class="inq-mem"><input type="checkbox" name="member"><span class="inq-box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span><b data-inq-lm></b><small data-inq-lmp></small></span></label>
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <p class="inq-err" data-inq-err role="alert"></p>
    <button class="btn btn-p inq-send" type="submit"></button><small class="inq-note" data-inq-note></small></div>
    <div class="inq-done" hidden><span class="inq-tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><h2 data-inq-ok></h2><p data-inq-okp></p><button class="btn btn-g" type="button" data-inq-close></button></div></form>`;
  document.body.append(el);
  el.addEventListener('click', e => { if (e.target.closest('[data-inq-close]')) { buzz(); inqClose() } });
  $('form', el).addEventListener('submit', inqSend);
  $('form', el).addEventListener('input', () => { $('[data-inq-err]', el).textContent = '' });
  return el;
}
function openInq(title, kind) {
  const el = inqEl(), f = $('form', el), job = title && (window.JOBS || []).find(j => j.t === title);
  inqCtx = job ? { kind: 'job', job: job.id, title: job.t, cat: job.c, loc: job.l || 'Kigali', img: job.i || '' } : title ? { kind: kind || 'position', title } : { kind: 'general', title: 'General message' };
  inqFocus = document.activeElement;
  $('[data-inq-kicker]', el).textContent = job ? [job.c, job.l].filter(Boolean).join(' · ') : title ? (lang === 'rw' ? 'Umwanya' : lang === 'fr' ? 'Poste' : 'Position') : 'Elite Jobs Rwanda';
  $('[data-inq-title]', el).textContent = job ? job.t : title || iq('h');
  const art = $('[data-inq-art]', el); art.innerHTML = job && job.i ? `<img alt="" src="${esc(job.i)}?auto=format&fit=crop&w=160&h=200&q=70" onerror="this.remove()">` : `<svg class="ico" viewBox="0 0 24 24"><path d="M4 6.5c0-1.1.9-2 2-2h12c1.1 0 2 .9 2 2v8c0 1.1-.9 2-2 2h-6.5L7 20v-3.5H6c-1.1 0-2-.9-2-2z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/></svg>`;
  $('[data-inq-p]', el).textContent = iq('p'); $('[data-inq-lm]', el).textContent = iq('m'); $('[data-inq-lmp]', el).textContent = iq('mp'); $('[data-inq-ln]', el).textContent = iq('n'); $('[data-inq-lp]', el).textContent = iq('ph');
  $('.inq-send', f).textContent = iq('send'); $('[data-inq-note]', el).textContent = iq('note'); $('.inq-done .btn', el).textContent = iq('close');
  $('[data-inq-err]', el).textContent = ''; $('.inq-form', el).hidden = false; $('.inq-done', el).hidden = true;
  try { const m = JSON.parse(localStorage.getItem('ej-me') || '{}'); if (m.n && !f.name.value) f.name.value = m.n; if (m.p && !f.phone.value) f.phone.value = m.p; if (m.m) f.member.checked = true } catch (e) {}
  el.classList.add('on'); el.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; buzz([3, 40, 3]);
  try { history.pushState({ inq: 1 }, '') } catch (e) {}
  setTimeout(() => (f.name.value ? f.phone : f.name).focus({ preventScroll: true }), 80);
}
let inqBack = false;
function inqClose(fromBack) {
  const el = $('#inq'); if (!el || !el.classList.contains('on')) return;
  el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  if (!fromBack) { try { if (history.state && history.state.inq) { inqBack = true; history.back() } } catch (e) {} }
  inqFocus && inqFocus.focus && inqFocus.focus({ preventScroll: true });
}
async function inqSend(e) {
  e.preventDefault(); const f = e.target, el = $('#inq'), err = $('[data-inq-err]', el), b = $('.inq-send', f);
  const name = f.name.value.trim(), phone = f.phone.value.trim(); err.textContent = '';
  const d = phone.replace(/\D/g, '').replace(/^250/, '').replace(/^0/, '');
  if (name.length < 2) { err.textContent = lang === 'rw' ? 'Andika izina ryawe.' : lang === 'fr' ? 'Écrivez votre nom.' : 'Write your name.'; buzz([10, 40, 10]); return f.name.focus() }
  if (!/^7[2389]\d{7}$/.test(d)) { err.textContent = lang === 'rw' ? 'Andika nimero yo mu Rwanda, nka 0788 123 456.' : lang === 'fr' ? 'Écrivez un numéro rwandais, comme 0788 123 456.' : 'Write a Rwandan phone number, like 0788 123 456.'; buzz([10, 40, 10]); return f.phone.focus() }
  b.disabled = true; b.textContent = iq('sending');
  try {
    const r = await fetch('/api/inquire', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...inqCtx, name, phone: '0' + d, member: f.member.checked, website: f.website.value, lang }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || iq('err'));
    try { localStorage.setItem('ej-me', JSON.stringify({ n: name, p: '0' + d, m: f.member.checked })) } catch (x) {}
    const nice = '0' + d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6);
    $('[data-inq-ok]', el).textContent = j.again ? '✓' : iq('ok'); $('[data-inq-okp]', el).textContent = j.again ? iq('again') : iq('okp')(nice);
    $('.inq-form', el).hidden = true; $('.inq-done', el).hidden = false; buzz([6, 30, 6, 30, 14]); setTimeout(() => $('.inq-done .btn', el).focus(), 60);
  } catch (x) { err.textContent = x.message || iq('err'); buzz([10, 40, 10]) }
  finally { b.disabled = false; b.textContent = iq('send') }
}
addEventListener('popstate', () => { const el = $('#inq'); if (inqBack || (el && el.classList.contains('on'))) window.__usPop = true; inqBack = false; inqClose(true) });
document.addEventListener('keydown', e => { if (e.key === 'Escape') inqClose() });

// ---------------- global buttons ----------------
function closeDrawer() { const d = $('#drawer'); if (d && d.classList.contains('on')) { d.classList.remove('on'); const m = $('[data-menu]'); m && m.setAttribute('aria-expanded', 'false') } }
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-close]'); if (!b) return;
  if (b.matches('[data-inq]')) { buzz(10); return openInq(b.dataset.inq, b.dataset.inqKind) }
  if (b.matches('[data-wa]')) { buzz(10); return whatsapp(waText(b.dataset.wa)) }
  if (b.matches('[data-wa-text]')) { buzz(10); return whatsapp(b.dataset.waText) }
  if (b.matches('[data-call]')) { buzz(); return call() }
  if (b.matches('[data-theme-btn]')) { buzz(); return toggleTheme() }
  if (b.matches('[data-lang-btn]')) { buzz(); lang = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]; store.set('ej-lang', lang); return applyLang() }
  if (b.matches('[data-menu]')) { const d = $('#drawer'), on = !d.classList.contains('on'); d.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on)); if (on) $('a', d).focus(); return }
  if (b.matches('[data-close]')) { closeSheet(); closeDrawer(); closeSpot() }
  if (b.matches('[data-install]')) return install();
  if (b.matches('[data-save]')) { e.preventDefault(); return toggleSave(b) }
  if (b.matches('[data-share]')) return share(b.dataset.share);
  if (b.matches('[data-spot]')) return openSpot();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); closeDrawer(); closeSpot() } });

// ---------------- installable app (PWA) ----------------
let deferred = null;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $$('[data-install]').forEach(b => b.classList.add('on')) });
if (isIOS && !standalone) $$('[data-install]').forEach(b => b.classList.add('on'));
async function install() {
  if (deferred) { deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; $$('[data-install]').forEach(b => b.classList.remove('on')); return }
  if (isIOS) openSheet('Install EliteJobs', [{ label: '1. Tap the Share button' }, { label: '2. Choose “Add to Home Screen”' }]);
}
function toast(msg) { const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg; document.body.append(d); setTimeout(() => d.remove(), 3200) }
if ('serviceWorker' in navigator && window.isSecureContext) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  addEventListener('offline', () => toast(lang === 'en' ? 'You’re offline. Pages you opened still work.' : t('off.h')));
}

initPage(); shellUpdate();
/*LIQUID:START — shared by the Hub and the website: smart template choice + liquid job cards*/
const EJ_CATS = [['hosp', 'Hospitality & food'], ['clean', 'Cleaning & housekeeping'], ['secur', 'Security'], ['drive', 'Driving & logistics'], ['tech', 'IT & technology'], ['fin', 'Finance & accounting'], ['sales', 'Sales & marketing'], ['health', 'Health & care'], ['build', 'Construction & trades'], ['edu', 'Education & childcare'], ['office', 'Office & administration'], ['gen', 'Other']];
const EJ_GLYPH = {"cup": "<path d='M5 9.5h11v4.2A5.3 5.3 0 0 1 10.7 19h-.4A5.3 5.3 0 0 1 5 13.7z'/><path d='M16 11h1.4a2.6 2.6 0 0 1 0 5.2H15.6'/><path d='M8.2 6.6c0-1 1-1.3 1-2.3M11.4 6.6c0-1 1-1.3 1-2.3'/><path d='M4 21h14'/>", "sparkle": "<path d='M11 3.5c.6 3.9 2.1 5.4 6 6-3.9.6-5.4 2.1-6 6-.6-3.9-2.1-5.4-6-6 3.9-.6 5.4-2.1 6-6z'/><path d='M18 14.5c.3 1.9 1 2.6 2.9 2.9-1.9.3-2.6 1-2.9 2.9-.3-1.9-1-2.6-2.9-2.9 1.9-.3 2.6-1 2.9-2.9z'/>", "shield": "<path d='M12 3.2 19 6v5.6c0 4.4-2.9 8-7 9.2-4.1-1.2-7-4.8-7-9.2V6z'/><path d='m8.8 12.2 2.2 2.2 4.3-4.6'/>", "truck": "<path d='M2.8 6.5h11v9.8h-11z'/><path d='M13.8 9.5h3.8l3 3.4v3.4h-6.8'/><circle cx='7' cy='17.6' r='1.9'/><circle cx='17' cy='17.6' r='1.9'/>", "laptop": "<rect x='4.5' y='5' width='15' height='10.5' rx='1.6'/><path d='M2.5 18.8h19'/><path d='m10 8.6-2 1.7 2 1.7M14 8.6l2 1.7-2 1.7'/>", "note": "<rect x='3' y='6.5' width='18' height='11' rx='2'/><circle cx='12' cy='12' r='2.6'/><path d='M6.5 10v4M17.5 10v4'/>", "megaphone": "<path d='M4 10.2v3.6c0 .7.5 1.2 1.2 1.2H7l8.8 4V5L7 9H5.2C4.5 9 4 9.5 4 10.2z'/><path d='m8 15 1.3 4.4M19 9.5a3.4 3.4 0 0 1 0 5'/>", "pulse": "<path d='M12 20s-7.5-4.4-7.5-10A4.1 4.1 0 0 1 12 7.7 4.1 4.1 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z'/><path d='M7.2 12.6h2.3l1.2-2.2 1.9 4.2 1.3-2h2.9'/>", "hardhat": "<path d='M5.5 15.5v-1.8a6.5 6.5 0 0 1 13 0v1.8'/><path d='M10 8.6V6.4c0-.5.4-.9.9-.9h2.2c.5 0 .9.4.9.9v2.2'/><path d='M3.5 15.5h17v1.8c0 .7-.5 1.2-1.2 1.2H4.7c-.7 0-1.2-.5-1.2-1.2z'/>", "cap": "<path d='M2.5 9.5 12 5l9.5 4.5L12 14z'/><path d='M6.5 11.6v4c0 1.3 2.5 2.9 5.5 2.9s5.5-1.6 5.5-2.9v-4M21.5 9.5v5'/>", "folder": "<path d='M3.5 7.4c0-.9.7-1.6 1.6-1.6h4.2l2 2h7.6c.9 0 1.6.7 1.6 1.6v8.2c0 .9-.7 1.6-1.6 1.6H5.1c-.9 0-1.6-.7-1.6-1.6z'/><path d='M3.5 10.8h17'/>", "bolt": "<path d='M13.4 2.8 5.4 13.4h6l-.9 7.8 8.1-10.6h-6.1z'/>"};
// line icons drawn in the Apple / Huawei manner (24px grid, round joins) — no emoji anywhere
const ejIco = (n, c) => `<svg class="ico${c ? ' ' + c : ''}" viewBox="0 0 24 24" aria-hidden="true">${EJ_GLYPH[n] || EJ_GLYPH.bolt}</svg>`;
const EJ_TPL = {
  hosp:  { n: 'Hospitality', ic: '☕', g: 'cup', c: ['#FF8A3D', '#E8335A', '#FFC857'], kw: 'waiter waitress waiters server barista bartender barman barmaid chef cook kitchen restaurant hotel cafe coffee bar mucoma dishwasher steward catering food hospitality serveur serveuse cuisinier cuisine umutetsi umukarani' },
  clean: { n: 'Cleaning', ic: '✨', g: 'sparkle', c: ['#14B8A6', '#0EA5E9', '#A7F3D0'], kw: 'cleaner cleaning housekeeper housekeeping laundry janitor sweeper maid hygiene sanitation nettoyage menage umukozi isuku' },
  secur: { n: 'Security', ic: '🛡️', g: 'shield', c: ['#1E3A8A', '#2563EB', '#67E8F9'], kw: 'guard security watchman askari bouncer patrol cctv surveillance gardien securite' },
  drive: { n: 'Driving & logistics', ic: '🚚', g: 'truck', c: ['#F97316', '#374151', '#FDBA74'], kw: 'driver moto motorcycle rider delivery courier logistics warehouse loader truck transport dispatch chauffeur livreur umushoferi' },
  tech:  { n: 'Technology', ic: '💻', g: 'laptop', c: ['#6D28D9', '#06B6D4', '#A78BFA'], kw: 'developer software programmer engineer it network helpdesk support data analyst designer web android devops technician computer developpeur informatique' },
  fin:   { n: 'Finance', ic: '💰', g: 'note', c: ['#047857', '#0D9488', '#FCD34D'], kw: 'accountant accounting cashier bookkeeper finance auditor teller payroll tax budget comptable caissier umubaruramari' },
  sales: { n: 'Sales & marketing', ic: '📣', g: 'megaphone', c: ['#DB2777', '#F43F5E', '#FDA4AF'], kw: 'sales marketing promoter agent brand merchandiser representative advertising commercial vendeur commercial umucuruzi' },
  health:{ n: 'Health & care', ic: '🩺', g: 'pulse', c: ['#0E7490', '#10B981', '#FECDD3'], kw: 'nurse doctor pharmacist caregiver lab laboratory clinic hospital midwife dentist medical health care infirmier umuforomo' },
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
  return { v: (a && b ? '' : a ? 'From ' : 'Up to ') + v, u: 'RWF / ' + (ejPer[m.per] || 'month') + (m.neg ? ' · negotiable' : '') };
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
const EJ_PH = (u => 'https://images.unsplash.com/photo-' + u)
const EJ_PHOTOS = {
  hosp: { bartender: '1574096079513-d8259312b785', barman: '1514933651103-005eec06c04b', waiter: '1581579438747-1dc8d17bbce4', waitress: '1565299585323-38d6b0865b47', counter: '1528605248644-14dd04022da1' },
  fin: { cashier: '1556742049-0a67daf4005a', accountant: '1556742049-0a67daf4005a' },
  office: { receptionist: '1573496359142-b8d87734a5a2', manager: '1531482615713-2afd69097998', supervisor: '1573497019940-1c28c88b4f3e' },
  sales: { sales: '1560250097-0b93528c311a' },
  drive: { driver: '1449965408869-eaa3f722e40d' }
};
// Photo URL with the size the cards need. Only Unsplash image addresses are accepted.
const ejOkPh = u => typeof u === 'string' && /^https:\/\/images\.unsplash\.com\/[A-Za-z0-9._~\/?&=%:+-]+$/.test(u);
const ejSized = u => u + (u.includes('?') ? '&' : '?') + (u.includes('auto=format') ? '' : 'auto=format&fit=crop&w=720&q=72');
// returns up to 2 photos {u, by} for a job: the ones chosen in the Hub first, else the built-in set for its field
function ejPhotos(tpl, title, m) {
  m = m || {};
  const own = (Array.isArray(m.photos) ? m.photos : []).filter(ejOkPh).slice(0, 2);
  if (own.length) return own.map((u, i) => ({ u: ejSized(u), by: String((m.credit || [])[i] || '') }));
  const pool = EJ_PHOTOS[tpl]; if (!pool) return [];
  const t = ejNorm(title), keys = Object.keys(pool), hit = keys.find(k => t.includes(k)), out = [], seen = {};
  const add = k => { const u = pool[k]; if (u && !seen[u]) { seen[u] = 1; out.push({ u: ejSized(EJ_PH(u)), by: '' }) } };
  if (hit) add(hit); keys.forEach(add); return out.slice(0, 2);
}
// One photo card. mini = just the first frame (small tab).
function ejPhotoCard(p, mini) {
  const m = p.meta || {}, id = EJ_TPL[p.tpl] ? p.tpl : 'gen', T = EJ_TPL[id], pay = ejPay(m), ph = ejPhotos(id, p.title, m);
  const cat = esc((EJ_CATS.find(c => c[0] === (m.cat && m.cat !== 'gen' ? m.cat : id)) || [0, T.n])[1]);
  const art = `<div class="pc-f pc-art"><span class="pc-ic" aria-hidden="true">${ejIco(T.g)}</span></div>`;
  const frames = ph.map(x => `<div class="pc-f"><img src="${esc(x.u)}" srcset="${esc(x.u)} 1x, ${esc(x.u.replace('w=720', 'w=1440'))} 2x" alt="" loading="eager" decoding="async" onerror="this.parentNode.classList.add('pc-art');this.remove()">${x.by && !mini ? `<span class="pc-cr">Photo: ${esc(x.by)} · Unsplash</span>` : ''}</div>`);
  while (frames.length < 2) frames.push(art);
  const fr = (mini ? frames.slice(0, 1) : frames).map((f, i) => i ? f : f.replace('class="pc-f', 'class="pc-f on')).join('');
  return `<div class="pcw${mini ? ' mini' : ''}"><div class="pc" style="--a:${T.c[0]};--b:${T.c[1]};--c:${T.c[2]}"><div class="pc-ph" data-pc-frames>${fr}${mini ? '' : '<span class="pc-pay">' + esc(pay.v) + (pay.u ? ' <small>' + esc(pay.u.split(' · ')[0]) + '</small>' : '') + '</span>'}</div>
  ${mini ? '' : `<div class="pc-body"><span class="pc-cat">${cat}</span><h4 class="pc-t">${esc(p.title)}</h4>${m.desc ? `<p class="pc-d">${esc(m.desc)}</p>` : ''}<div class="pc-foot">${m.loc ? `<span class="pc-loc">${esc(m.loc)}</span>` : '<span></span>'}${m.openings > 1 ? `<span class="pc-n">${esc(m.openings)} positions</span>` : ''}</div></div>`}</div></div>`;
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
})();
