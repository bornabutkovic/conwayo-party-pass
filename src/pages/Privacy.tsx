import { useLanguage } from "@/hooks/useLanguage";
import { ConvwayoHeader } from "@/components/ConvwayoHeader";

const LAST_UPDATED = { hr: "Zadnja izmjena: 30.12.2026.", en: "Last updated: 30.12.2026." };

const content = {
  hr: {
    title: "Pravila privatnosti",
    intro: "Penta turistička agencija d.o.o. (u nastavku „mi\", „nama\", „naš\") je vlasnik web stranice www.conwayo.io. Stvorili smo ovu izjavu o privatnosti kako bismo pokazali da brinemo o privatnosti naših korisnika te ih informirali o načinima prikupljanja i obrade osobnih podataka. Molimo vas da ovu Izjavu pročitate pažljivo.",
    sections: [
      { h: "Voditelj obrade", p: "Penta turistička agencija d.o.o., Izidora Kršnjavoga 25, 10000 Zagreb, OIB: 31375495391. Za pitanja o zaštiti podataka kontaktirajte registration@conwayo.ai." },
      { h: "Prikupljanje podataka", p: "Osobni podatak jest svaki podatak koji se odnosi na pojedinca čiji je identitet poznat ili se može utvrditi. Vaše osobne podatke prikupljamo samo kada nam svojom voljom date takve informacije — kada ispunite obrazac na web stranici, prijavite se putem WhatsAppa ili glasovnog agenta. Automatski prikupljamo i tehničke podatke putem naših servera: IP adresu, podatke o uređaju i pregledniku." },
      {
        h: "Koje podatke prikupljamo",
        items: [
          "Podaci koje nam izravno dajete: ime i prezime / naziv tvrtke, OIB (za poslovne korisnike), e-mail adresa, broj telefona, adresa (za izdavanje računa), specijalizacija i ustanova (ako ih organizator traži), podaci o računu (login, hashirana lozinka)",
          "Podaci vezani uz plaćanje: podatke o karticama ne pohranjujemo — obrada ide preko pružatelja platnih usluga (npr. Stripe)",
          "Podaci koje prikupljamo automatski: IP adresa, podaci o uređaju i pregledniku",
          "Podaci dobiveni od Organizatora: podaci o prijavi na događaj, status sudjelovanja, posebni podaci vezani uz event (ako ih Organizator traži)",
          "Predaja sažetaka i prezentacija: naslov, autori i ustanove, tekst sažetka, ime i email izlagača ili predavača te datoteka prezentacije",
          "Podaci koje prikupljamo ovise o događaju: organizator događaja određuje koja se polja traže pri prijavi (npr. OIB, specijalizacija, ustanova ili dodatna polja specifična za događaj)",
          "Prikupljamo samo podatke potrebne za tu svrhu (smanjenje količine podataka)",
          "Putem AI kanala (WhatsApp, glasovni agent) ne prikupljamo podatke o zdravlju",
        ],
      },
      {
        h: "Obrada podataka — svrha i pravna osnova",
        p: "Ova Politika privatnosti odnosi se na obradu osobnih podataka putem: web stranice Conwayo.io, administratorskog portala conwayo.app, WhatsApp komunikacije, glasovnog AI agenta (Voice Agent) i svih povezanih digitalnih kanala.",
        items: [
          "Izvršenje ugovora (čl. 6(1)(b)): registracija i korisnički račun, kupnja kotizacija, korisnička podrška",
          "Zakonska obveza (čl. 6(1)(c)): računovodstvo, porezi",
          "Legitimni interes (čl. 6(1)(f)): sigurnost sustava, prevencija prijevara",
          "Privola (čl. 6(1)(a)): WhatsApp komunikacija, glasovni kanal (Voice Agent)",
        ],
      },
      {
        h: "Uloge u obradi podataka",
        items: [
          "Platforma (Conwayo) — voditelj obrade za: korisničke račune, tehničke podatke, obradu plaćanja, komunikaciju",
          "Organizator Događaja — zaseban voditelj obrade za: podatke Sudionika vezane uz Događaj, izdavanje računa, marketing vlastitih događaja",
          "Platforma može djelovati kao izvršitelj obrade u ime Organizatora ili zaseban voditelj obrade, ovisno o konkretnoj obradi",
        ],
      },
      { h: "Automatizirana obrada i AI (WhatsApp)", p: "Komunikacija putem WhatsApp kanala može biti automatizirana korištenjem AI sustava. To uključuje: odgovaranje na upite, vođenje kroz registraciju, generiranje uputa za plaćanje. Takva obrada ne proizvodi pravne učinke niti donosi automatizirane odluke koje značajno utječu na korisnika. Za pitanja koja AI ne može riješiti korisnik se može obratiti organizatoru događaja na kontakt naveden uz događaj ili na registration@conwayo.ai." },
      {
        h: "Glasovni kanal (Voice Agent)",
        p: "Conwayo nudi opcionalnu registraciju putem glasovnog AI agenta (Voice Agent). Korištenjem ovog kanala:",
        items: [
          "Razgovor obrađuje AI sustav tvrtke Retell AI Inc. (SAD) koji djeluje kao izvršitelj obrade",
          "Prikupljaju se: metadata poziva, ime i prezime, e-mail adresa, broj telefona, odabir kotizacije i usluga, te ovisno o događaju OIB, specijalizacija i ustanova; za plaćanje na tvrtku i naziv, OIB i adresa tvrtke — audio snimke i transkripti se NE pohranjuju (postavka: Basic Attributes Only)",
          "Obrada se temelji na vašoj eksplicitnoj privoli danoj usmeno na početku poziva (čl. 6(1)(a) GDPR)",
          "Metadata poziva čuvaju se kod Retell AI 30 dana, nakon čega se automatski brišu",
          "Evidencija privole (datum, ID poziva, verzija teksta obavijesti) pohranjuje se trajno radi dokazivanja sukladno čl. 7(1) GDPR",
          "Ako odbijete privolu na početku poziva, svi prikupljeni podaci odmah se brišu iz sustava",
          "Prijenos podataka u SAD reguliran je Standardnim ugovornim klauzulama (SCC) i potpisanim DPA-om s Retell AI",
        ],
      },
      {
        h: "Primatelji podataka",
        p: "Podatke dijelimo samo kada je potrebno:",
        items: [
          "Organizator i suorganizatori događaja – organizator događaja na koji se prijavljujete te tvrtke koje su navedene kao suorganizatori tog događaja imaju uvid u podatke o prijavi (ime i prezime, kontakt podaci, odabrana kotizacija i usluge, status plaćanja i podaci za račun) u svrhu organizacije i provedbe događaja. Suorganizatori imaju pristup isključivo podacima o događaju koji suorganiziraju, na temelju ugovora s Pentom kojim je uređena obrada osobnih podataka.",
          "Sažetke i prezentacije vide organizator i suorganizatori događaja radi pripreme programa",
          "Ako događaj ima recenziju, dodijeljeni recenzenti vide naslov i tekst sažetka bez imena autora. Organizator za recenzente unosi ime i email, a sustav čuva njihove ocjene i komentare",
          "Pružatelji IT infrastrukture — Supabase (baza podataka, EU – Frankfurt), Lovable (hosting web aplikacije)",
          "Automatizacija procesa — n8n (EU – Frankfurt)",
          "Platni procesori — Stripe (SAD, SCC)",
          "Komunikacijski alati — Meta/WhatsApp (SCC)",
          "Slanje e-pošte — Resend (SAD, SCC), Google Workspace (SCC)",
          "AI alati — OpenAI (SAD, SCC)",
          "Glasovni AI agent — Retell AI Inc. (SAD, SCC + DPA)",
          "Izdavanje ponuda i računa — Microsoft Business Central (sustav voditelja obrade)",
          "Organizatori događaja — u mjeri potrebnoj za provedbu događaja",
        ],
        footer: "Svi izvršitelji obrade ugovorno su obvezani na zaštitu podataka.",
      },
      { h: "Prijenos podataka izvan EU/EGP", p: "Neki partneri (npr. Retell AI, Meta, Google, Stripe, OpenAI, Resend) mogu obrađivati podatke izvan EU. U tim slučajevima koristimo standardne ugovorne klauzule (SCC) i druge GDPR zaštitne mehanizme." },
      {
        h: "Rokovi čuvanja",
        items: [
          "Podaci za izdavanje računa i transakcijski podaci: 11 godina (Zakon o računovodstvu)",
          "Podaci sudionika i povijest WhatsApp razgovora: 2 godine nakon završetka događaja, nakon čega se anonimiziraju ili brišu",
          "Sažeci i prezentacije: 2 godine nakon završetka događaja, zatim se brišu ili anonimiziraju",
          "Korisnički računi: dok je račun aktivan + max. 2 godine neaktivnosti",
          "Metadata glasovnih poziva (Retell AI): 30 dana",
          "Audio snimke i transkripti: ne pohranjuju se (Basic Attributes Only)",
          "Evidencija privole: trajno (čl. 7(1) GDPR)",
        ],
      },
      { h: "Zaštita podataka", p: "Primjenjujemo SSL/TLS enkripciju, kontrolu pristupa na razini baze podataka, autentifikaciju te redovite sigurnosne provjere. U slučaju povrede osobnih podataka postupamo sukladno čl. 33. i 34. GDPR-a: povredu bez odgode procjenjujemo i dokumentiramo, nadležno tijelo obavještavamo u roku od 72 sata ako je vjerojatno da povreda predstavlja rizik za prava i slobode pojedinaca, a pojedince izravno ako je taj rizik visok." },
      { h: "Uporaba kolačića", p: "Koristimo isključivo nužne kolačiće i lokalnu pohranu preglednika potrebne za prijavu i rad aplikacije. Ne koristimo analitičke ni marketinške kolačiće." },
      { h: "Prava pojedinaca", p: "Imate pravo na: pristup osobnim podacima, ispravak netočnih podataka, brisanje podataka, ograničenje obrade, prenosivost podataka, prigovor na obradu, povlačenje privole u bilo kojem trenutku. Zahtjeve pošaljite na registration@conwayo.ai — odgovaramo unutar 30 dana. Pritužbu možete podnijeti Agenciji za zaštitu osobnih podataka (AZOP), Selska cesta 136, 10000 Zagreb, www.azop.hr." },
      { h: "Kontakt", p: "Za sva pitanja vezana uz privatnost kontaktirajte nas na registration@conwayo.ai. Penta turistička agencija d.o.o., Izidora Kršnjavoga 25, 10000 Zagreb, OIB: 31375495391." },
    ],
  },
  en: {
    title: "Privacy Policy",
    intro: "Penta Tourist Agency LLC (hereinafter 'we', 'us', 'our') owns the website www.conwayo.io. We created this Privacy Policy to demonstrate our commitment to user privacy and to inform users about how we collect and process personal data. Please read this Policy carefully.",
    sections: [
      { h: "Data Controller", p: "Penta Tourist Agency LLC, Izidora Kršnjavoga 25, 10000 Zagreb, Croatia, VAT ID: 31375495391. For data protection questions contact registration@conwayo.ai." },
      { h: "Data Collection", p: "Personal data means any information relating to an identified or identifiable individual. We only collect personal data when you voluntarily provide it — when you fill in a form on the website, register via WhatsApp or voice agent. We also automatically collect technical data via our servers: IP address, device and browser data." },
      {
        h: "What data we collect",
        items: [
          "Data you provide directly: first and last name / company name, VAT/OIB number (business users), email address, phone number, address (for invoicing), specialty and institution (if requested by the organiser), account data (login, hashed password)",
          "Payment data: we do not store card details — processing is handled by payment service providers (e.g. Stripe)",
          "Data collected automatically: IP address, device and browser data",
          "Data received from Organisers: event registration data, participation status, event-specific data (if requested by the Organiser)",
          "Abstract and presentation submission: title, authors and affiliations, abstract text, name and email of the presenter or speaker, and the presentation file",
          "The data we collect depends on the event: the event organiser decides which fields are requested at registration (e.g. OIB/personal ID number, specialty, institution, or additional event-specific fields)",
          "We collect only the data necessary for that purpose (data minimisation)",
          "Through AI channels (WhatsApp, voice agent) we do not collect health data",
        ],
      },
      {
        h: "Data Processing — Purpose and Legal Basis",
        p: "This Privacy Policy covers the processing of personal data via: Conwayo.io website, conwayo.app administration portal, WhatsApp communications, voice AI agent (Voice Agent) and all related digital channels.",
        items: [
          "Performance of a contract (Art. 6(1)(b)): registration and user account, ticket purchase, customer support",
          "Legal obligation (Art. 6(1)(c)): accounting, taxes",
          "Legitimate interests (Art. 6(1)(f)): system security, fraud prevention",
          "Consent (Art. 6(1)(a)): WhatsApp communications, voice channel (Voice Agent)",
        ],
      },
      {
        h: "Roles in Data Processing",
        items: [
          "Platform (Conwayo) — data controller for: user accounts, technical data, payment processing, communications",
          "Event Organiser — separate data controller for: Participant data related to the Event, invoicing, marketing of own events",
          "The Platform may act as data processor on behalf of the Organiser or as a separate data controller, depending on the specific processing activity",
        ],
      },
      { h: "Automated Processing and AI (WhatsApp)", p: "Communications via the WhatsApp channel may be automated using AI systems. This includes: responding to queries, guiding through registration, generating payment instructions. Such processing does not produce legal effects or significantly affect users through automated decisions. For questions the AI cannot resolve, users can contact the event organiser at the contact listed for the event or at registration@conwayo.ai." },
      {
        h: "Voice Channel (Voice Agent)",
        p: "Conwayo offers optional registration via a voice AI agent (Voice Agent). By using this channel:",
        items: [
          "The conversation is processed by an AI system provided by Retell AI Inc. (USA), acting as data processor",
          "The following data is collected: call metadata, first and last name, email address, phone number, ticket and service selection, and depending on the event OIB/personal ID number, specialty and institution; for company invoicing also company name, VAT/OIB and address — audio recordings and transcripts are NOT stored (Basic Attributes Only setting)",
          "Processing is based on your explicit consent given verbally at the start of the call (Art. 6(1)(a) GDPR)",
          "Call metadata is stored at Retell AI for 30 days, after which it is automatically deleted",
          "Consent records (timestamp, call ID, disclosure version) are retained permanently as proof of consent under Art. 7(1) GDPR",
          "If you decline consent at the start of the call, all collected data is immediately deleted from the system",
          "Data transfers to the USA are governed by Standard Contractual Clauses (SCC) and a signed DPA with Retell AI",
        ],
      },
      {
        h: "Data Recipients",
        p: "We share data only when necessary:",
        items: [
          "Event organizer and co-organizers – the organizer of the event you register for and the companies listed as co-organizers of that event can view registration data (name, contact details, selected fee and services, payment status and invoicing details) for the purpose of organizing and running the event. Co-organizers can access only the data of the event they co-organize, under an agreement with Penta that governs the processing of personal data.",
          "Abstracts and presentations are visible to the event organiser and co-organisers for preparing the programme",
          "If the event uses peer review, the assigned reviewers see the title and text of the abstract without author names. The organiser enters the reviewer's name and email, and the system stores their scores and comments",
          "IT infrastructure providers — Supabase (database, EU – Frankfurt), Lovable (web application hosting)",
          "Process automation — n8n (EU – Frankfurt)",
          "Payment processors — Stripe (USA, SCC)",
          "Communication tools — Meta/WhatsApp (SCC)",
          "Email delivery — Resend (USA, SCC), Google Workspace (SCC)",
          "AI tools — OpenAI (USA, SCC)",
          "Voice AI agent — Retell AI Inc. (USA, SCC + DPA)",
          "Quote and invoice issuing — Microsoft Business Central (controller's system)",
          "Event Organisers — to the extent necessary for event execution",
        ],
        footer: "All processors are contractually bound to protect your data.",
      },
      { h: "International Data Transfers", p: "Some partners (e.g. Retell AI, Meta, Google, Stripe, OpenAI, Resend) may process data outside the EU/EEA. In all such cases we use Standard Contractual Clauses (SCC) or other GDPR-approved transfer mechanisms." },
      {
        h: "Retention Periods",
        items: [
          "Invoicing and transaction data: 11 years (Croatian Accounting Act)",
          "Participant data and WhatsApp conversation history: 2 years after the event ends, then anonymised or deleted",
          "Abstracts and presentations: 2 years after the event ends, then deleted or anonymised",
          "User accounts: while active + max. 2 years of inactivity",
          "Voice call metadata (Retell AI): 30 days",
          "Audio recordings and transcripts: not stored (Basic Attributes Only)",
          "Consent records: permanently (Art. 7(1) GDPR)",
        ],
      },
      { h: "Data Security", p: "We apply SSL/TLS encryption, database-level access control, authentication and regular security reviews. In the event of a personal data breach we act in accordance with Articles 33 and 34 GDPR: we assess and document the breach without undue delay, notify the supervisory authority within 72 hours where the breach is likely to result in a risk to the rights and freedoms of individuals, and notify affected individuals directly where that risk is high." },
      { h: "Cookies", p: "We use only strictly necessary cookies and browser local storage required for login and for the application to function. We do not use analytics or marketing cookies." },
      { h: "Individual Rights", p: "You have the right to: access your personal data, rectification of inaccurate data, erasure ('right to be forgotten'), restriction of processing, data portability, objection to processing, withdrawal of consent at any time. Send requests to registration@conwayo.ai — we respond within 30 days. You may lodge a complaint with the Croatian Personal Data Protection Agency (AZOP), Selska cesta 136, 10000 Zagreb, www.azop.hr, or your local supervisory authority." },
      { h: "Contact", p: "For all privacy-related questions contact us at registration@conwayo.ai. Penta Tourist Agency LLC, Izidora Kršnjavoga 25, 10000 Zagreb, Croatia, VAT ID: 31375495391." },
    ],
  },
} as const;

