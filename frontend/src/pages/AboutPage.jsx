import { ShieldCheck, Scale, Bot, FileText, UserRound, MessageCircle, AlertTriangle, Ban, LockKeyhole, CreditCard, Languages, MapPin, CheckCircle2, Info } from 'lucide-react'

const prohibited = [
  'Requests intended to facilitate violence, physical harm, threats, or abuse.',
  'Requests for instructions to commit, conceal, or evade detection of crimes or other unlawful acts.',
  'Requests involving fraud, scams, identity theft, financial deception, or deliberate misuse of legal processes.',
  'Requests to invade someone’s privacy, obtain sensitive personal information, stalk, harass, or intimidate another person.',
  'Requests to create harmful, deceptive, or abusive documents for the purpose of causing wrongdoing.',
  'Attempts to misuse LawLens to bypass safeguards, manipulate the service, or interfere with its operation.',
]

const principles = [
  ['Good-faith use', 'Use LawLens to understand the law, prepare responsibly, organize information, and make informed next-step decisions.'],
  ['Safety first', 'LawLens may refuse or limit assistance when a request appears intended to enable harm, abuse, fraud, or other wrongdoing.'],
  ['Legal information, not a lawyer', 'AI responses are general legal information and should not be treated as a substitute for advice from a qualified legal professional.'],
  ['Verify important matters', 'For urgent, high-stakes, or case-specific issues, verify the information with official legal sources or a qualified lawyer.'],
  ['Respect others', 'Do not use the platform to target, threaten, expose, or manipulate another person.'],
]

