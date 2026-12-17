import { useId, useState } from "react";
import { Plus } from "lucide-react";

import { SectionHeading } from "@/components/landing/section-heading";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "Do I need to install Linux or a virtual machine to start?",
    a: "No. Everything runs right in your browser — interactive architecture breakdowns, execution trace walkthroughs, and concept checkpoints require zero local setup.",
  },
  {
    q: "Is OS.learn completely free?",
    a: "Yes. All 10 modules, 39 lessons, and interactive challenges are completely free. Creating an account lets you save completed lessons and resume where you left off across devices.",
  },
  {
    q: "What prerequisites should I know beforehand?",
    a: "Basic familiarity with functions, variables, and arrays in any programming language is enough. Hardware rings, registers, and C-style pointers are introduced visually as you go.",
  },
  {
    q: "Can I jump directly to topics like Virtual Memory or Deadlocks?",
    a: "Yes. Every module is unlocked from day one so you can either follow Module 01 through Module 10 in sequence or open the exact topic you are studying for class or interviews.",
  },
  {
    q: "How does progress tracking work?",
    a: "Sign in with email or OTP and each finished lesson or passed challenge updates your synced dashboard progress automatically.",
  },
] as const;

export function Faq() {
  const baseId = useId();
  const [openItems, setOpenItems] = useState<Set<number>>(() => new Set());

  function toggleItem(index: number) {
    setOpenItems((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  return (
    <section
      id="faq"
      className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="reveal">
        <SectionHeading
          eyebrow="Questions & Answers"
          title="Frequently asked questions."
        />

        <div className="mt-10 rounded-[32px] border border-[var(--landing-border)] bg-[var(--landing-card)] p-6 shadow-xs sm:p-10">
          <div className="divide-y divide-[var(--landing-border)]">
            {FAQS.map((item, index) => {
              const isOpen = openItems.has(index);
              const buttonId = `${baseId}-btn-${index}`;
              const panelId = `${baseId}-panel-${index}`;

              return (
                <div key={item.q} className="py-5 first:pt-1 last:pb-1">
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(index)}
                    className="group flex w-full cursor-pointer items-center justify-between gap-4 text-left text-[15px] font-medium text-[var(--landing-ink)] transition-colors hover:text-[var(--landing-blue-ink)] sm:text-[16px]"
                  >
                    <span>{item.q}</span>
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-full transition-colors duration-200",
                        isOpen
                          ? "bg-[var(--landing-blue-soft)] text-[var(--landing-blue-ink)]"
                          : "bg-[var(--landing-surface-soft)] text-[var(--landing-muted)] group-hover:bg-[var(--landing-blue-soft)] group-hover:text-[var(--landing-blue-ink)]",
                      )}
                    >
                      <Plus
                        className={cn(
                          "size-4 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                          isOpen && "rotate-45",
                        )}
                      />
                    </span>
                  </button>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    aria-hidden={!isOpen}
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="pt-3 pr-10 text-sm leading-relaxed text-[var(--landing-muted)]">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
