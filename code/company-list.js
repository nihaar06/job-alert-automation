// Career sites checked on 26 Dec 2026. Format: Name ~ Type ~ career system ~ address ~ other names
// The Google Drive sheet still works for ADDING companies, or for switching one off (Enabled = No).
const list = [
'Amazon~Product~amazon~Hyderabad~ADCI;Amazon Development Centre;A2Z',
'Microsoft~Product~eightfold~https://apply.careers.microsoft.com|microsoft.com~Microsoft India;IDC',
'Qualcomm~Product~eightfold~https://careers.qualcomm.com|qualcomm.com~',
'NVIDIA~Product~eightfold~https://nvidia.eightfold.ai|nvidia.com~',
'Micron~Product~eightfold~https://careers.micron.com|micron.com~Micron Technology',
'Bristol Myers Squibb~GCC~eightfold~https://bms.eightfold.ai|bms.com~BMS',
'Citi~Finance (GCC)~eightfold~https://citi.eightfold.ai|citi.com~Citigroup;Citibank',
'HSBC~Finance (GCC)~eightfold~https://portal.careers.hsbc.com|hsbc.com~',
'Goldman Sachs~Finance (GCC)~oracle~https://hdpc.fa.us2.oraclecloud.com|LateralHiring~Goldman',
'JPMorgan~Finance (GCC)~oracle~https://jpmc.fa.oraclecloud.com|CX_1001~J.P. Morgan;JPMorgan Chase;JP Morgan',
'Oracle~Product~oracle~https://eeho.fa.us2.oraclecloud.com|CX_45001~',
'KPMG~Consulting~oracle~https://ejgk.fa.em2.oraclecloud.com|CX_1~KPMG Global Services;KGS',
'Chubb~Finance (GCC)~oracle~https://fa-ewgu-saasfaprod1.fa.ocs.oraclecloud.com|CX_1~',
'Honeywell~Product~oracle~https://ibqbjb.fa.ocs.oraclecloud.com|Honeywell~',
'Deloitte~Consulting~successfactors~https://southasiacareers.deloitte.com~',
'EY~Consulting~successfactors~https://careers.ey.com~Ernst and Young',
'Arcesium~Product~greenhouse~arcesiumllc~',
'HighRadius~Product~greenhouse~highradius~',
'Zscaler~Product~greenhouse~zscaler~',
'MongoDB~Product~greenhouse~mongodb~',
'New Relic~Product~greenhouse~newrelic~',
'Tide~Startup~greenhouse~tide~',
'Celigo~Product~greenhouse~celigo~',
'Gainsight~Product~ashby~gainsight~',
'UiPath~Product~ashby~uipath~',
'Notion~Product~ashby~notion~',
'Sonatype~Product~lever~sonatype~',
'Zeta~Product~lever~zeta~',
'Veeva Systems~Product~lever~veeva~Veeva',
'Egen~Service~lever~egen~',
'AHEAD~Service~lever~thinkahead~',
'Experian~GCC~smartrecruiters~Experian~',
'Freshworks~Product~smartrecruiters~Freshworks~',
'Nagarro~Service~smartrecruiters~Nagarro1~',
'Sutherland~Service~smartrecruiters~Sutherland~',
'Wise~Product~smartrecruiters~Wise~',
'Bosch~Product~smartrecruiters~BoschGroup~Bosch Global Software',
'ValueLabs~Service~smartrecruiters~ValueLabs~',
'Swiggy~Startup~smartrecruiters~Swiggy~Bundl Technologies',
'Salesforce~Product~workday~salesforce.wd12/External_Career_Site~',
'Vanguard~Finance (GCC)~workday~vanguard.wd5/vanguard_external~',
'F5~Product~workday~ffive.wd5/f5jobs~F5 Networks',
'LSEG~Finance (GCC)~workday~lseg.wd3/Careers~London Stock Exchange',
'FactSet~Finance (GCC)~workday~factset.wd108/FactSetCareers~',
'Invesco~Finance (GCC)~workday~invesco.wd1/IVZ~',
'Mastercard~Finance (GCC)~workday~mastercard.wd1/CorporateCareers~',
'Mastercard Campus~Finance (GCC)~workday~mastercard.wd1/Campus~',
'Marvell~Product~workday~marvell.wd1/MarvellCareers~',
'Medtronic~GCC~workday~medtronic.wd1/MedtronicCareers~',
'Novartis~GCC~workday~novartis.wd3/Novartis_Careers~',
'Sanofi~GCC~workday~sanofi.wd3/SanofiCareers~',
'Blackbaud~Product~workday~blackbaud.wd1/ExternalCareers~',
'GE Vernova~Product~workday~gevernova.wd5/Vernova_ExternalSite~',
'Cigna Evernorth~GCC~workday~cigna.wd5/cignacareers~Evernorth;Cigna',
'Accenture~Service~workday~accenture.wd103/AccentureCareers~',
'Broadcom~Product~workday~broadcom.wd1/External_Career~VMware',
'CDK Global~Product~workday~cdk.wd1/CDK~CDK',
'Carrier~Product~workday~carrier.wd5/jobs~',
// below: these kept answering too many requests during checking, so they get one polite try per run and also come through job boards
'Wells Fargo~Finance (GCC)~workday-try~wf.wd1/WellsFargoJobs~',
'Thomson Reuters~Product~workday-try~thomsonreuters.wd5/External_Career_Site~',
'S&P Global~Finance (GCC)~workday-try~spgi.wd5/SPGI_Careers~',
'PayPal~Product~workday-try~paypal.wd1/jobs~',
'Amgen~GCC~workday-try~amgen.wd1/Careers~',
'State Street~Finance (GCC)~workday-try~statestreet.wd1/Global~',
'Eli Lilly~GCC~workday-try~lilly.wd5/LLY~Lilly',
'Walmart~Product~workday-try~walmart.wd5/WalmartExternal~Walmart Global Tech',
];
// no readable jobs site: found through Adzuna / Google Jobs
const boards = 'Google:Product,Apple:Product,Meta:Product,Adobe:Product,Intel:Product,ServiceNow:Product,Uber:Product,Atlassian:Product,Intuit:Product,Postman:Product,OpenText:Product,Cisco:Product,SAP:Product,IBM:Product,AMD:Product,Synopsys:Product,Cadence:Product,Autodesk:Product,Flipkart:Product,PhonePe:Startup,Razorpay:Startup,Groww:Startup,Zepto:Startup,Juspay:Startup,Darwinbox:Startup,Keka:Startup,Zenoti:Startup,Seismic:Product,Model N:Product,DeltaX:Product,Pega:Product,Progress:Product,Phenom:Product,Tekion:Product,Warner Bros:Product,Electronic Arts:Product,Providence:GCC,Optum:GCC,UnitedHealth:GCC,McDonald s:GCC,Charles Schwab:Finance (GCC),Synchrony:Finance (GCC),DBS:Finance (GCC),Morgan Stanley:Finance (GCC),Barclays:Finance (GCC),American Express:Finance (GCC),D E Shaw:Finance (GCC),SEI:Finance (GCC),MassMutual:Finance (GCC),PwC:Consulting,Siemens:Product,TCS:Service,Infosys:Service,Wipro:Service,Cognizant:Service,HCLTech:Service,Capgemini:Service,Tech Mahindra:Service,LTIMindtree:Service,Virtusa:Service,ValueMomentum:Service,Cyient:Service';
const alias = { TCS: 'Tata Consultancy', HCLTech: 'HCL Technologies;HCL', Cognizant: 'CTS', DBS: 'DBS Tech India', 'D E Shaw': 'DE Shaw', 'Model N': 'ModelN' };
const n = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const out = [], have = new Map();
const add = (c) => { if (have.has(n(c.company))) return; have.set(n(c.company), c); out.push(c); };
for (const l of list) { const [company, tier, ats, endpoint, aliases] = l.split('~'); add({ company, tier, ats, endpoint, aliases: aliases || '', search: 'Hyderabad', enabled: true }); }
for (const b of boards.split(',')) { const [company, tier] = b.split(':'); add({ company, tier, ats: 'brand', endpoint: '', aliases: alias[company] || '', search: '', enabled: true }); }
let sheetRows = 0;
for (const it of $input.all()) { const r = it.json || {}; const g = (k) => String(r[k] == null ? '' : r[k]).trim();
  if (!g('Company')) continue; sheetRows++;
  const off = /^(no|n|false|0)$/i.test(g('Enabled')); const k = n(g('Company'));
  if (have.has(k)) { if (off) have.get(k).enabled = false; continue; }
  let ats = g('ATS').toLowerCase().replace(/[^a-z-]/g, '') || 'brand', ep = g('Endpoint');
  if (ats === 'workday') { const m = ep.match(/https?:..([a-z0-9-]+)[.](wd[0-9]+)[.]myworkdayjobs[.]com.(?:[a-z]{2}-[A-Z]{2}.)?([^?#]+)/); if (m) ep = m[1] + '.' + m[2] + '/' + m[3].split('/')[0]; else ats = 'brand'; }
  add({ company: g('Company'), tier: g('Tier') || 'Other', ats, endpoint: ep, aliases: g('Aliases'), search: g('Search') || 'Hyderabad', enabled: !off });
}
return [{ json: { companies: out, sheetRows } }];
