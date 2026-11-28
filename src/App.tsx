import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { DenialDecoder } from './components/DenialDecoder/DenialDecoder';
import { CaseTrackerView } from './components/CaseTracker/CaseTrackerView';
import { AppealKitView } from './components/AppealKit/AppealKitView';
import { BillCheckerView } from './components/BillChecker/BillCheckerView';
import { RulesExplorerView } from './components/RulesExplorer/RulesExplorerView';
import { HouseholdAdvocateView } from './components/HouseholdAdvocate/HouseholdAdvocateView';
import { OutcomeDashboardView } from './components/OutcomeDashboard/OutcomeDashboardView';
import { PricingModal } from './components/PricingModal';
import { CaseIntakeModal } from './components/CaseIntakeModal';
import { OutcomeModal } from './components/OutcomeModal';
import { storage } from './services/storage';
import { currentTier, handleCheckoutReturn, refreshSubscriptions } from './services/entitlement';
import { LegalPage } from './components/LegalPage';
import { Case, ExtractedDenialData, HouseholdMember, Profile, SubscriptionTier } from './types';

const LEGAL_ROUTES = ['/terms', '/privacy', '/refunds'] as const;

export function App() {
  const legalRoute = (LEGAL_ROUTES as readonly string[]).includes(window.location.pathname) ? (window.location.pathname.slice(1) as 'terms' | 'privacy' | 'refunds') : null;
  const [activeTab, setActiveTab] = useState<string>('decoder');
  const [profile, setProfile] = useState<Profile>(() => storage.getProfile());
  const [cases, setCases] = useState<Case[]>(() => storage.getCases());
  const [members, setMembers] = useState<HouseholdMember[]>(() => storage.getMembers());
  const [activeCaseId, setActiveCaseId] = useState<string | null>(cases[0]?.id || null);

  // Modals
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [showIntakeModal, setShowIntakeModal] = useState(false);
  const [intakeInitialData, setIntakeInitialData] = useState<ExtractedDenialData | null>(null);
  const [outcomeModalCase, setOutcomeModalCase] = useState<Case | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Paid plan comes from signed purchase tokens on this device (see services/entitlement.ts).
  useEffect(() => {
    const sync = () => setProfile(storage.updateProfile({ subscription_tier: currentTier() }));
    sync();
    (async () => {
      const msg = await handleCheckoutReturn();
      if (msg) setNotice(msg);
      await refreshSubscriptions();
      sync();
    })();
  }, []);

  // Refresh cases and members from storage
  const refreshData = () => {
    setCases(storage.getCases());
    setMembers(storage.getMembers());
    setProfile(storage.getProfile());
  };

  const handleStartIntakeFromDecoder = (data: ExtractedDenialData) => {
    setIntakeInitialData(data);
    setShowIntakeModal(true);
  };

  const handleCaseCreated = (newCase: Case) => {
    refreshData();
    setActiveCaseId(newCase.id);
    setActiveTab('appeal-kit');
  };

  const handleSelectCase = (caseId: string) => {
    setActiveCaseId(caseId);
    setActiveTab('appeal-kit');
  };

  const handleStartAppealForMember = (member: HouseholdMember) => {
    // Only what we know about the member; the rest comes from their denial letter.
    setIntakeInitialData({
      insurer: '',
      plan_type: 'employer_self_funded',
      member_name: member.full_name,
      member_id: member.insurance_id || '',
      group_number: member.group_number || '',
      claim_number: '',
      service_description: '',
      date_of_service: new Date().toISOString().split('T')[0],
      billed_amount: 0,
      denied_amount: 0,
      denial_reason: '',
      denial_category: 'not_medically_necessary',
      plain_english_summary: '',
      playbook_explanation: '',
      estimated_win_rate: 0,
      next_steps: [],
    });
    setShowIntakeModal(true);
  };

  const handleResetDemoData = () => {
    if (confirm('Erase all ClaimBack data stored in this browser (cases, letters, members)? Purchases are kept.')) {
      storage.resetAllData();
      refreshData();
      setActiveTab('decoder');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Top Brand Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        profile={profile}
        onOpenPricing={() => setShowPricingModal(true)}
        onResetData={handleResetDemoData}
      />

      {notice && (
        <div className="bg-emerald-50 border-b border-emerald-200 text-emerald-900 text-sm px-4 py-3 text-center">
          {notice} <button className="ml-2 underline" onClick={() => setNotice(null)}>Dismiss</button>
        </div>
      )}
      {/* Main Tab Router */}
      <main className="flex-1 pb-16">
        {legalRoute && <LegalPage page={legalRoute} />}
        {!legalRoute && activeTab === 'decoder' && (
          <DenialDecoder
            onStartIntake={handleStartIntakeFromDecoder}
            onOpenRules={() => setActiveTab('rules')}
          />
        )}

        {!legalRoute && activeTab === 'tracker' && (
          <CaseTrackerView
            cases={cases}
            onSelectCase={handleSelectCase}
            onOpenIntake={() => {
              setIntakeInitialData(null);
              setShowIntakeModal(true);
            }}
            onOpenOutcomeModal={(c) => setOutcomeModalCase(c)}
            onCaseUpdated={refreshData}
          />
        )}

        {!legalRoute && activeTab === 'appeal-kit' && (
          <AppealKitView
            cases={cases}
            activeCaseId={activeCaseId}
            onSelectCase={(id) => setActiveCaseId(id)}
            onOpenPricing={() => setShowPricingModal(true)}
          />
        )}

        {!legalRoute && activeTab === 'bill-checker' && (
          <BillCheckerView
            profile={profile}
            onOpenPricing={() => setShowPricingModal(true)}
          />
        )}

        {!legalRoute && activeTab === 'rules' && <RulesExplorerView />}

        {!legalRoute && activeTab === 'members' && (
          <HouseholdAdvocateView
            profile={profile}
            onOpenPricing={() => setShowPricingModal(true)}
            onStartAppealForMember={handleStartAppealForMember}
          />
        )}

        {!legalRoute && activeTab === 'outcomes' && (
          <OutcomeDashboardView
            onOpenReportModal={() => {
              if (cases.length > 0) {
                setOutcomeModalCase(cases[0]);
              }
            }}
          />
        )}
      </main>

      {/* Pinterest Editorial Footer */}
      <footer className="bg-[#FAF8F5] border-t border-[#E7E2D8] py-12 text-center text-xs text-stone-500">
        <div className="max-w-7xl mx-auto px-4 space-y-3">
          <div className="flex items-center justify-center gap-2">
            <span className="font-serif-editorial text-xl font-bold text-stone-900">ClaimBack</span>
            <span className="text-[10px] px-2 py-0.2 rounded-full font-bold uppercase tracking-wider bg-[#F3EDE2] text-[#8C5E39] border border-[#E7D6C2]">
              Citizen Advocacy Engine
            </span>
          </div>
          <p className="font-medium text-stone-700 max-w-xl mx-auto text-xs leading-relaxed">
            Self-help tools for US patients appealing health insurance denials under ERISA, the ACA and the No Surprises Act.
          </p>
          <p className="max-w-2xl mx-auto text-[11px] text-stone-400 pt-2 border-t border-[#E7E2D8]/60 leading-relaxed">
            <a className="underline" href="/terms">Terms</a> · <a className="underline" href="/privacy">Privacy</a> · <a className="underline" href="/refunds">Refunds</a>
          </p>
          <p className="max-w-2xl mx-auto text-[11px] text-stone-400 leading-relaxed">
            Disclaimer: ClaimBack provides legal information, statutory citations, and document preparation tools. ClaimBack is not a law firm and does not provide formal legal representation. Always verify your specific appeal deadlines on your insurer's official Notice of Adverse Benefit Determination.
          </p>
        </div>
      </footer>

      {/* Guided Case Intake Wizard Modal */}
      {showIntakeModal && (
      <CaseIntakeModal
        isOpen={showIntakeModal}
        onClose={() => setShowIntakeModal(false)}
        initialData={intakeInitialData}
        onCaseCreated={handleCaseCreated}
        householdMembers={members}
      />
      )}

      {/* Pricing & Subscription Modal */}
      <PricingModal
        isOpen={showPricingModal}
        onClose={() => setShowPricingModal(false)}
        profile={profile}
        activeCaseId={activeCaseId}
        onPlanUpdated={(tier) => {
          setProfile(storage.updateProfile({ subscription_tier: tier }));
        }}
      />

      {/* Report Case Outcome / Win Modal */}
      <OutcomeModal
        isOpen={!!outcomeModalCase}
        onClose={() => setOutcomeModalCase(null)}
        caseData={outcomeModalCase}
        onOutcomeSaved={refreshData}
      />
    </div>
  );
}

export default App;
