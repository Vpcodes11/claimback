import React, { useState } from 'react';
import { Trophy, DollarSign, Clock, ExternalLink } from 'lucide-react';
import { Outcome } from '../../types';
import { storage } from '../../services/storage';

interface OutcomeDashboardViewProps {
  onOpenReportModal: () => void;
}

const RESULT_LABEL: Record<Outcome['result'], string> = {
  won_full: 'Won in full',
  won_partial: 'Partly won',
  lost: 'Upheld',
  in_progress: 'In progress',
};

const usd = (n: number) => '$' + n.toLocaleString('en-US');

/** The user's own results, from this device only. No invented community numbers. */
export const OutcomeDashboardView: React.FC<OutcomeDashboardViewProps> = ({ onOpenReportModal }) => {
  const [outcomes] = useState<Outcome[]>(() => storage.getOutcomes());
  const decided = outcomes.filter((o) => o.result !== 'in_progress');
  const won = decided.filter((o) => o.result === 'won_full' || o.result === 'won_partial');
  const recovered = won.reduce((n, o) => n + o.amount_recovered, 0);
  const avgDays = decided.length
    ? Math.round(decided.reduce((n, o) => n + (o.turnaround_days || 0), 0) / decided.length)
    : null;

  const cards = [
    { icon: Trophy, label: 'Appeals decided', value: won.length + ' won of ' + decided.length },
    { icon: DollarSign, label: 'Recovered', value: usd(recovered) },
    { icon: Clock, label: 'Average time to decision', value: avgDays === null ? '—' : avgDays + ' days' },
  ];

  return (
    <div className="py-6 max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
      <div className="rounded-3xl bg-slate-900 p-8 text-white">
        <h1 className="text-3xl font-black tracking-tight">Your appeal outcomes</h1>
        <p className="mt-2 text-sm text-slate-300 max-w-2xl">
          Record what happened with each appeal to keep a history for follow-ups, external review or a complaint to
          your state insurance department. Stored only in this browser.
        </p>
        <button
          onClick={onOpenReportModal}
          className="mt-5 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded-xl text-xs font-black"
        >
          Record an outcome
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-5">
            <c.icon className="w-5 h-5 text-slate-400" />
            <div className="mt-2 text-xs text-slate-500">{c.label}</div>
            <div className="text-2xl font-black text-slate-900">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b bg-slate-50 text-slate-600 font-semibold">
              <th className="py-2 px-3">Service</th>
              <th className="py-2 px-3">Insurer</th>
              <th className="py-2 px-3">Result</th>
              <th className="py-2 px-3 text-right">Denied</th>
              <th className="py-2 px-3 text-right">Recovered</th>
              <th className="py-2 px-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {outcomes.map((o) => (
              <tr key={o.id}>
                <td className="py-2 px-3">{o.service}</td>
                <td className="py-2 px-3">{o.insurer}</td>
                <td className="py-2 px-3">{RESULT_LABEL[o.result]}</td>
                <td className="py-2 px-3 text-right">{usd(o.amount_originally_denied)}</td>
                <td className="py-2 px-3 text-right">{usd(o.amount_recovered)}</td>
                <td className="py-2 px-3">{o.resolution_date}</td>
              </tr>
            ))}
            {!outcomes.length && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500">
                  No outcomes recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-xs text-slate-600 space-y-2">
        <p className="font-bold text-slate-900">If your appeal is denied</p>
        <p>
          Most plans then allow an independent external review, usually within 4 months of the final internal denial.
          Your state's consumer assistance program can help for free.
        </p>
        <a
          className="inline-flex items-center gap-1 underline"
          href="https://www.healthcare.gov/appeal-insurance-company-decision/external-review/"
          target="_blank"
          rel="noreferrer"
        >
          External review on HealthCare.gov <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};
