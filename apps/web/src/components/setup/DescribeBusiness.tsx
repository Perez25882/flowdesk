import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Btn } from '@/components/ember/kit';
import { picksFromDraft, type DraftPicks, type SetupDraft } from '@/lib/setup-draft';

const EXAMPLE = 'e.g. I do bridal makeup for 450 cedis and revamp wigs: wash only 80, full revamp 250. Wigs are ready in 5 days, or 2 days for express.';

/**
 * "Tell us what you do": the owner writes a few lines, Flowdesk drafts the
 * services and drop-off price lists, and the owner ticks and prices them here.
 * Nothing is saved until Continue; without the AI the cards below still work.
 */
export default function DescribeBusiness({ picks, onPicks, onDraft }: {
  picks: DraftPicks | null;
  onPicks: (next: DraftPicks) => void;
  onDraft: (draft: SetupDraft) => void;
}): React.JSX.Element {
  const [text, setText] = useState('');
  const [questions, setQuestions] = useState<string[]>([]);
  const draft = useMutation({
    mutationFn: () => apiFetch<SetupDraft>('/onboarding/draft', { method: 'POST', body: { description: text.trim() } }),
    onSuccess: (result) => {
      setQuestions(result.questions);
      onPicks(picksFromDraft(result));
      onDraft(result);
    },
  });

  const setService = (index: number, patch: Partial<DraftPicks['services'][number]>) => picks && onPicks({
    ...picks, services: picks.services.map((s, n) => (n === index ? { ...s, ...patch } : s)),
  });
  const setJob = (index: number, patch: Partial<DraftPicks['jobTypes'][number]>) => picks && onPicks({
    ...picks, jobTypes: picks.jobTypes.map((j, n) => (n === index ? { ...j, ...patch } : j)),
  });
  const setOptionPrice = (index: number, option: number, price: string) => picks && setJob(index, {
    options: picks.jobTypes[index]!.options.map((o, n) => (n === option ? { ...o, price } : o)),
  });
  const items = picks ? picks.services.length + picks.jobTypes.length : 0;

  return (
    <section className="describe" aria-label="Describe your business">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={2000}
        rows={4}
        placeholder={EXAMPLE}
        aria-label="What your business does, in your own words"
      />
      <div className="row">
        <Btn kind="ink" sm icon={null} type="button" disabled={text.trim().length < 10 || draft.isPending} onClick={() => draft.mutate()}>
          {draft.isPending ? 'Reading…' : picks ? 'Draft again' : 'Set it up for me'}
        </Btn>
        <small>Or skip this and pick below yourself.</small>
      </div>
      {draft.isError && <p role="alert" className="st bad">{draft.error.message}</p>}

      {picks && items === 0 && <p className="st good" aria-live="polite">We ticked what you offer below. Add your services and prices later.</p>}
      {picks && items > 0 && (
        <div className="draft" aria-live="polite">
          <h3>Here&apos;s your Flowdesk</h3>
          <p className="hint">We also ticked what you offer below. Untick anything wrong and fill in the prices. Nothing is saved until you press Continue.</p>

          {picks.services.length > 0 && (
            <>
              <h4>Bookings</h4>
              <ul>
                {picks.services.map((s, i) => (
                  <li key={s.name}>
                    <label className="it">
                      <input type="checkbox" checked={s.on} onChange={(e) => setService(i, { on: e.target.checked })} />
                      <b>{s.name}</b><small>{s.durationMinutes} min</small>
                    </label>
                    <label className="px">
                      <span>GH₵</span>
                      <input inputMode="decimal" value={s.price} placeholder="Price" disabled={!s.on}
                        aria-label={`Price for ${s.name}`} onChange={(e) => setService(i, { price: e.target.value })} />
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}

          {picks.jobTypes.length > 0 && (
            <>
              <h4>Drop-offs</h4>
              <ul>
                {picks.jobTypes.map((j, i) => (
                  <li key={j.name}>
                    <label className="it">
                      <input type="checkbox" checked={j.on} onChange={(e) => setJob(i, { on: e.target.checked })} />
                      <b>{j.name}</b>
                      {j.turnarounds.length > 0 && <small>{j.turnarounds.map((t) => `${t.label} ${t.days} day${t.days === 1 ? '' : 's'}`).join(' · ')}</small>}
                    </label>
                    {j.options.length > 0 && (
                      <ul className="choices">
                        {j.options.map((o, k) => (
                          <li key={o.label}>
                            <span>{o.label}</span>
                            <label className="px">
                              <span>GH₵</span>
                              <input inputMode="decimal" value={o.price} placeholder="Price" disabled={!j.on}
                                aria-label={`Price for ${j.name}, ${o.label}`} onChange={(e) => setOptionPrice(i, k, e.target.value)} />
                            </label>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}

          {questions.length > 0 && (
            <div className="qs">
              <b>Still to tell us</b>
              <ul>{questions.map((q) => <li key={q}>{q}</li>)}</ul>
              <small>Add the answers above and draft again, or fill them in later in Settings.</small>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
