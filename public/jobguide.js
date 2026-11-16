// Elite Jobs Rwanda — job guide: a full description of any position, made from its name.
// General knowledge about the kind of work; the employer's own details (pay, place, openings, rules) always come from the real job post.
(function (root) {
  'use strict';
  // ---------- families: matched on the position name ----------
  const F = [];
  const fam = (re, d) => F.push(Object.assign({ re }, d));

  fam(/\b(waiter|waitress|banquet server|food runner|host|hostess|cafe attendant)\b/i, {
    ov: 'A {t} is the face of a restaurant or hotel: you welcome guests, help them choose, serve food and drinks and make sure they leave happy.',
    resp: ['Welcome guests and show them to their table', 'Explain the menu, suggest dishes and take orders correctly', 'Serve food and drinks quickly and neatly', 'Check on tables and solve small problems politely', 'Present the bill and handle payment', 'Clear and reset tables and keep your section clean'],
    must: ['Friendly, polite manner with customers', 'Clean, neat appearance', 'Able to stand and walk for long shifts'],
    nice: ['Experience in a restaurant, hotel or bar', 'Basic English for international guests', 'Can use a POS / till'],
    quals: 'No diploma usually needed. Secondary school helps; a hospitality certificate is a plus.',
    skills: ['Customer care', 'Memory for orders', 'Teamwork', 'Speed under pressure', 'Basic English'],
    day: ['Set tables and learn the day’s specials', 'Welcome guests and take orders', 'Serve, check back and refill', 'Handle bills and payment', 'Clear, clean and prepare for the next shift'],
    qs: [['A guest says their food is cold. What do you do?', 'Apologise, take it back at once, tell the kitchen and check on the guest again.'], ['How do you remember many orders at once?', 'Explain your method: writing clearly, repeating back, table numbers.'], ['Why do you want to work in hospitality?', 'Talk about enjoying people and teamwork — be honest and specific.']],
    path: ['Waiter / waitress', 'Head waiter', 'Restaurant supervisor', 'Restaurant manager'] });

  fam(/\b(bartender|barman|barmaid|mixologist|barista|juice maker|sommelier)\b/i, {
    ov: 'A {t} prepares and serves drinks, keeps the bar clean and stocked, and makes the bar a place guests want to come back to.',
    resp: ['Prepare and serve drinks to the bar’s standard', 'Take orders and payments accurately', 'Keep the bar, glasses and tools clean', 'Restock drinks, ice and supplies', 'Check customers’ age and refuse service politely when needed', 'Help count stock at opening and closing'],
    must: ['Honest and careful with money and stock', 'Friendly and calm in a busy bar', 'Able to work evenings and weekends'],
    nice: ['Bar or café experience', 'Knowledge of drinks, coffee or cocktails', 'Basic English'],
    quals: 'No diploma usually needed. A bar or barista course is a plus.',
    skills: ['Drink preparation', 'Cash handling', 'Speed and accuracy', 'Cleanliness', 'Conversation with customers'],
    day: ['Open the bar: clean, set up and check stock', 'Serve drinks and take payments', 'Keep the counter clean during service', 'Restock and wash glasses', 'Close: count stock and cash, clean'],
    qs: [['A customer has had too much to drink and wants more. What do you do?', 'Refuse politely, offer water, and call a supervisor or security if needed.'], ['How do you avoid mistakes with money?', 'Count change back, keep the till tidy, never leave it open.'], ['What drinks can you prepare?', 'Be honest about what you know and that you learn fast.']],
    path: ['Bar staff', 'Head bartender', 'Bar supervisor', 'Bar or beverage manager'] });

  fam(/\b(chef|cook|grill|pizza maker|baker|pastry|caterer|catering|kitchen assistant|kitchen porter|dishwasher|butcher)\b/i, {
    ov: 'A {t} works in the kitchen preparing food safely, cleanly and on time, so every plate leaves the kitchen right.',
    resp: ['Prepare ingredients: wash, cut, measure', 'Cook or help cook dishes to the recipe', 'Keep the kitchen, tools and dishes clean', 'Store food correctly and follow hygiene rules', 'Work fast during busy hours with the team', 'Report low stock and problems early'],
    must: ['Good hygiene and cleanliness', 'Able to work fast and stand for long hours', 'Can follow instructions and recipes'],
    nice: ['Experience in a restaurant or hotel kitchen', 'A cooking or food-safety certificate', 'Knowledge of local and international dishes'],
    quals: 'Kitchen helpers need no diploma. Cooks and chefs usually need experience or a culinary certificate.',
    skills: ['Food hygiene', 'Knife skills', 'Speed', 'Teamwork', 'Organisation'],
    day: ['Clean and set up stations', 'Prepare ingredients for the day', 'Cook during service', 'Clean as you go', 'Close: store food, clean and check stock'],
    qs: [['How do you keep food safe?', 'Clean hands and surfaces, correct storage, separate raw and cooked food.'], ['What dishes can you cook well?', 'Name a few and say how you learned them.'], ['How do you work when many orders come at once?', 'Stay calm, follow the order, communicate with the team.']],
    path: ['Kitchen helper', 'Cook', 'Chef / sous chef', 'Head chef'] });

  fam(/\b(receptionist|front desk|concierge|night auditor|bellboy|reservation agent|ticketing agent)\b/i, {
    ov: 'A {t} welcomes visitors and callers, answers questions, handles bookings or check-ins and keeps information organised — often the first person people meet.',
    resp: ['Welcome visitors and guide them', 'Answer calls, messages and emails professionally', 'Handle check-ins, bookings or appointments', 'Keep records, logbooks and the front area tidy', 'Pass messages to the right colleague quickly', 'Handle simple payments or receipts when needed'],
    must: ['Good communication and a polite manner', 'Clean, professional appearance', 'Basic computer skills'],
    nice: ['Good English (and French is a plus)', 'Experience at a front desk', 'Knowledge of booking systems'],
    quals: 'Secondary school (A-level) usually needed; a certificate in office or hotel work is a plus.',
    skills: ['Communication', 'Organisation', 'Computer and phone use', 'Patience', 'Problem solving'],
    day: ['Open the front desk and check messages', 'Welcome visitors and answer calls', 'Handle bookings or check-ins', 'Update records', 'Hand over to the next shift'],
    qs: [['A visitor is angry and shouting. What do you do?', 'Stay calm, listen, apologise for the trouble and find the right person to help.'], ['How do you handle many calls and visitors at once?', 'Prioritise, ask people politely to wait, note everything.'], ['Which computer programs can you use?', 'Be specific: email, Word, Excel, any booking system.']],
    path: ['Receptionist', 'Senior receptionist / front office supervisor', 'Front office or office manager'] });

  fam(/\b(room attendant|housekeep\w*|cleaner|janitor|laundry|ironing|window cleaner|carpet cleaner|car washer|pest control|waste collector|cleaning supervisor)\b/i, {
    ov: 'A {t} keeps places clean, safe and pleasant — rooms, offices, homes or equipment — to a careful standard.',
    resp: ['Clean rooms, floors, toilets and surfaces to the standard', 'Use cleaning products and machines safely', 'Change linen, collect laundry or rubbish as needed', 'Report damage, lost items or supply needs', 'Follow the cleaning schedule and checklist', 'Respect clients’ privacy and property'],
    must: ['Honest and trustworthy', 'Careful and thorough', 'Physically fit for active work'],
    nice: ['Experience in hotels, offices or homes', 'Knowledge of cleaning products and safety', 'Basic English or French'],
    quals: 'No diploma usually needed.',
    skills: ['Attention to detail', 'Time management', 'Safe use of chemicals', 'Reliability', 'Teamwork'],
    day: ['Collect supplies and the day’s list', 'Clean assigned areas in order', 'Restock and change linen', 'Report problems', 'Store tools and products safely'],
    qs: [['You find money or a phone while cleaning. What do you do?', 'Never keep it — hand it to your supervisor and record it.'], ['How do you make sure nothing is missed?', 'Follow a checklist and a fixed order, top to bottom.'], ['Which cleaning products must never be mixed?', 'Bleach with other chemicals — say you read labels and follow safety rules.']],
    path: ['Cleaner / attendant', 'Senior attendant', 'Housekeeping or cleaning supervisor'] });

  fam(/\b(nanny|babysitter|daycare|housegirl|houseboy|domestic worker|home cook|home caretaker|elderly caregiver|caregiver|nursing assistant)\b/i, {
    ov: 'A {t} looks after a home and the people in it — children, elders or the household — with care, patience and trust.',
    resp: ['Care for children, elders or family members as agreed', 'Prepare meals and keep the home clean', 'Follow the family’s routines, rules and safety', 'Watch health and report any concern quickly', 'Do laundry, shopping or errands when asked', 'Keep the family’s privacy and property safe'],
    must: ['Trustworthy and patient', 'Good hygiene', 'References from past employers are strongly preferred'],
    nice: ['Experience with children or elders', 'First aid knowledge', 'Cooking skills'],
    quals: 'No diploma usually needed; a first-aid or care certificate is a plus.',
    skills: ['Patience and kindness', 'Hygiene', 'Cooking', 'Responsibility', 'Communication'],
    day: ['Morning routines: meals, washing, school or care', 'Cleaning and laundry', 'Cooking and feeding', 'Activities, rest and supervision', 'Evening routines and tidying'],
    qs: [['A child in your care is sick. What do you do?', 'Keep them safe and comfortable and contact the parents at once.'], ['Have you worked for a family before? Can we call them?', 'Prepare a reference with a phone number.'], ['What meals can you cook?', 'Name a few you cook well.']],
    path: ['Domestic worker / nanny', 'Experienced caregiver', 'Professional care assistant'] });

  fam(/\b(security|guard|watchman|gatekeeper|bouncer|patrol|bodyguard|cctv|store detective|event security)\b/i, {
    ov: 'A {t} protects people, buildings and property by watching, controlling access and acting calmly when something goes wrong.',
    resp: ['Control who enters and leaves, and check visitors', 'Patrol the site and watch for risks', 'Keep the logbook and incident reports', 'Respond to alarms and emergencies by the procedure', 'Work with police and colleagues when needed', 'Stay alert for the whole shift'],
    must: ['Honest, disciplined and alert', 'Physically fit', 'Able to work day or night shifts', 'Clean record (police clearance may be asked)'],
    nice: ['Security training or experience', 'Military or police background', 'Basic English or French'],
    quals: 'Secondary school helps; a security-guard training certificate is a plus.',
    skills: ['Observation', 'Calm under pressure', 'Report writing', 'Communication', 'Physical fitness'],
    day: ['Hand-over: read the log and check equipment', 'Control the gate and visitors', 'Patrol on schedule', 'Write the log and any incident', 'Hand over to the next shift'],
    qs: [['Someone without permission insists on entering. What do you do?', 'Stay calm and polite, refuse entry, call your supervisor and record it.'], ['How do you stay alert on a night shift?', 'Patrol on time, avoid sleeping, keep in contact with the team.'], ['Have you dealt with an emergency before?', 'Tell what happened and what you did.']],
    path: ['Guard', 'Senior guard / team leader', 'Security supervisor', 'Security manager'] });

  fam(/\b(driver|chauffeur|moto rider|delivery rider|courier|tractor driver|turn boy|bus conductor)\b/i, {
    ov: 'A {t} moves people or goods safely and on time, looks after the vehicle and follows the road rules.',
    resp: ['Drive safely and follow Rwanda’s traffic rules', 'Plan routes and arrive on time', 'Check the vehicle before and after trips', 'Load, deliver or pick up as agreed and get signatures', 'Keep trip records, fuel and receipts', 'Report accidents, faults or delays at once'],
    must: ['A valid driving licence for the vehicle type (for example A for motorcycles, B for cars, C for trucks, D for buses)', 'Good knowledge of roads in Kigali / Rwanda', 'Clean driving record'],
    nice: ['Several years of driving experience', 'Basic mechanics', 'Basic English for some clients'],
    quals: 'Driving licence of the right category is required; secondary school helps.',
    skills: ['Safe driving', 'Route knowledge', 'Time keeping', 'Vehicle care', 'Customer manners'],
    day: ['Check the vehicle: fuel, oil, tyres, lights', 'Receive the day’s trips', 'Drive and deliver on time', 'Record trips, fuel and receipts', 'Park safely and report problems'],
    qs: [['Which licence categories do you have, and since when?', 'Bring your licence and say exactly which categories.'], ['What do you check before starting a trip?', 'Fuel, oil, water, tyres, brakes, lights, documents.'], ['What do you do after a small accident?', 'Make the scene safe, inform the police and your employer, take photos.']],
    path: ['Driver', 'Senior / long-distance driver', 'Fleet supervisor or dispatcher'] });

  fam(/\b(forklift|warehouse|storekeeper|stock clerk|inventory|loader|shelf stacker|packer|ground handler)\b/i, {
    ov: 'A {t} receives, stores, counts and sends out goods, so the right items are in the right place at the right time.',
    resp: ['Receive goods and check them against delivery notes', 'Store items safely and in order', 'Pick and pack orders correctly', 'Count stock and record movements', 'Keep the store clean and safe', 'Report damage or shortages'],
    must: ['Honest and careful with stock', 'Good with numbers', 'Physically fit for lifting'],
    nice: ['Warehouse or shop experience', 'Basic computer or stock-software use', 'Forklift licence for forklift roles'],
    quals: 'Secondary school is usually enough; storekeepers may need a certificate in logistics or accounting.',
    skills: ['Accuracy', 'Organisation', 'Safe lifting', 'Record keeping', 'Teamwork'],
    day: ['Check deliveries in', 'Store and label goods', 'Prepare orders out', 'Update stock records', 'Clean and secure the store'],
    qs: [['The count doesn’t match the record. What do you do?', 'Recount, check documents, report the difference — never hide it.'], ['How do you lift heavy items safely?', 'Bend the knees, keep the back straight, ask for help or use equipment.'], ['Have you used any stock system?', 'Name it, or say how you kept records on paper.']],
    path: ['Store assistant', 'Storekeeper', 'Warehouse supervisor', 'Logistics officer'] });

  fam(/\b(mechanic|tyre fitter|panel beater|auto electrician)\b/i, {
    ov: 'A {t} finds and fixes problems on vehicles or machines, and keeps them safe and working.',
    resp: ['Inspect vehicles and find faults', 'Repair or replace parts', 'Do regular servicing', 'Test after repair', 'Keep tools and the workshop safe and tidy', 'Explain the repair and cost clearly'],
    must: ['Practical mechanical skills', 'Safety awareness', 'Honesty about faults and costs'],
    nice: ['TVET certificate in mechanics', 'Experience with modern or diesel engines', 'Driving licence'],
    quals: 'A TVET / technical certificate or proven workshop experience.',
    skills: ['Fault finding', 'Use of tools', 'Patience', 'Safety', 'Customer explanation'],
    day: ['Receive vehicles and listen to the problem', 'Diagnose and plan the repair', 'Repair and test', 'Clean up and record work', 'Hand over to the customer'],
    qs: [['How do you find a fault you don’t know?', 'Explain step-by-step checks and asking senior colleagues.'], ['Which vehicles have you worked on?', 'Name makes and types.'], ['How do you stay safe in the workshop?', 'Protective gear, proper lifting, no open flames near fuel.']],
    path: ['Mechanic assistant', 'Mechanic', 'Senior mechanic / workshop supervisor'] });

  fam(/\b(cashier|bank teller|mobile money agent|airtime seller)\b/i, {
    ov: 'A {t} handles customers’ payments accurately and honestly, and keeps the cash and records balanced.',
    resp: ['Receive payments and give correct change', 'Process cash, card or mobile-money transactions', 'Issue receipts', 'Count and balance cash at the start and end of the shift', 'Spot fake notes and suspicious activity', 'Serve customers politely and quickly'],
    must: ['Excellent honesty', 'Good with numbers', 'Careful and accurate'],
    nice: ['Cashier or bank experience', 'Use of a POS / till system', 'Customer service experience'],
    quals: 'Secondary school; a certificate in accounting or banking is a plus for banks.',
    skills: ['Accuracy', 'Cash handling', 'Customer care', 'Concentration', 'Basic computer use'],
    day: ['Count the opening cash', 'Serve customers and record payments', 'Keep the till tidy and safe', 'Report problems', 'Balance and hand over the cash'],
    qs: [['At closing, your cash is short. What do you do?', 'Recount, check receipts, report immediately and honestly.'], ['How do you spot a fake note?', 'Feel, look at security marks, compare with a real one.'], ['How do you stay accurate when busy?', 'Count twice, never rush the change.']],
    path: ['Cashier', 'Head cashier', 'Supervisor / accounts assistant'] });

  fam(/\b(accountant|bookkeeper|accounts assistant|auditor|tax officer|payroll|finance officer|cost accountant|budget officer|treasury|revenue officer|financial analyst|finance manager|actuary)\b/i, {
    ov: 'A {t} keeps the organisation’s money records correct, prepares reports and makes sure taxes and rules are respected.',
    resp: ['Record transactions and keep the books up to date', 'Prepare invoices, payments and reconciliations', 'Prepare monthly reports and budgets', 'Handle tax declarations (e.g. RRA) on time', 'Support audits with clear documents', 'Advise management on costs'],
    must: ['A degree or diploma in accounting or finance', 'Good with numbers and detail', 'Strong computer skills (Excel)'],
    nice: ['CPA / ACCA progress', 'Experience with accounting software (QuickBooks, Sage, Odoo…)', 'Knowledge of Rwanda tax rules'],
    quals: 'Diploma or Bachelor’s in accounting/finance; professional qualifications for senior roles.',
    skills: ['Accuracy', 'Excel', 'Reporting', 'Confidentiality', 'Tax knowledge'],
    day: ['Record new transactions', 'Check and reconcile accounts', 'Prepare payments or reports', 'Answer questions from managers or auditors', 'File documents'],
    qs: [['What is a bank reconciliation and how do you do it?', 'Explain matching the books to the bank statement and investigating differences.'], ['Which accounting software have you used?', 'Name it and what you did in it.'], ['How do you make sure tax deadlines are met?', 'A calendar of deadlines and preparing early.']],
    path: ['Accounts assistant', 'Accountant', 'Senior accountant', 'Finance manager'] });

  fam(/\b(credit officer|loan officer|microfinance|banker|bank manager|insurance agent|underwriter|investment analyst|compliance officer|risk officer)\b/i, {
    ov: 'A {t} works with clients and money products — loans, savings, insurance or investments — checking risk and following the rules.',
    resp: ['Meet and advise clients on products', 'Collect and check client documents', 'Assess risk before approving', 'Follow up repayments or policies', 'Keep accurate records', 'Respect banking rules and confidentiality'],
    must: ['Diploma or degree in finance, economics or business', 'Good communication', 'Honesty and confidentiality'],
    nice: ['Experience in a bank, SACCO or microfinance', 'Sales ability', 'Motorbike licence for field roles'],
    quals: 'Diploma or Bachelor’s in finance, economics or related.',
    skills: ['Risk assessment', 'Client relations', 'Numbers', 'Reporting', 'Negotiation'],
    day: ['Meet clients', 'Review applications and documents', 'Field visits where needed', 'Follow up payments', 'Update records and reports'],
    qs: [['How do you decide if a client can repay a loan?', 'Income, existing debts, history, and the business plan.'], ['A client misses payments. What do you do?', 'Contact them early, understand why, agree a plan.'], ['What products do you know?', 'Name the ones you have sold or managed.']],
    path: ['Officer', 'Senior officer', 'Branch / unit manager'] });

  fam(/\b(sales|telesales|promoter|brand ambassador|field agent|distributor|business development|account manager|merchandiser|shop assistant|shop attendant|retail assistant|supermarket attendant|shopkeeper|vendor|phone seller|fashion consultant|pharmacy sales|fishmonger|greengrocer)\b/i, {
    ov: 'A {t} helps customers choose and buy, reaches sales targets and represents the brand well.',
    resp: ['Welcome customers and understand what they need', 'Explain products and prices clearly', 'Close sales and handle payment or orders', 'Keep the shelves or display neat and stocked', 'Follow up customers and find new ones', 'Report daily sales'],
    must: ['Confident and friendly with people', 'Good communication', 'Honest with money and stock'],
    nice: ['Sales or shop experience', 'Basic English or French', 'Own smartphone for field sales'],
    quals: 'Secondary school; a diploma in marketing or business for senior roles.',
    skills: ['Persuasion', 'Product knowledge', 'Customer care', 'Target focus', 'Record keeping'],
    day: ['Prepare the shop or plan visits', 'Serve or visit customers', 'Present products and close sales', 'Restock and tidy', 'Report the day’s sales'],
    qs: [['Sell me this pen.', 'Ask what the customer needs first, then show how the product helps.'], ['A customer says the price is too high. What do you do?', 'Show the value, offer an option, never be rude.'], ['What was your best sales result?', 'Give a real number or example.']],
    path: ['Sales / shop assistant', 'Sales executive', 'Sales supervisor', 'Sales manager'] });

  fam(/\b(customer service|call center|customer care|helpdesk)\b/i, {
    ov: 'A {t} answers customers’ questions and solves their problems by phone, chat or in person, politely and quickly.',
    resp: ['Answer calls, chats or visitors', 'Understand the problem and solve it or pass it on', 'Record every case clearly', 'Follow up until the customer is helped', 'Explain products and services', 'Keep a calm, polite tone always'],
    must: ['Clear speaking and good listening', 'Patience', 'Basic computer skills'],
    nice: ['Good English and French', 'Call-centre experience', 'Typing speed'],
    quals: 'Secondary school; some roles ask for a diploma.',
    skills: ['Communication', 'Problem solving', 'Typing', 'Patience', 'Languages'],
    day: ['Log in and check open cases', 'Answer calls or chats', 'Record and follow up cases', 'Hand difficult cases to seniors', 'Report the day'],
    qs: [['A customer is very angry on the phone. What do you do?', 'Listen, stay calm, apologise, give a clear next step.'], ['Which languages do you speak well?', 'Be honest about each one.'], ['How fast can you type?', 'Give an estimate or show it.']],
    path: ['Agent', 'Senior agent / team leader', 'Customer service supervisor'] });

  fam(/\b(marketing|digital marketer|seo|social media|public relations|communications|content creator|copywriter|brand)\b/i, {
    ov: 'A {t} gets the brand known and trusted — planning campaigns, creating content and measuring what works.',
    resp: ['Plan and run marketing campaigns', 'Create posts, adverts and content', 'Manage social media pages and replies', 'Measure results and report', 'Work with sales on leads and offers', 'Keep the brand’s look and voice consistent'],
    must: ['Good writing in English (and/or French, Kinyarwanda)', 'Creativity', 'Social-media and computer skills'],
    nice: ['Diploma in marketing or communication', 'Design tools (Canva, Photoshop)', 'Experience with ads (Meta, Google)'],
    quals: 'Diploma or Bachelor’s in marketing, communication or similar, or a strong portfolio.',
    skills: ['Writing', 'Creativity', 'Analytics', 'Planning', 'Design basics'],
    day: ['Check results and messages', 'Create and schedule content', 'Work on a campaign', 'Meet with sales or managers', 'Report results'],
    qs: [['Show us a campaign or post you are proud of.', 'Bring your portfolio or links.'], ['How do you measure if a campaign worked?', 'Reach, clicks, leads, sales — compared with the goal.'], ['Which tools do you use?', 'Name them honestly.']],
    path: ['Marketing assistant', 'Marketing officer', 'Marketing manager'] });

  fam(/\b(developer|software|devops|cloud engineer|qa tester|data scientist|data analyst|machine learning|ai engineer|database administrator|product manager|scrum master)\b/i, {
    ov: 'A {t} builds and improves digital products and data systems, working in a team to deliver reliable software.',
    resp: ['Build, test and improve features or analyses', 'Write clean, documented work', 'Fix bugs and handle support issues', 'Work with designers, testers and managers', 'Review others’ work and share knowledge', 'Keep systems and data secure'],
    must: ['Proven skills in the main tools of the role', 'Problem solving', 'Good English for technical reading'],
    nice: ['Degree in computer science or related', 'A portfolio or GitHub', 'Experience in a team with Git'],
    quals: 'Degree or strong portfolio; for juniors, a bootcamp or projects can be enough.',
    skills: ['Programming / analysis', 'Problem solving', 'Teamwork', 'Learning fast', 'Documentation'],
    day: ['Team check-in', 'Build or analyse', 'Test and review', 'Meetings with the team', 'Document and plan next steps'],
    qs: [['Tell us about a project you built.', 'Explain the problem, your role, the tools and the result.'], ['How do you find the cause of a bug?', 'Reproduce, read the logs, isolate, test the fix.'], ['How do you keep learning?', 'Courses, documentation, side projects.']],
    path: ['Junior', 'Mid-level', 'Senior', 'Lead / manager'] });

  fam(/\b(it support|computer technician|system administrator|network engineer|ict officer|website administrator|phone repair|electronics technician|telecom|cybersecurity|it manager)\b/i, {
    ov: 'A {t} keeps computers, phones, networks and systems working, and helps users when something breaks.',
    resp: ['Install and maintain computers, devices and software', 'Solve user problems quickly', 'Keep the network and internet working', 'Back up data and protect against viruses', 'Keep an inventory of equipment', 'Train users on basic use'],
    must: ['Practical IT or repair skills', 'Problem solving', 'Patience with users'],
    nice: ['Diploma in IT or TVET certificate', 'Networking or security certificates', 'Experience in an office or repair shop'],
    quals: 'Diploma or TVET certificate in IT/electronics, or proven experience.',
    skills: ['Troubleshooting', 'Networking', 'Hardware repair', 'Security basics', 'Communication'],
    day: ['Check systems and tickets', 'Solve user problems', 'Maintenance and updates', 'Repairs or installations', 'Record the work done'],
    qs: [['A user has no internet. How do you check it?', 'Cable/Wi-Fi, IP, router, other users, the provider — step by step.'], ['What do you do to protect data?', 'Backups, updates, antivirus, strong passwords.'], ['What devices have you repaired?', 'Be specific.']],
    path: ['Technician', 'IT officer', 'System administrator', 'IT manager'] });

  fam(/\b(graphic designer|ui\/ux|animator|video editor|photographer|videographer|camera operator)\b/i, {
    ov: 'A {t} creates visuals — designs, photos or videos — that tell a story and represent the client well.',
    resp: ['Understand the brief and the audience', 'Create designs, photos or videos', 'Edit and improve with feedback', 'Deliver files in the right formats on time', 'Keep a tidy archive of work', 'Follow the brand guidelines'],
    must: ['A portfolio of real work', 'Skills in the main tools (e.g. Photoshop, Premiere, Figma)', 'Creativity and attention to detail'],
    nice: ['Diploma in design or media', 'Own equipment (camera, laptop)', 'Social-media content experience'],
    quals: 'A strong portfolio matters most; a diploma is a plus.',
    skills: ['Creativity', 'Software skills', 'Composition', 'Time management', 'Taking feedback'],
    day: ['Review briefs', 'Create or shoot', 'Edit', 'Share drafts and adjust', 'Deliver final files'],
    qs: [['Walk us through your portfolio.', 'Explain the goal of each piece and your role.'], ['How do you handle feedback you disagree with?', 'Listen, explain your reasons, then find the best solution.'], ['Which tools do you use?', 'Name them and your level.']],
    path: ['Junior creative', 'Designer / editor', 'Senior / art director'] });

  fam(/\b(data entry|clerk|filing|records officer|secretary|personal assistant|executive assistant|office assistant|administrative assistant|messenger|census|enumerator|data collector)\b/i, {
    ov: 'A {t} keeps information and the office organised — entering data, preparing documents and helping the team run smoothly.',
    resp: ['Enter and check data accurately', 'Prepare letters, reports and documents', 'File and organise records (paper and digital)', 'Manage schedules, calls or mail', 'Order office supplies', 'Keep information confidential'],
    must: ['Good computer skills (Word, Excel, email)', 'Accuracy', 'Organisation'],
    nice: ['Good English and French', 'Office experience', 'Typing speed'],
    quals: 'Secondary school (A-level); a diploma in secretarial or office work is a plus.',
    skills: ['Typing', 'Excel', 'Organisation', 'Confidentiality', 'Communication'],
    day: ['Check emails and the schedule', 'Enter or update data', 'Prepare documents', 'File and organise', 'Report or hand over'],
    qs: [['How do you make sure the data you enter is correct?', 'Double-check, compare with the source, fix errors early.'], ['How do you organise many tasks?', 'Lists, priorities, deadlines.'], ['How good are you in Excel?', 'Say what you can do: tables, formulas, filters.']],
    path: ['Clerk / assistant', 'Officer', 'Office manager'] });

  fam(/\b(hr officer|hr manager|recruiter|talent acquisition)\b/i, {
    ov: 'A {t} finds, hires and supports people — recruiting, keeping staff records and helping employees and managers.',
    resp: ['Write job adverts and shortlist candidates', 'Organise and run interviews', 'Prepare contracts and staff files', 'Handle leave, attendance and payroll inputs', 'Support training and staff questions', 'Follow labour law'],
    must: ['Diploma or degree in HR, management or related', 'Good communication', 'Confidentiality'],
    nice: ['Knowledge of Rwanda labour law', 'HR software experience', 'Recruitment experience'],
    quals: 'Diploma or Bachelor’s in HR, management, psychology or related.',
    skills: ['Interviewing', 'Organisation', 'Confidentiality', 'Labour law', 'Communication'],
    day: ['Check applications and messages', 'Interviews or calls', 'Update staff files', 'Answer staff questions', 'Report to management'],
    qs: [['How do you choose between two good candidates?', 'Compare against the job needs and references, fairly.'], ['How do you handle a conflict between staff?', 'Listen to both, stay neutral, follow policy.'], ['What do you know about labour law?', 'Mention key points you know.']],
    path: ['HR assistant', 'HR officer', 'HR manager'] });

  fam(/\b(teacher|tutor|lecturer|instructor|trainer|early childhood|teaching assistant|head teacher|principal|special needs|librarian|school administrator|education officer|school bus attendant)\b/i, {
    ov: 'A {t} helps people learn — planning lessons, teaching clearly, checking progress and caring for learners.',
    resp: ['Plan lessons to the curriculum', 'Teach clearly and keep learners engaged', 'Set and mark work and tests', 'Track progress and support those who struggle', 'Keep discipline and a safe class', 'Talk with parents or managers'],
    must: ['A teaching qualification or degree in the subject', 'Clear communication', 'Patience and care'],
    nice: ['Teaching experience', 'Good English (and French if needed)', 'Use of digital tools in class'],
    quals: 'A teaching certificate/diploma or a degree in the subject, depending on level.',
    skills: ['Lesson planning', 'Communication', 'Class management', 'Patience', 'Assessment'],
    day: ['Prepare lessons', 'Teach classes', 'Mark work', 'Support learners', 'Meetings and planning'],
    qs: [['How do you help a learner who is behind?', 'Find the gap, extra practice, encouragement, talk to parents.'], ['How do you keep discipline?', 'Clear rules, fairness, engaging lessons.'], ['Can you show us a short lesson?', 'Prepare a 5-minute demo.']],
    path: ['Assistant / teacher', 'Senior teacher', 'Head of department', 'Head teacher'] });

  fam(/\b(nurse|midwife|clinical officer|paramedic|community health|dental assistant|veterinary assistant)\b/i, {
    ov: 'A {t} cares for patients — checking their condition, giving treatment as prescribed and supporting them and their families.',
    resp: ['Assess and monitor patients', 'Give medicines and treatment as prescribed', 'Keep accurate patient records', 'Educate patients and families', 'Follow hygiene and infection-control rules', 'Respond to emergencies with the team'],
    must: ['The right qualification and registration (e.g. with the national council)', 'Care and responsibility', 'Able to work shifts'],
    nice: ['Experience in a hospital or clinic', 'Specialist training', 'Good English'],
    quals: 'A recognised diploma/degree and a valid licence to practise.',
    skills: ['Clinical care', 'Record keeping', 'Communication', 'Calm under pressure', 'Hygiene'],
    day: ['Hand-over and ward round', 'Check and treat patients', 'Update records', 'Talk with patients and families', 'Hand over'],
    qs: [['How do you prioritise many patients?', 'Urgency first (triage), then routine care.'], ['Is your licence up to date?', 'Bring proof.'], ['Tell us about a difficult case.', 'What happened, what you did, what you learned.']],
    path: ['Staff', 'Senior', 'Unit in-charge / manager'] });

  fam(/\b(doctor|general practitioner|surgeon|dentist|pediatrician|gynaecologist|anaesthetist|veterinarian|physiotherapist|psychologist|optician|nutritionist)\b/i, {
    ov: 'A {t} diagnoses and treats patients in their specialty, working with the care team and following medical ethics.',
    resp: ['Examine and diagnose patients', 'Plan and give treatment', 'Keep clear medical records', 'Explain conditions and treatment to patients', 'Work with nurses and colleagues', 'Follow ethics, safety and confidentiality'],
    must: ['The required degree and a valid licence to practise in Rwanda', 'Strong clinical judgement', 'Confidentiality'],
    nice: ['Specialist experience', 'Research or teaching experience', 'English and French'],
    quals: 'A recognised medical degree in the field and registration with the relevant council.',
    skills: ['Diagnosis', 'Treatment planning', 'Communication', 'Ethics', 'Teamwork'],
    day: ['Consultations or rounds', 'Procedures or treatment', 'Records', 'Team meetings', 'On-call duties where applicable'],
    qs: [['Why this facility?', 'Show you know their services and patients.'], ['How do you explain bad news to a patient?', 'Honestly, kindly, clearly, with support.'], ['Is your registration current?', 'Bring proof.']],
    path: ['Practitioner', 'Senior', 'Head of department'] });

  fam(/\b(pharmac)/i, {
    ov: 'A {t} gives out medicines safely, advises customers on correct use and keeps the pharmacy stock and records in order.',
    resp: ['Dispense medicines as prescribed', 'Advise on dose and side effects', 'Check prescriptions for errors', 'Manage stock and expiry dates', 'Keep records and receipts', 'Serve customers politely'],
    must: ['The right pharmacy qualification for the role', 'Accuracy', 'Honesty'],
    nice: ['Pharmacy experience', 'Stock software', 'English and French'],
    quals: 'Pharmacy diploma/degree; pharmacists need registration.',
    skills: ['Accuracy', 'Medicine knowledge', 'Customer care', 'Stock control', 'Confidentiality'],
    day: ['Open and check stock', 'Serve customers and prescriptions', 'Restock and check expiry', 'Records', 'Close and secure'],
    qs: [['A prescription looks wrong. What do you do?', 'Don’t guess — check with the prescriber.'], ['How do you manage expiry dates?', 'First-expiry-first-out and regular checks.'], ['Which pharmacy software have you used?', 'Name it.']],
    path: ['Assistant', 'Technician', 'Pharmacist / in-charge'] });

  fam(/\b(laboratory|radiographer)\b/i, {
    ov: 'A {t} runs tests and examinations that help doctors diagnose, carefully and safely.',
    resp: ['Collect and handle samples or images correctly', 'Run tests on the equipment', 'Record and report results', 'Maintain and clean equipment', 'Follow safety and quality rules', 'Keep confidentiality'],
    must: ['The right qualification and registration', 'Accuracy', 'Safety awareness'],
    nice: ['Experience with the equipment', 'Quality-control knowledge'],
    quals: 'Diploma/degree in laboratory science or radiography.',
    skills: ['Accuracy', 'Equipment use', 'Safety', 'Records', 'Teamwork'],
    day: ['Prepare equipment', 'Process samples or exams', 'Record results', 'Clean and maintain', 'Report'],
    qs: [['How do you avoid mixing samples?', 'Clear labelling and checking at every step.'], ['What do you do if a machine gives a strange result?', 'Repeat, check controls, report.']],
    path: ['Technician', 'Senior / scientist', 'Lab manager'] });

  fam(/\b(electrician|solar|lineman|power technician|hvac|alarm technician|meter reader|biogas)\b/i, {
    ov: 'A {t} installs, maintains and repairs electrical or energy systems safely and to standard.',
    resp: ['Install wiring, panels or equipment', 'Find and repair faults', 'Test systems for safety', 'Follow safety rules and use protective gear', 'Read plans and diagrams', 'Record work and materials'],
    must: ['Electrical training (TVET or diploma)', 'Strong safety habits', 'Practical experience'],
    nice: ['Solar or industrial experience', 'Driving licence', 'Working at heights'],
    quals: 'A TVET certificate or diploma in electricity/energy.',
    skills: ['Wiring', 'Fault finding', 'Safety', 'Reading diagrams', 'Tool use'],
    day: ['Receive jobs and plan', 'Install or repair', 'Test and make safe', 'Record work', 'Clean up'],
    qs: [['What do you do before working on a circuit?', 'Switch off, lock out, test that it is dead.'], ['Explain a fault you fixed.', 'Describe the symptoms, cause and repair.']],
    path: ['Assistant', 'Technician', 'Senior / supervisor'] });

  fam(/\b(plumber|water technician|irrigation)\b/i, {
    ov: 'A {t} installs and repairs water and drainage systems so they work without leaks.',
    resp: ['Install pipes, taps and tanks', 'Find and fix leaks and blockages', 'Read plans', 'Test systems', 'Keep tools and materials organised', 'Explain work to clients'],
    must: ['Plumbing skills (TVET or experience)', 'Physical fitness', 'Safety awareness'],
    nice: ['Experience on building sites', 'Pump or irrigation knowledge'],
    quals: 'A TVET certificate or proven experience.',
    skills: ['Pipe fitting', 'Fault finding', 'Measuring', 'Tool use', 'Customer care'],
    day: ['Receive jobs', 'Buy or check materials', 'Install or repair', 'Test', 'Clean up and report'],
    qs: [['How do you find a hidden leak?', 'Check meters, pressure, look for damp, test section by section.']],
    path: ['Assistant', 'Plumber', 'Foreman / contractor'] });

  fam(/\b(mason|bricklayer|tiler|plasterer|steel fixer|roofer|scaffolder|labourer|painter|glazier|carpenter|furniture maker|upholsterer|welder|fabricator|handyman|mine worker|miner|drill operator|machine operator|foreman|site supervisor|technician)\b/i, {
    ov: 'A {t} does skilled practical work on building sites, workshops or plants, building things solid, neat and safe.',
    resp: ['Read instructions or plans', 'Prepare materials and tools', 'Do the work to measure and standard', 'Follow site safety and wear protective gear', 'Keep the work area tidy', 'Report progress and problems'],
    must: ['Practical skills in the trade', 'Physical fitness', 'Safety awareness'],
    nice: ['TVET certificate', 'Experience on big projects', 'Own tools'],
    quals: 'Experience matters most; a TVET certificate is a plus.',
    skills: ['Trade skill', 'Measuring', 'Tool use', 'Safety', 'Teamwork'],
    day: ['Safety briefing', 'Prepare materials', 'Work on the task', 'Check quality', 'Clean up and report'],
    qs: [['What projects have you worked on?', 'Name them and your part.'], ['How do you stay safe on site?', 'Protective gear, safe ladders/scaffolds, follow the foreman.'], ['Can you show your work?', 'Bring photos of past work.']],
    path: ['Helper', 'Skilled worker', 'Foreman / supervisor', 'Contractor'] });

  fam(/\b(civil engineer|site engineer|architect|quantity surveyor|land surveyor|draughtsman|interior designer|electrical engineer|mechanical engineer|water engineer|environmental engineer|industrial engineer|petroleum engineer|geologist)\b/i, {
    ov: 'A {t} designs, plans or supervises technical projects so they are safe, on budget and to standard.',
    resp: ['Prepare designs, plans or surveys', 'Supervise work and quality on site', 'Estimate costs and materials', 'Check safety and standards', 'Write reports and keep records', 'Work with clients, contractors and authorities'],
    must: ['A degree in the field', 'Use of technical software (e.g. AutoCAD)', 'Report writing'],
    nice: ['Professional registration', 'Site experience', 'Project-management skills'],
    quals: 'Bachelor’s degree in the field; professional registration for senior roles.',
    skills: ['Technical design', 'Software', 'Supervision', 'Cost estimation', 'Reporting'],
    day: ['Plan or design', 'Site visits', 'Meetings', 'Check quality and costs', 'Reports'],
    qs: [['Describe a project you worked on.', 'Your role, problems and results.'], ['Which software do you use?', 'Name it and your level.']],
    path: ['Junior', 'Engineer / professional', 'Senior', 'Project manager'] });

  fam(/\b(tailor|seamstress|fashion designer|cobbler|textile)\b/i, {
    ov: 'A {t} makes, repairs or designs clothes and shoes to measure, with neat and lasting finishing.',
    resp: ['Take measurements', 'Cut and sew or make items', 'Repair and alter', 'Use machines safely', 'Deliver on time', 'Advise customers'],
    must: ['Sewing or making skills', 'Attention to detail', 'Neatness'],
    nice: ['Fashion training', 'Experience with machines', 'A portfolio of work'],
    quals: 'Experience or a TVET certificate in tailoring.',
    skills: ['Measuring', 'Sewing', 'Design', 'Finishing', 'Customer care'],
    day: ['Take orders', 'Cut and sew', 'Fittings', 'Finishing', 'Deliveries'],
    qs: [['Show us something you made.', 'Bring photos or a sample.']],
    path: ['Assistant', 'Tailor', 'Designer / workshop owner'] });

  fam(/\b(hairdresser|barber|beautician|makeup|nail technician|masseuse|spa therapist|stylist)\b/i, {
    ov: 'A {t} makes clients look and feel their best, with skill, hygiene and good conversation.',
    resp: ['Welcome clients and understand what they want', 'Perform the service to a high standard', 'Keep tools and the space clean and hygienic', 'Advise on care and products', 'Book appointments', 'Keep clients coming back'],
    must: ['Skills in the service', 'Hygiene', 'Friendly manner'],
    nice: ['Beauty training certificate', 'Photos of your work', 'Regular clients'],
    quals: 'Experience or a beauty/hair training certificate.',
    skills: ['Technique', 'Hygiene', 'Creativity', 'Customer care', 'Time management'],
    day: ['Prepare the station', 'Serve clients', 'Clean and sterilise tools', 'Book and remind clients', 'Close up'],
    qs: [['Show us your best work.', 'Bring photos.'], ['A client doesn’t like the result. What do you do?', 'Listen, fix what you can, stay polite.']],
    path: ['Assistant', 'Stylist / therapist', 'Senior / salon manager'] });

  fam(/\b(tour guide|safari guide|driver guide|travel agent)\b/i, {
    ov: 'A {t} helps visitors discover Rwanda — planning trips, guiding them safely and sharing the country’s story.',
    resp: ['Plan or guide trips and tours', 'Share accurate information about places and culture', 'Keep visitors safe and on time', 'Handle bookings and changes', 'Solve problems on the road', 'Collect feedback'],
    must: ['Good English (other languages are a plus)', 'Knowledge of Rwanda’s sites', 'Friendly, confident manner'],
    nice: ['Tourism diploma or guide certificate', 'Driving licence for driver-guides', 'Experience with international clients'],
    quals: 'Tourism diploma or certificate is a plus.',
    skills: ['Storytelling', 'Languages', 'Organisation', 'Safety', 'Customer care'],
    day: ['Prepare the itinerary', 'Meet guests', 'Guide and explain', 'Handle meals and transport', 'Report'],
    qs: [['Tell us about one place in Rwanda as if we were tourists.', 'Practise a short, accurate story.']],
    path: ['Guide / agent', 'Senior guide', 'Tour operations manager'] });

  fam(/\b(journalist|reporter|presenter|radio presenter|tv producer|editor|producer|sound engineer|dj|mc|voice-over)\b/i, {
    ov: 'A {t} creates and presents content for audiences — accurate, interesting and on time.',
    resp: ['Research and prepare content', 'Record, write or present', 'Edit to quality', 'Meet deadlines', 'Check facts and follow media ethics', 'Engage the audience'],
    must: ['Clear voice or writing', 'Creativity', 'Portfolio or demo'],
    nice: ['Journalism or media training', 'Experience with equipment', 'Several languages'],
    quals: 'Media diploma or a strong demo/portfolio.',
    skills: ['Communication', 'Editing', 'Research', 'Creativity', 'Time management'],
    day: ['Plan the show or story', 'Research', 'Record or present', 'Edit', 'Publish and review'],
    qs: [['Show us your demo or published work.', 'Bring links or recordings.']],
    path: ['Assistant', 'Presenter / reporter', 'Producer / editor'] });

  fam(/\b(farm|livestock|dairy|poultry|fish farmer|greenhouse|tea picker|beekeeper|gardener|groundskeeper|groundsman|landscaper|horticultur\w*|agronom\w*|extension officer|veterinary officer|coffee processor|food processor|quality controller|cooperative officer|forestry|park ranger|environmental officer)\b/i, {
    ov: 'A {t} works with land, crops, animals or the environment — growing, caring and protecting with good practices.',
    resp: ['Prepare land, plant, water or feed as needed', 'Care for crops, animals or green spaces', 'Spot pests or disease and act early', 'Use tools and inputs safely', 'Keep simple records', 'Harvest, process or report as required'],
    must: ['Practical farm or outdoor experience', 'Physical fitness', 'Reliability'],
    nice: ['Agriculture training or diploma', 'Knowledge of modern techniques', 'Record keeping'],
    quals: 'Experience for field roles; a diploma/degree in agriculture for officer roles.',
    skills: ['Crop/animal care', 'Tool use', 'Observation', 'Records', 'Teamwork'],
    day: ['Early start and checks', 'Field or animal work', 'Treatment or maintenance', 'Harvest or processing', 'Records and clean-up'],
    qs: [['What crops or animals have you worked with?', 'Be specific.'], ['How do you notice an animal or plant is sick?', 'Changes in eating, colour, growth, behaviour.']],
    path: ['Worker', 'Supervisor', 'Farm manager / officer'] });

  fam(/\b(production|factory|assembler|packaging|bottling|brewery|cement worker|recycling|print operator|printer|quality control|line leader|plant manager|maintenance technician|machine technician)\b/i, {
    ov: 'A {t} keeps production running — operating machines or lines safely, meeting targets and quality.',
    resp: ['Operate machines or work on the line', 'Check product quality', 'Follow safety and hygiene rules', 'Report faults and stoppages', 'Keep the area clean', 'Record output'],
    must: ['Reliability and punctuality', 'Safety awareness', 'Able to work shifts'],
    nice: ['Factory experience', 'TVET certificate', 'Machine skills'],
    quals: 'Secondary school or TVET; experience for technical roles.',
    skills: ['Machine use', 'Quality checking', 'Safety', 'Teamwork', 'Stamina'],
    day: ['Shift briefing', 'Run the line', 'Quality checks', 'Cleaning', 'Hand over'],
    qs: [['What do you do if the machine is unsafe?', 'Stop, report, never bypass safety.']],
    path: ['Operator', 'Line leader', 'Production supervisor'] });

  fam(/\b(project officer|programme|program officer|field officer|monitoring and evaluation|grants|community mobilizer|protection officer|humanitarian|livelihoods|gender officer|policy analyst|fundraiser|volunteer coordinator|local government|immigration officer|research assistant|researcher|market researcher)\b/i, {
    ov: 'A {t} plans, runs and reports on projects or research that improve communities, working with partners and the people served.',
    resp: ['Plan and carry out project activities', 'Work with communities and partners', 'Collect and report data', 'Manage budgets and timelines', 'Write clear reports', 'Follow the organisation’s rules and ethics'],
    must: ['A degree in a related field', 'Good English writing', 'Computer skills'],
    nice: ['NGO or government experience', 'Kinyarwanda and French', 'Data or M&E skills'],
    quals: 'Bachelor’s degree in social sciences, development or the project field.',
    skills: ['Planning', 'Report writing', 'Community work', 'Data', 'Teamwork'],
    day: ['Plan activities', 'Field visits', 'Meetings with partners', 'Data and reports', 'Follow-up'],
    qs: [['Describe a project you helped deliver.', 'Goals, your role, results.'], ['How do you measure impact?', 'Indicators, baseline, data collection.']],
    path: ['Assistant', 'Officer', 'Manager'] });

  fam(/\b(real estate|property manager|caretaker|estate manager|building supervisor|leasing agent|house broker|valuer|facility manager|landlord)\b/i, {
    ov: 'A {t} looks after properties and the people in them — renting, selling, maintaining and keeping records.',
    resp: ['Show properties and explain terms', 'Handle tenants or buyers', 'Collect rent or payments', 'Arrange repairs and maintenance', 'Keep contracts and records', 'Follow up complaints'],
    must: ['Good communication', 'Honesty', 'Organisation'],
    nice: ['Real-estate experience', 'Knowledge of Kigali areas', 'Driving licence'],
    quals: 'Secondary school or a diploma; valuers need professional qualifications.',
    skills: ['Negotiation', 'Customer care', 'Records', 'Problem solving', 'Area knowledge'],
    day: ['Viewings and calls', 'Tenant issues', 'Maintenance follow-up', 'Payments', 'Records'],
    qs: [['A tenant pays late. What do you do?', 'Remind politely, agree a plan, follow the contract.']],
    path: ['Agent / caretaker', 'Property manager', 'Estate manager'] });

  fam(/\b(coach|gym instructor|personal trainer|swimming instructor|yoga instructor|lifeguard|referee|sports)\b/i, {
    ov: 'A {t} helps people train safely and improve, with motivation, knowledge and care.',
    resp: ['Plan sessions and programmes', 'Teach and correct technique', 'Keep people safe', 'Track progress', 'Keep equipment clean and safe', 'Motivate and encourage'],
    must: ['Skill and fitness in the sport', 'Safety and first-aid awareness', 'Communication'],
    nice: ['Coaching certificate', 'Experience', 'First-aid certificate'],
    quals: 'A coaching or instructor certificate is a plus.',
    skills: ['Coaching', 'Fitness', 'Safety', 'Motivation', 'Planning'],
    day: ['Prepare sessions', 'Coach', 'Check equipment', 'Track progress', 'Plan next sessions'],
    qs: [['How do you keep people safe while training?', 'Warm-up, correct technique, watch for strain, first aid.']],
    path: ['Assistant', 'Coach / instructor', 'Head coach / manager'] });

  fam(/\b(lawyer|legal officer|paralegal|notary)\b/i, {
    ov: 'A {t} gives legal advice, prepares documents and protects the organisation’s or client’s rights under the law.',
    resp: ['Advise on legal questions', 'Draft and review contracts and documents', 'Represent or support cases', 'Research laws and regulations', 'Keep files confidential', 'Meet deadlines'],
    must: ['Law degree (and bar admission for lawyers)', 'Excellent writing', 'Confidentiality'],
    nice: ['Experience in the sector', 'English and French'],
    quals: 'Law degree; lawyers and notaries need the required licence.',
    skills: ['Legal research', 'Drafting', 'Negotiation', 'Ethics', 'Communication'],
    day: ['Review cases', 'Draft documents', 'Meetings', 'Research', 'Filing'],
    qs: [['Tell us about a contract you drafted.', 'Its purpose and key clauses — without confidential details.']],
    path: ['Paralegal / junior', 'Legal officer / lawyer', 'Senior counsel'] });

  fam(/\b(translator|interpreter|language teacher)\b/i, {
    ov: 'A {t} carries meaning accurately between languages, in writing or speech.',
    resp: ['Translate or interpret accurately', 'Research terms', 'Keep the right tone', 'Meet deadlines', 'Keep information confidential', 'Proofread'],
    must: ['Excellent level in the languages', 'Accuracy', 'Confidentiality'],
    nice: ['Translation training', 'Subject knowledge (legal, medical…)'],
    quals: 'A degree in languages or proven skill.',
    skills: ['Languages', 'Writing', 'Listening', 'Research', 'Ethics'],
    day: ['Receive work', 'Translate or interpret', 'Check terms', 'Proofread', 'Deliver'],
    qs: [['Translate this short paragraph.', 'Expect a small test.']],
    path: ['Translator', 'Senior', 'Lead / agency'] });

  fam(/\b(fuel attendant|gas station)\b/i, {
    ov: 'A {t} serves fuel to customers safely, handles payment and keeps the station clean.',
    resp: ['Fuel vehicles safely', 'Take cash, card or mobile-money payment', 'Check oil, water or tyres when asked', 'Keep the forecourt clean', 'Follow fire-safety rules', 'Balance the pump readings and cash'],
    must: ['Honesty with money', 'Safety awareness', 'Friendly manner'],
    nice: ['Station experience', 'Customer-service experience'],
    quals: 'Secondary school.',
    skills: ['Cash handling', 'Safety', 'Customer care', 'Accuracy', 'Stamina'],
    day: ['Read the pumps', 'Serve customers', 'Clean', 'Safety checks', 'Balance and hand over'],
    qs: [['What is the most important safety rule at a station?', 'No smoking or phones near pumps, engine off, know the fire procedure.']],
    path: ['Attendant', 'Supervisor', 'Station manager'] });

  fam(/\b(event planner|event staff|event decorator|florist|usher)\b/i, {
    ov: 'A {t} helps events happen beautifully and on time — planning, setting up and serving guests.',
    resp: ['Prepare and set up the venue', 'Follow the event plan and timing', 'Welcome and guide guests', 'Handle decoration or flowers', 'Solve problems on the day', 'Pack up and report'],
    must: ['Reliability and punctuality', 'Neat appearance', 'Teamwork'],
    nice: ['Event experience', 'Creativity', 'Basic English'],
    quals: 'No diploma usually needed for event staff; planners benefit from training or experience.',
    skills: ['Organisation', 'Creativity', 'Customer care', 'Stamina', 'Problem solving'],
    day: ['Briefing', 'Set up', 'Event service', 'Fix problems', 'Pack up'],
    qs: [['Something goes wrong during the event. What do you do?', 'Stay calm, fix it quietly, tell the lead.']],
    path: ['Event staff', 'Coordinator', 'Event manager'] });

  fam(/\b(intern|volunteer|apprentice|casual worker|any available job)\b/i, {
    ov: 'As a {t}, you join a team to learn and help — a good first step to build experience and references.',
    resp: ['Support the team with daily tasks', 'Learn the procedures and tools', 'Ask questions and take notes', 'Be on time and reliable', 'Take on more as you learn', 'Respect the workplace rules'],
    must: ['Willingness to learn', 'Reliability', 'Good attitude'],
    nice: ['Studies in a related field', 'Basic computer skills'],
    quals: 'No experience needed; studies in a related field help.',
    skills: ['Learning', 'Teamwork', 'Communication', 'Reliability', 'Initiative'],
    day: ['Morning briefing', 'Tasks with a mentor', 'Learning and practice', 'Questions and feedback', 'Wrap-up'],
    qs: [['What do you want to learn here?', 'Be specific and honest.'], ['Why should we choose you?', 'Your attitude, reliability and interest.']],
    path: ['Intern / apprentice', 'Junior staff', 'Full staff member'] });


  fam(/\b(restaurant manager|hotel manager|lodge manager|food and beverage manager)\b/i, {
    ov: 'A {t} runs a hospitality business day to day — the team, the guests, the quality and the money — so every guest has a great stay or meal.',
    resp: ['Lead and schedule the team and train new staff', 'Keep service, food and cleanliness to standard', 'Handle guest feedback and complaints', 'Control stock, costs and daily takings', 'Plan menus, events or occupancy with the owners', 'Report results and fix problems early'],
    must: ['Several years in hospitality, including supervising staff', 'Strong customer care and leadership', 'Good English'],
    nice: ['Diploma or degree in hospitality management', 'Experience with hotel or restaurant software', 'French'],
    quals: 'Hospitality diploma/degree or long proven experience.',
    skills: ['Leadership', 'Guest relations', 'Cost control', 'Planning', 'Problem solving'],
    day: ['Morning check of the property and bookings', 'Team briefing', 'Walk the floor and meet guests', 'Stock, costs and suppliers', 'Daily report'],
    qs: [['How do you turn an unhappy guest into a happy one?', 'Listen, apologise, fix fast, follow up.'], ['How do you control costs without lowering quality?', 'Stock control, waste reduction, staff planning.']],
    path: ['Supervisor', 'Assistant manager', 'Manager', 'General manager'] });

  fam(/\b(manager|general manager|operations manager|office manager|project manager|supervisor|team leader|coordinator|director|chief executive|executive director|business analyst|hospital administrator)\b/i, {
    ov: 'A {t} plans and organises work, leads people and makes decisions so the team or organisation reaches its goals.',
    resp: ['Set goals and plan the work', 'Lead, motivate and develop the team', 'Track progress, budgets and results', 'Solve problems and make decisions', 'Report to leadership or the board', 'Work with clients, partners and other departments'],
    must: ['Relevant experience, including leading people', 'Strong communication', 'Planning and organisation'],
    nice: ['A degree in management or the field', 'Project-management training', 'English and French'],
    quals: 'A diploma or degree is common; senior roles need several years of leadership.',
    skills: ['Leadership', 'Planning', 'Decision making', 'Communication', 'Reporting'],
    day: ['Check priorities and results', 'Team meetings', 'Solve issues', 'Meet partners or clients', 'Plan and report'],
    qs: [['Tell us about a goal your team reached under your lead.', 'Give numbers and your exact role.'], ['How do you handle a team member who is underperforming?', 'Understand why, agree a plan, support, follow up.']],
    path: ['Team leader', 'Supervisor / manager', 'Senior manager', 'Director'] });

  fam(/\b(dispatcher|logistics officer|fleet manager|supply chain|procurement|clearing agent|customs clerk|customs officer)\b/i, {
    ov: 'A {t} makes sure goods, vehicles and purchases move on time and at the right cost, with the right papers.',
    resp: ['Plan deliveries, routes or purchases', 'Work with suppliers, drivers and customs', 'Prepare and check documents', 'Track shipments and stock', 'Control costs and compare offers', 'Report delays and solve problems'],
    must: ['Diploma or degree in logistics, procurement, business or related', 'Organisation', 'Computer skills (Excel, email)'],
    nice: ['Knowledge of customs procedures in Rwanda/EAC', 'Experience with suppliers', 'Driving licence'],
    quals: 'Diploma or Bachelor’s in logistics, procurement or business.',
    skills: ['Planning', 'Negotiation', 'Documentation', 'Excel', 'Problem solving'],
    day: ['Check orders and shipments', 'Plan and dispatch', 'Calls with suppliers and drivers', 'Paperwork', 'Report'],
    qs: [['A delivery is late and the client is waiting. What do you do?', 'Find out why, inform the client honestly, find a solution.'], ['How do you choose a supplier?', 'Price, quality, reliability, terms — compare at least three.']],
    path: ['Assistant', 'Officer', 'Manager'] });

  fam(/\b(heavy equipment operator|excavator operator|crane operator|forklift operator)\b/i, {
    ov: 'A {t} drives and controls heavy machines safely to move earth, lift loads or materials on sites and in warehouses.',
    resp: ['Operate the machine safely and precisely', 'Check the machine before and after use', 'Follow site plans and signals', 'Keep people around safe', 'Report faults and do basic maintenance', 'Keep the log of hours and work'],
    must: ['Training or licence for the machine', 'Proven operating experience', 'Strong safety habits'],
    nice: ['Experience on large sites', 'Basic mechanics'],
    quals: 'Machine-operator certificate or proven experience.',
    skills: ['Machine control', 'Safety', 'Concentration', 'Maintenance basics', 'Teamwork'],
    day: ['Machine checks', 'Safety briefing', 'Operate', 'Basic maintenance', 'Log hours'],
    qs: [['What do you check before starting the machine?', 'Fluids, tracks/tyres, brakes, hydraulics, lights, alarms.']],
    path: ['Operator', 'Senior operator', 'Plant supervisor'] });

  fam(/\b(safety officer|hse officer|fire safety officer|health inspector)\b/i, {
    ov: 'A {t} protects people, the workplace and the environment by finding risks and making sure safety rules are followed.',
    resp: ['Inspect sites and find risks', 'Train staff on safety', 'Investigate incidents and write reports', 'Make sure rules and laws are followed', 'Check fire equipment and emergency plans', 'Recommend improvements'],
    must: ['Training in health and safety', 'Report writing', 'Firm but respectful communication'],
    nice: ['Recognised safety certificates', 'Experience on sites or factories'],
    quals: 'Diploma/degree in occupational health, environment or related.',
    skills: ['Risk assessment', 'Training', 'Inspection', 'Reporting', 'Communication'],
    day: ['Site walk', 'Inspections', 'Training sessions', 'Incident follow-up', 'Reports'],
    qs: [['You see a worker without protective gear. What do you do?', 'Stop the work safely, explain, provide the gear, record it.']],
    path: ['Officer', 'Senior officer', 'HSE manager'] });

  fam(/\b(social worker|counsellor)\b/i, {
    ov: 'A {t} supports people and families through difficult times, listening, guiding and linking them to help.',
    resp: ['Meet and listen to clients', 'Assess needs and plan support', 'Refer to services', 'Follow up cases', 'Keep confidential records', 'Work with communities and partners'],
    must: ['Degree in social work, psychology or related', 'Empathy and confidentiality', 'Good communication'],
    nice: ['Experience with vulnerable groups', 'Kinyarwanda, English and French'],
    quals: 'Bachelor’s in social work, psychology or counselling.',
    skills: ['Listening', 'Case management', 'Empathy', 'Ethics', 'Reporting'],
    day: ['Client sessions', 'Home or field visits', 'Case notes', 'Partner meetings', 'Follow-up'],
    qs: [['How do you protect a client’s confidentiality?', 'Share only with consent or when safety requires, keep records secure.']],
    path: ['Officer', 'Senior', 'Programme lead'] });

  fam(/\b(pilot|cabin crew)\b/i, {
    ov: 'A {t} works in aviation, keeping passengers safe and comfortable and following strict international rules.',
    resp: ['Follow safety procedures at every step', 'Prepare for each flight with the crew', 'Serve and assist passengers (cabin crew) or operate the aircraft (pilots)', 'Handle emergencies by procedure', 'Complete reports', 'Keep licences and training current'],
    must: ['The required aviation licence or cabin-crew certificate', 'Excellent English', 'Medical fitness'],
    nice: ['Airline experience', 'Other languages'],
    quals: 'Aviation licence/certificate recognised by the authorities.',
    skills: ['Safety', 'Communication', 'Calm under pressure', 'Teamwork', 'Customer care'],
    day: ['Briefing', 'Checks', 'Flight duties', 'Passenger care', 'Debrief and reports'],
    qs: [['Why aviation?', 'Show passion and respect for safety.']],
    path: ['Trainee', 'Crew / first officer', 'Senior / captain'] });

  fam(/\b(musician|dancer|actor|artist|sculptor|model)\b/i, {
    ov: 'A {t} creates or performs art for audiences and clients, with talent, practice and professionalism.',
    resp: ['Prepare and rehearse', 'Perform or create to the brief', 'Be on time for bookings', 'Work with organisers and other artists', 'Promote your work', 'Care for your tools, body or equipment'],
    must: ['Talent and practice in the art', 'Portfolio, videos or showreel', 'Reliability'],
    nice: ['Training in the art', 'Stage or camera experience'],
    quals: 'A portfolio or showreel matters most.',
    skills: ['Creativity', 'Performance', 'Discipline', 'Teamwork', 'Self-promotion'],
    day: ['Practice', 'Rehearsal', 'Performance or creation', 'Networking', 'Rest and care'],
    qs: [['Show us your work.', 'Bring videos, photos or a live sample.']],
    path: ['Emerging', 'Professional', 'Lead artist'] });

  // ---------- fields: used when no family fits, and for working conditions ----------
  const FIELD = {
    'Hospitality & food': { cond: ['Shift work, often evenings and weekends', 'On your feet most of the time', 'Uniform or dress code is common'], wear: 'Clean, simple clothes; closed shoes; neat hair.' },
    'Cleaning & household': { cond: ['Active physical work', 'Day shifts are common; some live-in roles in homes', 'Uniform or work clothes are often given'], wear: 'Clean, simple clothes and comfortable closed shoes.' },
    'Security': { cond: ['Day or night shifts, often 12 hours', 'Uniform provided by the employer', 'Mostly standing and walking'], wear: 'Clean, smart clothes; stand straight and greet confidently.' },
    'Driving & logistics': { cond: ['Early starts and long days are common', 'Work on the road or in warehouses', 'You may be responsible for valuable goods'], wear: 'Clean, smart-casual clothes; bring your licence.' },
    'IT & technology': { cond: ['Office, hybrid or remote depending on the employer', 'Deadlines and team work', 'Constant learning'], wear: 'Smart-casual; bring a laptop or portfolio link if you can.' },
    'Finance & accounting': { cond: ['Office hours with busy month-ends', 'High trust and confidentiality', 'Deadlines for reports and taxes'], wear: 'Formal or smart clothes.' },
    'Sales & marketing': { cond: ['Targets and commission are common', 'Shop, office or field work', 'Weekend work in shops'], wear: 'Smart, clean clothes; a confident smile.' },
    'Health & care': { cond: ['Shifts including nights', 'Licence and hygiene rules', 'Emotionally demanding but rewarding'], wear: 'Smart clothes; bring certificates and licence.' },
    'Construction & trades': { cond: ['Outdoor or workshop work', 'Protective gear required', 'Paid daily, by task or monthly depending on the employer'], wear: 'Clean work clothes; bring photos of your work.' },
    'Education & childcare': { cond: ['School terms and hours', 'Lesson preparation outside class', 'Responsibility for learners’ safety'], wear: 'Smart, modest clothes.' },
    'Office & administration': { cond: ['Office hours, Monday to Friday mostly', 'Computer work', 'Confidential information'], wear: 'Smart or formal clothes.' },
    'Agriculture & environment': { cond: ['Early mornings, outdoor work', 'Seasonal peaks', 'Rural sites are common'], wear: 'Clean, practical clothes.' },
    'Manufacturing & production': { cond: ['Shifts', 'Safety gear required', 'Targets per shift'], wear: 'Clean, practical clothes and closed shoes.' },
    'Tourism, beauty & media': { cond: ['Irregular hours and weekends', 'Client-facing work', 'Portfolio and reputation matter'], wear: 'Neat and stylish — your look is part of the job.' },
    'NGO & public service': { cond: ['Office and field work', 'Reports and donor rules', 'Contracts are often project-based'], wear: 'Smart clothes.' },
    'Energy, mining & utilities': { cond: ['Site and field work', 'Strict safety rules', 'Shifts may apply'], wear: 'Practical clothes; bring certificates.' },
    'Property': { cond: ['Viewings at varied hours', 'Field work around Kigali', 'Commission is common for agents'], wear: 'Smart clothes.' },
    'Sports & fitness': { cond: ['Early mornings and evenings', 'Active work', 'Weekend events'], wear: 'Sportswear for practical tests; smart for the interview.' },
    'Other': { cond: ['Conditions depend on the employer', 'Often a first step into work'], wear: 'Clean, neat clothes.' }
  };
  const GENERIC = {
    ov: 'A {t} works in {f}. The employer will explain the exact tasks; below is what this kind of work usually involves.',
    resp: ['Carry out the main tasks of a {t} to the employer’s standard', 'Follow the workplace rules, safety and procedures', 'Work with the team and report to your supervisor', 'Keep your work area, tools and records in order', 'Serve clients or colleagues politely', 'Keep learning and improving'],
    must: ['Skills or experience related to the job', 'Reliability and punctuality', 'Good communication'],
    nice: ['Training or certificates in the field', 'References from past work', 'Basic English or French'],
    quals: 'Depends on the level: practical experience for entry roles, a diploma or degree for officer and professional roles.',
    skills: ['Job skills', 'Teamwork', 'Communication', 'Problem solving', 'Reliability'],
    day: ['Start of the day: plan and prepare', 'Main tasks', 'Work with the team', 'Check quality and records', 'Prepare for the next day'],
    qs: [['Tell us about your experience as a {t} or in similar work.', 'Give real examples: where, what you did, what you achieved.'], ['Why do you want this job?', 'Link your skills and goals to the job.'], ['How do you handle a difficult situation at work?', 'Give one honest example and what you learned.']],
    path: ['Entry level', 'Experienced', 'Supervisor / senior']
  };
  const LEAD = /\b(manager|supervisor|head|director|chief|lead|leader|foreman|in-charge|principal|coordinator|executive director|general manager)\b/i;
  const ENTRY = /\b(assistant|helper|junior|trainee|intern|apprentice|attendant|porter|turn boy|casual)\b/i;
  const low = t => t.split(' ').map(w => /^[A-Z0-9/&]{2,}$/.test(w) ? w : w.toLowerCase()).join(' ');
  const sub = (s, t, f) => String(s).replace(/^\{t\}/, t).replace(/\{t\}/g, low(t)).replace(/\{f\}/g, f.toLowerCase());
  const art = t => /^(U[A-Z]|UI|uni|use|eu|one)/.test(t) ? 'A' : /^[aeiou]/i.test(t) || /^(IT|HR|HSE|MC|SEO|ICT|AI)\b/.test(t) ? 'An' : 'A';
  const esc = x => x.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
  const fixArt = (s, t) => s.replace(new RegExp('\\b([Aa]n?) (' + esc(t) + '|' + esc(low(t)) + ')\\b'), (m, a, w) => { const r = art(t); return (a[0] === 'a' ? r.toLowerCase() : r) + ' ' + w });

  function build(title, field) {
    const t = String(title || 'this job').trim(), f = FIELD[field] ? field : 'Other';
    const fi = F.findIndex(x => x.re.test(t)), fm = fi >= 0 ? F[fi] : null, b = fm || GENERIC;
    let resp = b.resp.slice(), must = b.must.slice(), nice = b.nice.slice(), qs = b.qs.slice(), lvl = 'Experienced';
    if (LEAD.test(t)) {
      lvl = 'Leadership';
      resp = ['Lead, plan and schedule the team’s work', 'Train, coach and support staff', 'Check quality, solve problems and handle escalations'].concat(resp.slice(0, 3), ['Report results to management and manage the budget or stock where needed']);
      must = ['Experience in the field, including leading people (often 2+ years)'].concat(must);
      qs = [['Tell us about a time you led a team through a problem.', 'Explain the situation, what you decided, and the result.'], ['How do you handle a staff member who keeps coming late?', 'Talk privately, understand why, set clear expectations, follow policy.']].concat(qs.slice(0, 2));
    } else if (ENTRY.test(t)) {
      lvl = 'Entry level';
      must = must.filter(m => !/degree|diploma in|licence to practise/i.test(m)).concat(['Willingness to learn on the job']);
    }
    let ov = fixArt(sub(b.ov, t, f), t);
    if (lvl === 'Leadership' && fm && !/\b(lead|run|manag|plans and organises)/i.test(b.ov)) ov += ' As a leader, you also run the team, plan the work and answer for the results.';
    if (lvl === 'Entry level' && fm) ov += ' It is a good way in: many people start here and grow with experience.';
    return {
      title: t, field: f, family: !!fm, famId: fi, level: lvl, overview: ov,
      responsibilities: resp.map(x => sub(x, t, f)), mustHave: must.map(x => sub(x, t, f)), niceToHave: nice.map(x => sub(x, t, f)),
      qualifications: sub(b.quals, t, f), skills: b.skills, day: b.day, conditions: FIELD[f].cond, wear: FIELD[f].wear,
      interview: qs.map(([q, a]) => ({ q: sub(q, t, f), a: sub(a, t, f) })), path: b.path,
      callAsks: ['When you can start, and which days and shifts you can work', 'Where you live, and if you can reach the workplace', fixArt('Your experience as a ' + low(t) + ' or in similar work', t), 'The pay you expect'],
      bring: ['Your national ID (or passport)', 'Your CV, if you have one', 'Certificates or training papers, if you have them', 'A reference from a past employer, if you have one'],
      tips: ['Arrive 10–15 minutes early', 'Turn your phone off during the interview', 'Answer with real examples from your past work', 'Ask one good question at the end, for example about the shifts or training']
    };
  }
  const api = { build, fields: Object.keys(FIELD) };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.EJGUIDE = api;
})(typeof window !== 'undefined' ? window : this);