function Section({ icon: Icon, title, children }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft">
          <Icon className="h-5 w-5 text-accent" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl font-semibold">{title}</h2>
          <div className="mt-3 text-sm leading-7 text-muted">{children}</div>
        </div>
      </div>
    </section>
  )
}

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 lg:px-6 lg:py-8">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Platform information</p>
        <h1 className="section-title mt-1">About, Terms & Safety</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
          Learn what LawLens provides, how the platform is intended to be used, and the safety rules that apply to AI assistance, documents, lawyer services, and other platform features.
        </p>
      </div>

      <div className="grid gap-5">
        <Section icon={Scale} title="What is LawLens AI?">
          <p>
            LawLens AI is an AI-powered legal assistance platform designed to help users understand Indian legal information in a simpler and more accessible way. The platform combines an AI legal assistant with document and legal-information tools and an optional lawyer consultation service.
          </p>
          <p className="mt-3">
            The main workspace is focused on AI legal assistance. Users can ask legal questions, review legal information, analyze documents, generate legal documents, compare contracts, view conversation history, and find relevant services such as police stations or lawyers.
          </p>
        </Section>

        <Section icon={Bot} title="What you can use LawLens for">
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              'Ask questions about Indian legal concepts and procedures.',
              'Understand legal terms, sections, notices, and documents.',
              'Analyze uploaded legal or contract documents.',
              'Compare contract documents and identify differences or potential concerns.',
              'Generate editable legal document drafts for responsible review.',
              'Keep and revisit your AI legal conversation history.',
              'Find lawyers and request consultations when professional assistance is needed.',
              'Find nearby legal-service locations such as police stations and courts where supported.',
              'Use supported language and voice features for easier interaction with the assistant.',
            ].map(item => (
              <div key={item} className="flex gap-2 rounded-xl bg-surface-2 p-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section icon={Info} title="Important limitations">
          <ul className="list-disc space-y-2 pl-5">
            <li>AI-generated information can contain mistakes, omissions, outdated information, or incorrect interpretation.</li>
            <li>LawLens is not a court, government authority, law firm, or substitute for a qualified advocate.</li>
            <li>For deadlines, filing requirements, ongoing cases, criminal matters, financial consequences, or other high-stakes situations, confirm the position with an appropriate professional or authoritative source.</li>
            <li>Document drafts generated by AI should be reviewed carefully before signing, submitting, or sending them to another person or authority.</li>
            <li>Location and lawyer-directory information can change. Confirm important contact, availability, fee, and appointment details before relying on them.</li>
          </ul>
        </Section>

        <Section icon={ShieldCheck} title="Our safety rules">
          <p>
            LawLens is intended for responsible, good-faith use. The assistant should help users understand and navigate legal issues—not help them cause harm or carry out wrongdoing.
          </p>
          <div className="mt-4 grid gap-3">
            {principles.map(([title, text]) => (
              <div key={title} className="rounded-xl border border-border bg-surface-2 p-4">
                <p className="font-semibold text-text">{title}</p>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section icon={Ban} title="Restricted or harmful use">
          <p>
            Do not ask LawLens for instructions, plans, documents, or other assistance where the purpose is to facilitate harmful or unlawful conduct. Examples include:
          </p>
          <div className="mt-4 grid gap-2">
            {prohibited.map(item => (
              <div key={item} className="flex gap-2 rounded-xl border border-danger/20 bg-danger-soft p-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                <span>{item}</span>
              </div>
            ))}
          </div>
          <p className="mt-4">
            A legitimate question about the law itself is different from a request for operational help to carry out wrongdoing. LawLens may provide general legal information about prohibited conduct, consequences, reporting options, rights, safety, and lawful alternatives.
          </p>
        </Section>

        <Section icon={FileText} title="Terms of responsible use">
          <div className="space-y-3">
            <p><strong className="text-text">1. Responsible use.</strong> You agree to use the platform for lawful and responsible purposes and not to misuse AI assistance.</p>
            <p><strong className="text-text">2. Accuracy.</strong> You are responsible for reviewing AI-generated content before relying on it, submitting it, signing it, or sharing it.</p>
            <p><strong className="text-text">3. User-provided information.</strong> Provide information that is accurate enough for the task. Do not upload or share another person’s private information unless you have a lawful reason and appropriate permission.</p>
            <p><strong className="text-text">4. Professional services.</strong> Lawyer consultations are a separate service. Lawyer profiles, fees, availability, bookings, payments, and professional advice should be verified by the user.</p>
            <p><strong className="text-text">5. Platform protection.</strong> Do not attempt to disrupt the service, bypass authentication, abuse APIs, or interfere with other users’ accounts or data.</p>
            <p><strong className="text-text">6. Enforcement.</strong> Requests or activity that violate safety requirements may be refused, restricted, or reported through the platform’s support and moderation processes where appropriate.</p>
          </div>
        </Section>

        <div className="grid gap-5 md:grid-cols-2">
          <Section icon={UserRound} title="Lawyer consultations">
            <p>Lawyer services are optional and separate from the core AI assistant. Users can review lawyer information, consultation fees, availability, bookings, payment status, messages, and reviews through the consultation features.</p>
          </Section>
          <Section icon={CreditCard} title="Payments">
            <p>Where the platform displays a consultation payment flow, check the payment status and amount carefully before proceeding. Demonstration payment flows, when explicitly labelled as demo, do not represent a real transfer of money.</p>
          </Section>
          <Section icon={MessageCircle} title="Feedback & complaints">
            <p>Use Feedback & Complaints to report technical problems, booking issues, lawyer-service concerns, payment issues, or other platform problems. Provide clear and truthful information so the issue can be reviewed.</p>
          </Section>
          <Section icon={Languages} title="Language & accessibility">
            <p>Supported language and voice features are provided to make legal information easier to access. Translation or speech recognition can introduce errors, so verify important legal wording when accuracy matters.</p>
          </Section>
          <Section icon={MapPin} title="Location information">
            <p>Finder results are intended to help users locate relevant services. Availability, addresses, contact details, and operating information may change and should be confirmed before visiting or relying on a result.</p>
          </Section>
          <Section icon={LockKeyhole} title="Account safety">
            <p>Keep your login credentials private, use your own account, and report suspicious activity or unauthorized access through the support channel. Do not attempt to access another user’s account.</p>
          </Section>
        </div>

        <section className="rounded-2xl border border-accent/30 bg-accent-soft p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <h2 className="font-serif text-lg font-semibold text-text">Use LawLens to understand, not to harm.</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                If your intention is to understand your rights, responsibilities, legal options, or lawful next steps, LawLens is designed to help. If a request is intended to enable harm, abuse, fraud, evasion, or another wrongdoing, the assistant may refuse or redirect the request toward safe and lawful information.
              </p>
            </div>
          </div>
        </section>

        <p className="pb-4 text-center text-xs text-muted">
          LawLens AI provides technology-assisted legal information. It does not establish an advocate-client relationship and does not guarantee a particular legal outcome.
        </p>
      </div>
    </div>
  )
}
