import { Plus } from "lucide-react";

import { SectionHeading } from "@/components/landing/section-heading";

const faqs = [
  {
    question: "Is it really free?",
    answer:
      "Yes. Every module, lesson, and challenge is free. There are no paywalled lessons, no ads, and no upsell.",
  },
  {
    question: "Do I need prior systems experience?",
    answer:
      "No. The path starts at Foundations with what an operating system actually does, and only assumes you can read basic code. Later modules move into scheduling, paging, concurrency, and kernel internals.",
  },
  {
    question: "How is the curriculum structured?",
    answer:
      "The path covers 10 modules and 39 lessons, from OS foundations through processes, scheduling, memory, files, concurrency, networking, and security. Quiz, terminal, and code challenges help you check your understanding.",
  },
  {
    question: "Can I use it for university or interview prep?",
    answer:
      "Yes. The curriculum covers the core material of a standard operating systems course, with short explanations you can revisit before an exam or an interview.",
  },
  {
    question: "How do I keep track of progress?",
    answer:
      "Create a free account and your lesson progress is saved to your profile, so you can pick up exactly where you left off on any device.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="border-b border-border/60">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16 lg:px-8 lg:py-24">
        <SectionHeading
          title="Questions, answered."
          description="Everything you need to know before the first lesson."
          className="md:flex-col md:items-start"
        />

        <div className="divide-y divide-border/60 border-y border-border/60">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
                {faq.question}
                <Plus className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
