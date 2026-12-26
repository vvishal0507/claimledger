import { BookOpen, Scale, ShieldCheck } from 'lucide-react';
import { SectionHeader } from './ui/Primitives';

const IRDAI_QUICK_RULES = [
  {
    id: 'IRDAI-2024-3.2',
    title: 'Proportionate Deduction Exemptions',
    summary:
      'Insurers cannot apply room-rent proportionate deductions to MRP-fixed medicines, pharmacy items, implants/stents, or fixed-rate diagnostics.',
  },
  {
    id: 'IRDAI-2024-4.1',
    title: '60-Month Moratorium Rule',
    summary:
      'After 60 continuous months of health coverage, claims cannot be contested for non-disclosure or pre-existing disease unless proven fraud is established.',
  },
  {
    id: 'IRDAI-2024-2.1',
    title: '3-Hour Cashless Discharge SLA',
    summary:
      'Insurers must decide final cashless discharge authorization within 3 hours of receiving hospital documents; extra hospital stay costs due to delay are borne by the insurer.',
  },
  {
    id: 'IRDAI-2024-5.4',
    title: 'Clinical Consumables Classification',
    summary:
      'Only standard non-medical toiletries/administrative items may be excluded; essential clinical supplies used during active procedures remain payable.',
  },
  {
    id: 'IRDAI-2024-6.2',
    title: 'Escalation & Ombudsman Timeline',
    summary:
      'Policyholders may escalate unresolved grievances to Insurer GRO, IRDAI Bima Bharosa, and the Insurance Ombudsman (Annexure VI-A) after 30 days.',
  },
  {
    id: 'IRDAI-2024-6.3',
    title: 'Bank Rate + 2% Interest Penalty',
    summary:
      'Delayed settlement beyond mandated timelines attracts statutory interest at Bank Rate plus 2% payable to the policyholder.',
  },
];

export function HelpGuideView() {
  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Legal & Scope Framing Banner */}
      <section className="cl-grad-lav-sky rounded-3xl border border-[#D8CFFC] p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-2xl cl-icon-3d-lav text-[#5B46B8] flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#1E293B]">
              IRDAI Master Circular 2024 Reference &amp; Usage Scope
            </h2>
            <p className="mt-2 text-sm text-[#344054] leading-relaxed max-w-3xl">
              ClaimLedger is a billing-audit and regulatory documentation assistant designed to help
              policyholders and billing coordinators verify hospital deductions and organize
              supporting evidence. It is not a law firm, insurer, or medical advisor—always verify
              policy wording and final figures before formal submission.
            </p>
          </div>
        </div>
      </section>

      {/* IRDAI Clause Cards */}
      <section aria-label="IRDAI 2024 quick reference">
        <SectionHeader
          title="Key IRDAI Master Circular 2024 Clauses"
          subtitle="Verified rules cross-checked automatically during every audit."
          accent="lavender"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {IRDAI_QUICK_RULES.map((rule) => (
            <article key={rule.id} className="cl-surface rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#5B46B8] bg-[#F0ECFF] border border-[#D8CFFC] px-2 py-0.5 rounded-lg">
                  {rule.id}
                </span>
                <Scale className="w-4 h-4 text-[#748196]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-sm font-bold text-[#1E293B] pt-1">{rule.title}</h3>
              <p className="text-xs text-[#344054] leading-relaxed">{rule.summary}</p>
            </article>
          ))}
        </div>
      </section>

      {/* PII Protection Summary */}
      <section className="cl-surface rounded-2xl p-6 flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl cl-icon-3d-mint text-[#0F766E] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h3 className="font-display text-sm font-bold text-[#1E293B]">
            Server-Side PII Protection
          </h3>
          <p className="mt-1 text-xs text-[#344054] leading-relaxed">
            Before text reaches regulatory or drafting stages, ClaimLedger automatically masks
            Aadhaar numbers, PAN IDs, phone numbers, email addresses, and policy/claim numbers so
            personal identifiers stay protected during processing.
          </p>
        </div>
      </section>
    </div>
  );
}
