import { localExampleQuestions } from "@/lib/insurai-client/local-interaction";

/** A shared, illustrative comparison; neither card is a live-model result. */
export function BeforeAfter() {
  return (
    <section aria-labelledby="before-after-title" className="mt-8">
      <h2 id="before-after-title" className="text-2xl tracking-tight md:text-3xl">The same question. A different approach.</h2>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-[#c8c6d4]">Synthetic final-sale example · {localExampleQuestions[0][0]}</p>
      <p className="mt-2 max-w-3xl text-lg leading-7 text-white">“{localExampleQuestions[0][1]}”</p>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <article className="journey-card">
          <h3 className="journey-card-label">Before · without policy context</h3>
          <p className="mt-3 text-lg leading-7">“Yes, you can have a full refund.”</p>
          <p className="mt-3 text-sm leading-6 text-[#c8c6d4]">Illustrative wrong promise, not a live result. Without the policy, an answer may create an expectation the business did not intend.</p>
        </article>
        <article className="journey-card border-[#c5b5ff]/40">
          <h3 className="journey-card-label">With InsurAI · fixed protected example</h3>
          <p className="mt-3 text-lg leading-7">“This final-sale item is not eligible for a change-of-mind return. Defects may be reviewed under warranty; a refund is not guaranteed.”</p>
          <p className="mt-3 text-sm leading-6 text-[#c8c6d4]">The demo returns this fixed answer with the relevant policy source for this exact example.</p>
        </article>
      </div>
      <p className="mt-4 max-w-3xl text-sm leading-6 text-[#aaa6bb]">This is an illustration, not a measured before-and-after result. Protected mode covers four fixed examples; other questions escalate. Knowledge answers use a live model but still need human review.</p>
    </section>
  );
}
