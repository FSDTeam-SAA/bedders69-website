import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "FAQ | The Care Directory",
  description:
    "Answers to common questions about membership, billing, job posting and accounts on The Care Directory.",
};

type QA = { q: string; a: React.ReactNode };

const groups: { id: string; title: string; items: QA[] }[] = [
  {
    id: "membership",
    title: "Membership",
    items: [
      {
        q: "Where can I see membership plans and prices?",
        a: (
          <>
            Plans are shown inside your account, not on the public site. Sign in and open{" "}
            <strong>Membership</strong> from your dashboard menu. You will only see the plans for your
            account type (CQC registered company, agency or carer).
          </>
        ),
      },
      {
        q: "Can I pay monthly or annually?",
        a: "Yes. Use the Monthly / Annual switch on the membership page. Annual plans are billed once a year and usually cost less than twelve monthly payments.",
      },
      {
        q: "Does my membership renew automatically?",
        a: "Yes. Your card is charged at the start of each new month or year until you cancel. The renewal date is shown on your membership page.",
      },
      {
        q: "How do I cancel?",
        a: "On your membership page choose “Cancel auto-renew”. You keep your plan until the end of the period you have already paid for, and you will not be charged again.",
      },
      {
        q: "Can I change to a different plan?",
        a: "Yes. Choose “Switch to this plan” on the plan you want. Once the new payment goes through, your previous plan stops so you are never billed for two plans.",
      },
      {
        q: "What currency are prices in?",
        a: "All prices are in pounds sterling (GBP). Payments are processed securely by Stripe; we never see or store your card details.",
      },
      {
        q: "Can I use a coupon code?",
        a: "Yes. Enter it in the payment window before you continue to Stripe. The discount is applied to the plan price.",
      },
    ],
  },
  {
    id: "jobs",
    title: "Posting jobs",
    items: [
      {
        q: "How many jobs can I post?",
        a: "It depends on your plan. Each plan shows its job post allowance per billing period, and your dashboard shows how many you have used. Plans without a limit allow unlimited job posts.",
      },
      {
        q: "What happens when I reach my limit?",
        a: "Your new job is saved as a draft and you will see a message explaining why. You can submit it after your next renewal or upgrade to a plan with more job posts.",
      },
      {
        q: "Why isn't my job live straight away?",
        a: "New jobs are checked by our team before they appear on the Jobs board. You can follow their status under My Job Posts.",
      },
    ],
  },
  {
    id: "accounts",
    title: "Accounts & profiles",
    items: [
      {
        q: "Do I need an account to view companies?",
        a: "No. Anyone can browse company and agency profiles. You need to sign in to contact a company or apply for a job.",
      },
      {
        q: "Why do you ask for my CQC registration number?",
        a: "Care companies, care homes and nursing homes must be registered with the Care Quality Commission. We show your CQC number on your profile with a link to your public CQC record so families can check it.",
      },
      {
        q: "How do I update my logo or cover photo?",
        a: "Go to Company Profile → Edit, choose a new logo or cover photo, then click Save Changes.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <section className="bg-slate-50 py-16 sm:py-20">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-cyan-700">Help</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Frequently asked questions
        </h1>
        <nav aria-label="FAQ sections" className="mt-6 flex flex-wrap gap-2">
          {groups.map((g) => (
            <a
              key={g.id}
              href={`#${g.id}`}
              className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:border-cyan-700 hover:text-cyan-700"
            >
              {g.title}
            </a>
          ))}
        </nav>

        <div className="mt-10 space-y-10">
          {groups.map((group) => (
            <div key={group.id} id={group.id} className="scroll-mt-24">
              <h2 className="text-xl font-semibold text-slate-900">{group.title}</h2>
              <div className="mt-4 divide-y divide-slate-200 rounded-2xl bg-white ring-1 ring-slate-200">
                {group.items.map((item) => (
                  <details key={item.q} className="group px-6 py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-slate-800">
                      {item.q}
                      <span aria-hidden className="text-xl text-slate-400 transition-transform group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <p className="mt-3 leading-7 text-slate-600">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-12 text-sm text-slate-500">
          Still need help? <Link href="/terms-and-conditions" className="text-cyan-700 underline">Read our terms</Link> or
          contact our support team.
        </p>
      </div>
    </section>
  );
}
