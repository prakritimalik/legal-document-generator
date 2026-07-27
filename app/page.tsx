import Link from "next/link";
import { FileText, ArrowRight } from "lucide-react";
import { buttonStyles, Card } from "@/app/components/ui";
import ThemeToggle from "@/app/components/ThemeToggle";
import { TEMPLATE_CARDS } from "@/lib/templateCards";

const STEPS = [
  {
    step: "1",
    title: "Pick a template",
    description: "Choose from a growing library of U.S. legal document templates.",
  },
  {
    step: "2",
    title: "Answer a few questions",
    description: "Fill in a short guided form — no legal jargon required.",
  },
  {
    step: "3",
    title: "Download your document",
    description: "Get a formatted .docx file, ready to review, print, or file.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Nav */}
      <nav className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <span className="flex items-center gap-2 text-lg font-bold text-teal-700 dark:text-teal-400">
            <FileText size={20} strokeWidth={2.5} />
            LegalDocs
          </span>
          <div className="flex items-center gap-2 sm:gap-4">
            <ThemeToggle />
            <Link
              href="/login"
              className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white font-medium transition-colors px-2"
            >
              Log in
            </Link>
            <Link href="/signup" className={buttonStyles("primary")}>
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 py-20 sm:py-28 text-center">
        <span className="inline-block text-xs font-medium text-teal-700 bg-teal-50 dark:text-teal-300 dark:bg-teal-500/10 px-3 py-1 rounded-full mb-4">
          U.S. legal document generator
        </span>
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-white tracking-tight text-balance">
          Generate legal documents
          <br className="hidden sm:block" /> in minutes, not hours
        </h1>
        <p className="mt-5 text-lg text-gray-500 dark:text-gray-400 max-w-xl mx-auto">
          Answer a short guided form and get a court-ready civil complaint,
          demand letter, or affidavit as a downloadable Word document.
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <Link href="/signup" className={buttonStyles("primary")}>
            Get Started — it&apos;s free
            <ArrowRight size={16} />
          </Link>
          <Link href="/login" className={buttonStyles("outline")}>
            Log in
          </Link>
        </div>
        <p className="mt-4 text-sm text-gray-400 dark:text-gray-500">
          Just want to see it work?{" "}
          <Link href="/try" className="text-teal-600 dark:text-teal-400 hover:underline font-medium">
            Try it without an account
          </Link>
        </p>
      </section>

      {/* Templates */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <h2 className="text-sm font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-4 text-center">
          Available Templates
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TEMPLATE_CARDS.map((template) => (
            <Card key={template.id} className="p-6 flex flex-col gap-3">
              <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400">
                <template.icon size={18} />
              </div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {template.title}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {template.description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <h2 className="text-sm font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-8 text-center">
            How it works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {STEPS.map((s) => (
              <div key={s.step} className="text-center">
                <div className="mx-auto w-9 h-9 flex items-center justify-center rounded-full bg-teal-600 text-white text-sm font-semibold mb-4">
                  {s.step}
                </div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
                  {s.title}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{s.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-8 text-center text-xs text-gray-400 dark:text-gray-600">
        LegalDocs is a demo project. Documents generated are templates only
        and do not constitute legal advice.
      </footer>
    </div>
  );
}