type Section = {
  h: string;
  p?: string;
  items?: readonly string[];
  footer?: string;
};

export default function Privacy() {
  const { lang } = useLanguage();
  const c = content[lang];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <ConvwayoHeader showBackToEvents />
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: "Poppins, sans-serif" }}>
            {c.title}
          </h1>
          <p className="text-sm text-muted-foreground">{LAST_UPDATED[lang]}</p>
        </div>

        <p className="text-base mb-10 leading-relaxed">{c.intro}</p>

        <div className="space-y-10">
          {(c.sections as readonly Section[]).map((s) => (
            <section key={s.h}>
              <h2 className="text-xl font-semibold mb-3" style={{ fontFamily: "Poppins, sans-serif" }}>
                {s.h}
              </h2>
              {s.p && <p className="text-base leading-relaxed mb-3">{s.p}</p>}
              {s.items && (
                <ul className="list-disc list-inside space-y-1 text-base leading-relaxed">
                  {s.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {s.footer && <p className="text-sm text-muted-foreground mt-3">{s.footer}</p>}
            </section>
          ))}
        </div>

        <div className="mt-16 pt-8 border-t text-center text-sm text-muted-foreground">
          <p>© Conwayo {new Date().getFullYear()}</p>
        </div>
      </main>
    </div>
  );
}
