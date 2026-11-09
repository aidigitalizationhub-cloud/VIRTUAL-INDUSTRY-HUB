import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { 
  Sparkles, Loader2, DollarSign, Calendar, 
  MapPin, X, Check, Briefcase,
   Info, MessageSquare, Users, Bookmark, User as UserIcon,
  ChevronDown, ChevronUp, CheckCircle, AlertCircle
} from 'lucide-react';
import { User, IndustryChallenge, ChallengeMatch } from '../types';
import { useToast } from '../contexts/ToastContext';
import { StorageService } from '../services/storageService';
import { ChallengeService } from '../services/challengeService';
import { MatchEmpty, MatchLoading, MatchScore, MatchSearch, ProposalDialog, matchScore } from './matches/MatchUi';
import ImageWithFallback from './ImageWithFallback';
import { useNavigate } from 'react-router-dom';
import { messagesWorkspacePath } from '../lib/workspaceLinks';

// Display only scoring dimensions supplied by the existing matching service.
const ScoreBreakdown = ({ match }: { match: ChallengeMatch }) => {
  const items = [
    { label: 'Domain alignment (25%)', score: match.domainScore },
    { label: 'Skills compatibility (25%)', score: match.skillScore },
    { label: 'Experience (15%)', score: match.experienceScore },
    { label: 'Research interests (10%)', score: match.interestScore },
    { label: 'Role suitability (10%)', score: match.roleSuitabilityScore },
    { label: 'Location fit (5%)', score: match.locationScore },
    { label: 'Availability fit (5%)', score: match.availabilityScore },
    { label: 'Verification (5%)', score: match.verificationScore },
  ];

  return (
    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs text-slate-600">
      {items.map((item, idx) => (
        <div key={idx} className="flex justify-between items-center gap-3 border-b border-slate-100 py-1">
          <span>{item.label}</span>
          <span className="shrink-0 font-medium text-slate-600">{matchScore(item.score) === null ? 'Not available' : `${matchScore(item.score)}/100`}</span>
        </div>
      ))}
    </div>
  );
};

interface MatcherProps {
  user: User | null;
  setActiveTab?: (tab: 'overview' | 'matches' | 'messages' | 'profile') => void;
  setLocalInitialThreadId?: (id: string | null) => void;
  autoOpenCreateChallenge?: boolean;
  onCloseCreateChallenge?: () => void;
}

export const IndustryChallengesMatcher: React.FC<MatcherProps> = ({
  user,
  setActiveTab,
  setLocalInitialThreadId,
  autoOpenCreateChallenge,
  onCloseCreateChallenge
}) => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const formRef = useRef<HTMLDivElement>(null);
  const generationCooldownRef = useRef<Record<string, number>>({});
  const [, setChallenges] = useState<IndustryChallenge[]>([]);
  const [challengeMatches, setChallengeMatches] = useState<ChallengeMatch[]>([]);
  const [partnerChallenges, setPartnerChallenges] = useState<IndustryChallenge[]>([]);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [showAllChallenges, setShowAllChallenges] = useState<boolean>(false);
  const [partnerActiveTab, setPartnerActiveTab] = useState<'researchers' | 'students'>('researchers');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [loadError, setLoadError] = useState('');
  const [proposalError, setProposalError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const sequenceRef = useRef(0);

  // Expanded card state
  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);

  // For challenge creation form
  const [isCreateChallengeOpen, setIsCreateChallengeOpen] = useState(false);
  const [newChallengeTitle, setNewChallengeTitle] = useState('');
  const [newChallengeSummary, setNewChallengeSummary] = useState('');
  const [newChallengeDesc, setNewChallengeDesc] = useState('');
  const [newChallengeCat, setNewChallengeCat] = useState('Diagnostics');
  const [newChallengeSkills, setNewChallengeSkills] = useState('');
  const [newChallengeCollab, setNewChallengeCollab] = useState('Joint R&D');
  const [newChallengeBudget, setNewChallengeBudget] = useState('');
  const [newChallengeDeadline, setNewChallengeDeadline] = useState('');
  const [newChallengeLocation, setNewChallengeLocation] = useState('');
  const [isPostingChallenge, setIsPostingChallenge] = useState(false);

  useEffect(() => {
    if (autoOpenCreateChallenge) {
      setIsCreateChallengeOpen(true);
      setTimeout(() => {
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    }
  }, [autoOpenCreateChallenge]);

  // Proposal modal states
  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<ChallengeMatch | null>(null);
  const [proposalSubject, setProposalSubject] = useState('');
  const [proposalText, setProposalText] = useState('');
  const [isSubmittingProposal, setIsSubmittingProposal] = useState(false);

  const fetchChallengeMatches = useCallback(async () => {
    const sequence = ++sequenceRef.current;
    if (!user?.id) { setLoading(false); return; }
    setLoading(true);
    setLoadError('');
    try {
      const loadedChallenges = await ChallengeService.getIndustryChallenges({ throwOnError: true });
      if (sequence !== sequenceRef.current) return;
      setChallenges(loadedChallenges);

      if (user.role === 'Industry/Partner') {
        const myCh = loadedChallenges.filter((c) => c.partner_id === user.id);
        setPartnerChallenges(myCh);
        if (myCh.length > 0 && selectedChallengeId === 'all') {
          setSelectedChallengeId(myCh[0].id);
        }
      }

      const generationKey = `${user.id}:${selectedChallengeId}`;
      const now = Date.now();
      const lastGeneratedAt = generationCooldownRef.current[generationKey] || 0;
      if (now - lastGeneratedAt > 60 * 1000) {
        generationCooldownRef.current[generationKey] = now;
        await ChallengeService.generateChallengeMatches(
          selectedChallengeId !== 'all' ? selectedChallengeId : undefined,
          user.id
        );
      }

      const loadedMatches = await ChallengeService.getChallengeMatches(
        user.id,
          user.role,
        selectedChallengeId,
        { throwOnError: true },
      );
      if (sequence !== sequenceRef.current) return;
      setChallengeMatches(loadedMatches);
    } catch (err) {
      if (sequence !== sequenceRef.current) return;
      console.error('Error loading challenge matches:', err);
      setLoadError('Challenge matches could not be loaded. Please try again.');
    } finally {
      if (sequence === sequenceRef.current) setLoading(false);
    }
  }, [user?.id, user?.role, selectedChallengeId]);

  useEffect(() => {
    void fetchChallengeMatches();
    return () => { sequenceRef.current += 1; };
  }, [fetchChallengeMatches]);

  const handleUpdateStatus = async (matchId: string, newStatus: ChallengeMatch['status'], toastMsg: string) => {
    if (updatingId) return;
    setUpdatingId(matchId);
    try {
      const success = await ChallengeService.updateMatchStatus(matchId, newStatus);
      if (success) {
        showToast(toastMsg, 'success');
        setChallengeMatches(prev => prev.map(m => m.id === matchId ? { ...m, status: newStatus } : m));
      } else {
        showToast('Failed to update status.', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to update status.', 'error');
    } finally { setUpdatingId(null); }
  };

  const handleOpenProposal = (match: ChallengeMatch) => {
    setProposalError('');
    setSelectedMatch(match);
    const challengeTitle = match.challenge?.title || 'Industry Challenge';
    const partnerOrg = match.challenge?.partner_company || 'Ecosystem Partner';
    const recRole = match.recommendedRole || 'Technical Contributor';

    setProposalSubject(`Solution Proposal: "${challengeTitle}" [Ref: ${recRole}]`);
    setProposalText(`Dear Engineering & Innovation Team at ${partnerOrg},

My name is ${user?.name || 'Researcher'}. I am excited to submit my expression of interest and solution proposal for your Industry Challenge: "${challengeTitle}".

Based on the Hub's match verification, my credentials align perfectly for the recommended role of ${recRole} (${match.totalScore}% match score).

Why My Background is a Perfect Synergistic Fit:
- Domain Alignment: ${match.matchReasons?.[0] || 'My academic focus aligns perfectly with this field.'}
- Key Skills: ${match.matchedSkills?.slice(0, 4).join(', ') || 'My technical toolsets overlap directly.'}

Proposed Strategic Approach:
I am highly interested in exploring joint validation, pilot research, or technical advisory for this initiative. I look forward to our direct exchange.

Best regards,
${user?.name}`);
    setIsProposalModalOpen(true);
  };

  const handleSubmitProposal = async () => {
    if (!selectedMatch || isSubmittingProposal || !proposalSubject.trim() || !proposalText.trim()) return;
    setIsSubmittingProposal(true);
    setProposalError('');
    try {
      const matchScore = selectedMatch.totalScore || 0;
      const portfolioPath = user?.id ? `/researcher/${user.id}` : '';
      const challengeTitle = selectedMatch.challenge?.title || 'Industry Challenge';
      const fullText = `[INDUSTRY_CHALLENGE_PROPOSAL][MATCH_SCORE: ${matchScore}%][RESEARCHER_PORTFOLIO: ${portfolioPath}]

Subject: ${proposalSubject}

Target Challenge: ${challengeTitle}
Applicant Researcher: ${user?.name || 'Researcher'}
Hub Compatibility Match Score: ${matchScore}%
Applicant Portfolio: ${window.location.origin}/#${portfolioPath}

--- Proposal & Solution Outline ---
${proposalText}`;

      await StorageService.submitEOI(
        null,
        user?.name || 'Researcher',
        fullText,
        selectedMatch.partnerUserId,
        'requests'
      );

      // Update status to 'interested'
      await ChallengeService.updateMatchStatus(selectedMatch.id, 'interested');

      // Update local state
      setChallengeMatches(prev => prev.map(m => m.id === selectedMatch.id ? { ...m, status: 'interested' } : m));
      showToast('Proposal sent to the partner!', 'success');
      setIsProposalModalOpen(false);
    } catch (err: any) {
      setProposalError(err.message || 'Proposal could not be sent. Your message has been kept.');
      showToast(err.message || 'Failed to submit proposal.', 'error');
    } finally {
      setIsSubmittingProposal(false);
    }
  };

  const handlePostChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChallengeTitle || !newChallengeDesc) {
      showToast('Title and Description are required.', 'error');
      return;
    }
    setIsPostingChallenge(true);
    try {
      const parsedSkills = newChallengeSkills
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      const created = await ChallengeService.createIndustryChallenge({
        title: newChallengeTitle,
        summary: newChallengeSummary || newChallengeDesc.substring(0, 150),
        description: newChallengeDesc,
        category: newChallengeCat,
        required_skills: parsedSkills,
        collaboration_type: newChallengeCollab,
        budget_range: newChallengeBudget,
        deadline: newChallengeDeadline,
        location: newChallengeLocation
      }, user!.id);

      if (created) {
        showToast('Industry Challenge posted and registered successfully!', 'success');
        setIsCreateChallengeOpen(false);
        onCloseCreateChallenge?.();
        // Reset form
        setNewChallengeTitle('');
        setNewChallengeSummary('');
        setNewChallengeDesc('');
        setNewChallengeSkills('');
        setNewChallengeBudget('');
        setNewChallengeDeadline('');
        setNewChallengeLocation('');
        // Reload
        fetchChallengeMatches();
      } else {
        showToast('Failed to post challenge.', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Error occurred.', 'error');
    } finally {
      setIsPostingChallenge(false);
    }
  };

  // Helper to open chat
  const handleOpenChat = (match: ChallengeMatch) => {
    if (match.status === 'recommended') {
      void handleUpdateStatus(match.id, 'viewed', 'Contact initialized.');
    }
    navigate(messagesWorkspacePath({ recipientId: match.candidate?.id || match.candidateUserId }));
  };

  if (loading) {
    return <MatchLoading label="Finding challenge matches…" />;
  }
  if (loadError) return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><p>{loadError}</p><button type="button" onClick={() => void fetchChallengeMatches()} className="mt-2 min-h-11 font-semibold underline">Retry challenge matches</button></div>;

  const isCandidate = user?.role === 'Student' || user?.role === 'Researcher';
  const filteredChallengeMatches = challengeMatches.filter(match => (isCandidate ? Boolean(match.challenge) : Boolean(match.candidate)) && (statusFilter === 'active' ? match.status !== 'dismissed' : match.status === statusFilter) &&
    [match.challenge?.title, match.challenge?.category, match.challenge?.summary, match.challenge?.partner_company, match.candidate?.name, match.candidate?.department, match.recommendedRole, ...(match.matchReasons || [])].filter(Boolean).join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const matchingCandidates = filteredChallengeMatches.filter(match => match.candidate && match.candidateRole === (partnerActiveTab === 'researchers' ? 'researcher' : 'student'));

  return (
    <div className="min-w-0 space-y-4 text-left font-sans text-sm [overflow-wrap:anywhere] [&_button]:min-h-11 [&_input]:min-h-11 [&_select]:min-h-11 [&_input]:text-base [&_textarea]:text-base [&_select]:text-base sm:[&_input]:text-sm sm:[&_textarea]:text-sm sm:[&_select]:text-sm dark:[&_.text-ug-teal]:text-teal-300">
      <MatchSearch query={search} onQuery={value => { setSearch(value); setShowAllChallenges(false); }} label={isCandidate ? 'Search challenge matches' : 'Search matched talent'}>
        <label className="sr-only" htmlFor="match-status">Match status</label><select id="match-status" value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setShowAllChallenges(false); }} className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600"><option value="active">All active matches</option>{isCandidate ? <><option value="saved">Saved</option><option value="invited">Invited</option><option value="interested">Proposal sent</option><option value="dismissed">Dismissed</option></> : <><option value="invited">Invited</option><option value="shortlisted">Shortlisted</option><option value="interested">Interested</option></>}</select>
      </MatchSearch>
      <p role="status" className="text-xs text-slate-500">{isCandidate ? filteredChallengeMatches.length : matchingCandidates.length} {isCandidate ? 'challenge' : 'talent'} matches</p>
      
      {/* ----------------- CANDIDATE VIEW (STUDENTS/RESEARCHERS) ----------------- */}
      {isCandidate && (
        <div className="space-y-4">
          {/* Challenge Matcher Explanation Banner */}
          <h2 className="text-lg font-semibold tracking-tight text-ug-navy">Recommended challenges</h2>

          {/* List of matched challenges */}
          <div className={`space-y-3 ${showAllChallenges ? 'max-h-[64rem] overflow-y-auto pr-1' : ''}`}>
            {filteredChallengeMatches.length === 0 ? (
              <MatchEmpty title={challengeMatches.length ? 'No challenges match these filters' : 'No challenge matches yet'} description={challengeMatches.length ? 'Try another search or match status.' : 'Keep your research interests and skills up to date to help partners find you.'} action={challengeMatches.length ? <button type="button" onClick={() => { setSearch(''); setStatusFilter('active'); }} className="min-h-11 px-4 text-sm font-semibold text-ug-teal">Clear filters</button> : <button type="button" onClick={() => navigate('/dashboard/profile')} className="min-h-11 rounded-xl bg-ug-navy px-4 py-2 text-sm font-semibold text-white">Refine profile</button>} />
            ) : (
              <>
                {(showAllChallenges ? filteredChallengeMatches : filteredChallengeMatches.slice(0, 4)).map((match) => {
                  const ch = match.challenge;
                  if (!ch) return null;
                  const isExpanded = expandedMatchId === match.id;
                  const missingSkills = match.missingSkills ?? (ch.required_skills || []).filter(skill => !(match.matchedSkills || []).some(matched => matched.toLowerCase().trim() === skill.toLowerCase().trim()));

                  return (
                    <div 
                      key={match.id}
                      className={`min-w-0 p-4 sm:p-5 border rounded-2xl bg-white transition-colors ${
                        match.status === 'invited' 
                          ? 'border-amber-300 bg-amber-50/10 shadow-amber-100/50' 
                          : 'border-slate-200 hover:border-ug-teal'
                      }`}
                    >
                      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
                        
                        {/* Circular Score & Text details */}
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <MatchScore value={match.totalScore} />
                              <span className="text-[11px] font-semibold text-ug-teal bg-ug-teal/5 px-2.5 py-1 rounded-full tracking-wide">
                                {match.recommendedRole || 'Technical Contributor'}
                              </span>
                              <span className="text-[11px] font-semibold text-gray-400 tracking-wide px-2.5 py-1 bg-gray-100 rounded-full">
                                {ch.category}
                              </span>
                              {match.status === 'invited' && (
                                <span className="text-[11px] font-semibold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full tracking-wide">
                                  Invited by partner
                                </span>
                              )}
                              {match.status === 'saved' && (
                                <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-full tracking-wide">
                                  Saved Challenge
                                </span>
                              )}
                            </div>
                            <h3 className="pt-1 text-base font-semibold leading-snug text-ug-navy">{ch.title}</h3>
                            <p className="text-xs text-slate-500">{ch.partner_company || 'Industry partner'}</p>
                            <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">{ch.summary}</p>
                            {match.matchReasons?.[0] && <p className="pt-1 text-sm leading-relaxed text-slate-600"><span className="font-medium text-ug-navy">Why you match: </span>{match.matchReasons[0]}</p>}
                          </div>
                        </div>

                        {/* Interactive actions */}
                        <div className="flex min-w-0 flex-col gap-3 border-t border-slate-100 pt-3 xl:w-72 xl:shrink-0 xl:border-t-0 xl:pt-0">
                          <div className="text-left lg:text-right">
                            <p className="text-[11px] font-semibold text-gray-400 tracking-wide leading-none mb-1">Collaboration Type</p>
                            <p className="text-xs font-bold text-ug-navy">{ch.collaboration_type}</p>
                          </div>
                          
                          <div className="flex w-full flex-wrap gap-2 lg:justify-end">
                            {match.status !== 'interested' ? (
                              <>
                                <button
                                  onClick={() => handleOpenProposal(match)}
                                  disabled={updatingId !== null}
                                  className="flex-1 rounded-xl bg-ug-navy px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-ug-teal disabled:opacity-50 sm:flex-none"
                                >
                                  Submit Proposal
                                </button>
                                {match.status !== 'saved' && (
                                  <button
                                    onClick={() => handleUpdateStatus(match.id, 'saved', 'Challenge saved to your matches.')}
                                    disabled={updatingId !== null}
                                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-ug-navy hover:border-ug-teal disabled:opacity-50"
                                  >
                                    Save
                                  </button>
                                )}
                                <button
                                  onClick={() => handleUpdateStatus(match.id, 'dismissed', 'Match dismissed.')}
                                  disabled={updatingId !== null}
                                  aria-label={`Dismiss ${ch.title}`}
                                  className="flex min-w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 disabled:opacity-50"
                                  title="Dismiss Match"
                                >
                                  <X size={12} />
                                </button>
                              </>
                            ) : (
                              <div className="flex items-center gap-1.5 px-4 py-2.5 bg-green-50 text-green-700 rounded-xl border border-green-100 text-[11px] font-semibold tracking-wide">
                                <Check size={12} className="stroke-[3]" /> Proposal Sent
                              </div>
                            )}
                          </div>
                        </div>

                      </div>

                      {/* Expand/Collapse Breakdown Controls */}
                       <div className="mt-3 border-t border-gray-100/60 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <button
                          onClick={() => setExpandedMatchId(isExpanded ? null : match.id)}
                          aria-expanded={isExpanded}
                          aria-controls={`challenge-details-${match.id}`}
                          className="flex items-center gap-1.5 text-sm font-semibold text-ug-teal hover:text-ug-navy"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp size={12} /> Hide details
                            </>
                          ) : (
                            <>
                              <ChevronDown size={12} /> View details
                            </>
                          )}
                        </button>
                        
                         <div className="flex flex-wrap gap-x-3 gap-y-2 text-xs text-slate-500">
                          <div className="flex items-center gap-1">
                            <DollarSign size={11} className="text-ug-teal" /> Budget: <span className="text-ug-navy">{ch.budget_range || 'N/A'}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar size={11} className="text-ug-teal" /> Deadline: <span className="text-ug-navy">{ch.deadline || 'N/A'}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <MapPin size={11} className="text-ug-teal" /> Location: <span className="text-ug-navy">{ch.location || 'Not specified'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Expanded Section: Skills matrix & explanation */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            id={`challenge-details-${match.id}`}
                            tabIndex={0}
                            role="region"
                            aria-label={`Match details for ${ch.title}`}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: reducedMotion ? 0 : 0.25 }}
                            className="max-h-[36rem] overflow-y-auto mt-4 space-y-4 border-t border-slate-100 pt-4"
                          >
                            {/* Skills alignment matrix */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="space-y-1.5">
                                <span className="text-[11px] font-semibold text-emerald-700 tracking-wide bg-emerald-50 px-2 py-0.5 rounded-full">Matched Capabilities</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {match.matchedSkills && match.matchedSkills.length > 0 ? (
                                    match.matchedSkills.map((sk, idx) => (
                                      <span key={idx} className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 flex items-center gap-1 capitalize">
                                        <Check size={10} className="text-emerald-600 stroke-[3]" /> {sk}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-[11px] text-gray-400 font-medium">No specialized required skills matched.</span>
                                  )}
                                </div>
                              </div>
                              <div className="space-y-1.5">
                                <span className="text-[11px] font-semibold text-gray-500 tracking-wide bg-gray-100 px-2 py-0.5 rounded-full">Outstanding Capabilities</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {missingSkills.length > 0 ? (
                                    missingSkills.map((sk, idx) => (
                                      <span key={idx} className="text-[11px] font-bold text-gray-500 bg-gray-50 px-2.5 py-1 rounded-xl border border-gray-100 flex items-center gap-1 capitalize">
                                        <Info size={10} className="text-gray-400" /> {sk}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-[11px] text-gray-400 font-medium">No outstanding required skills.</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Match reasoning lists */}
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                              <h5 className="text-[11px] font-semibold text-ug-navy tracking-wide flex items-center gap-1">
                                <Sparkles size={11} className="stroke-[2.5]" /> Why you match
                              </h5>
                              <ul className="space-y-1.5 text-sm text-slate-600">
                                {match.matchReasons && match.matchReasons.map((reason, idx) => (
                                  <li key={idx} className="flex items-start gap-2">
                                    <span className="text-ug-teal mt-1 shrink-0">•</span>
                                    <span>{reason}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Weighting score breakdown */}
                            <div className="space-y-2">
                              <h5 className="text-[11px] font-semibold text-gray-400 tracking-wide">Score breakdown</h5>
                              <ScoreBreakdown match={match} />
                            </div>

                            {/* Challenge Full Description */}
                            <div className="space-y-1.5 p-4 bg-slate-50 rounded-xl border border-slate-200 text-sm text-slate-600 leading-relaxed">
                              <span className="text-[11px] font-semibold text-ug-navy tracking-wide block mb-1">Full description</span>
                              <p className="whitespace-pre-line">{ch.description}</p>
                            </div>

                          </motion.div>
                        )}
                      </AnimatePresence>

                    </div>
                  );
                })}

                {filteredChallengeMatches.length > 4 && (
                  <button
                    onClick={() => setShowAllChallenges(value => !value)}
                    className="w-full py-3.5 border-2 border-dashed border-gray-100 rounded-2xl text-[11px] font-semibold text-gray-400 tracking-wide hover:border-ug-teal hover:text-ug-teal transition-all"
                  >
                    {showAllChallenges ? 'Show fewer challenges' : `View all ${filteredChallengeMatches.length} challenges`}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ----------------- PARTNER / INDUSTRY VIEW (CHALLENGE TALENT FINDER) ----------------- */}
      {!isCandidate && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="max-w-md space-y-1">
              <h2 className="text-lg font-semibold tracking-tight text-ug-navy">Challenge talent finder</h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                Discover academic talent matched to your active challenges.
              </p>
            </div>
            <button type="button" onClick={() => { if (isCreateChallengeOpen) onCloseCreateChallenge?.(); setIsCreateChallengeOpen(value => !value); }} aria-expanded={isCreateChallengeOpen} className="min-h-11 shrink-0 rounded-xl bg-ug-navy px-4 py-2 text-sm font-semibold text-white hover:bg-ug-teal">{isCreateChallengeOpen ? 'Close challenge form' : 'Post a challenge'}</button>
          </div>

          {/* Expandable Challenge Creator Form */}
          <AnimatePresence>
            {isCreateChallengeOpen && (
              <motion.div
                ref={formRef}
                initial={{ opacity: 0, y: -15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="bg-white border border-gray-100 rounded-2xl p-4 sm:p-5 shadow-md space-y-5"
              >
                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2.5 bg-ug-teal/10 rounded-xl text-ug-teal">
                      <Briefcase size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-ug-navy text-sm sm:text-base tracking-tight">Post a Challenge</h3>
                      <p className="text-[11px] text-gray-500 font-medium">Describe your technical needs to match with university researchers</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      setIsCreateChallengeOpen(false);
                      onCloseCreateChallenge?.();
                    }} 
                    className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition"
                    title="Close Form"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handlePostChallenge} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-ug-navy tracking-wide">Challenge Title</label>
                      <input
                        aria-label="Challenge title"
                        type="text"
                        placeholder="e.g. Rapid Biosensor for Malaria Antigen Detection"
                        value={newChallengeTitle}
                        onChange={(e) => setNewChallengeTitle(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs font-bold text-ug-navy focus:outline-none focus:border-ug-teal"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-ug-navy tracking-wide">Challenge Category</label>
                      <select
                        aria-label="Challenge category"
                        value={newChallengeCat}
                        onChange={(e) => setNewChallengeCat(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs font-bold text-ug-navy focus:outline-none focus:border-ug-teal"
                      >
                        <option value="Diagnostics">Diagnostics</option>
                        <option value="Pharmaceutical">Pharmaceutical</option>
                        <option value="Vaccines">Vaccines</option>
                        <option value="Other">Other Medical Innovation</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold text-ug-navy tracking-wide">Brief Summary</label>
                    <input
                      aria-label="Brief summary"
                      type="text"
                      placeholder="A short one-sentence overview explaining the key requirement."
                      value={newChallengeSummary}
                      onChange={(e) => setNewChallengeSummary(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs font-bold text-ug-navy focus:outline-none focus:border-ug-teal"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold text-ug-navy tracking-wide">Scope & Challenge Description</label>
                    <textarea
                      aria-label="Scope and challenge description"
                      rows={4}
                      placeholder="Provide full technical parameters, testing milestones, laboratory constraints, and commercial alignment requirements."
                      value={newChallengeDesc}
                      onChange={(e) => setNewChallengeDesc(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl p-4 text-xs font-medium text-gray-700 leading-relaxed focus:outline-none focus:border-ug-teal"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-ug-navy tracking-wide">Required Skills (Comma-separated)</label>
                      <input
                        aria-label="Required skills"
                        type="text"
                        placeholder="e.g. Assay design, PCR, diagnostics, microfluidics"
                        value={newChallengeSkills}
                        onChange={(e) => setNewChallengeSkills(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs font-bold text-ug-navy focus:outline-none focus:border-ug-teal"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-ug-navy tracking-wide">Collaboration Type</label>
                      <select
                        aria-label="Collaboration type"
                        value={newChallengeCollab}
                        onChange={(e) => setNewChallengeCollab(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs font-bold text-ug-navy focus:outline-none focus:border-ug-teal"
                      >
                        <option value="Joint R&D">Joint R&D Pipeline</option>
                        <option value="Licensing">Technology Licensing</option>
                        <option value="Consultancy">Specialist Consultancy</option>
                        <option value="Student Internship">Student Research Assistantship</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-ug-navy tracking-wide">Funding / Budget Range</label>
                      <input
                        aria-label="Funding or budget range"
                        type="text"
                        placeholder="e.g. GH₵ 30,000 - 60,000"
                        value={newChallengeBudget}
                        onChange={(e) => setNewChallengeBudget(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs font-bold text-ug-navy focus:outline-none focus:border-ug-teal"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-ug-navy tracking-wide">Submission Deadline</label>
                      <input
                        aria-label="Submission deadline"
                        type="date"
                        value={newChallengeDeadline}
                        onChange={(e) => setNewChallengeDeadline(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs font-bold text-ug-navy focus:outline-none focus:border-ug-teal"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-ug-navy tracking-wide">Regulatory Market Fit / Location</label>
                      <input
                        aria-label="Location"
                        type="text"
                        placeholder="e.g. Accra, Ghana"
                        value={newChallengeLocation}
                        onChange={(e) => setNewChallengeLocation(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs font-bold text-ug-navy focus:outline-none focus:border-ug-teal"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 border-t border-gray-100 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreateChallengeOpen(false);
                        onCloseCreateChallenge?.();
                      }}
                      className="w-full sm:w-auto px-5 py-3 sm:py-2.5 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl text-[11px] font-semibold tracking-wide text-gray-700 transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isPostingChallenge}
                      className="w-full sm:w-auto px-6 py-3 sm:py-2.5 bg-ug-navy hover:bg-ug-teal text-white rounded-xl text-[11px] font-semibold tracking-wide transition flex items-center justify-center gap-1.5 shadow-md disabled:bg-gray-100 disabled:text-gray-400"
                    >
                      {isPostingChallenge ? <Loader2 className="animate-spin" size={12} /> : null}
                      Post Challenge
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Challenge Selector */}
          <div className="p-4 bg-white border border-gray-100 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 flex-1">
              <label htmlFor="talent-challenge" className="block text-sm font-medium text-ug-navy">Challenge</label>
              <select
                id="talent-challenge"
                value={selectedChallengeId}
                onChange={(e) => { setSelectedChallengeId(e.target.value); setShowAllChallenges(false); }}
                className="w-full max-w-md bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs font-bold text-ug-navy focus:outline-none focus:border-ug-teal"
              >
                {partnerChallenges.length === 0 ? (
                  <option value="none">You have no posted challenges yet.</option>
                ) : (
                  <>
                    <option value="all">Analyze All Active Challenges</option>
                    {partnerChallenges.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.category})
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                onClick={() => setPartnerActiveTab('researchers')}
                aria-pressed={partnerActiveTab === 'researchers'}
                className={`px-4 py-2 rounded-lg text-[11px] font-semibold tracking-wide transition-all ${
                  partnerActiveTab === 'researchers'
                    ? 'bg-ug-navy text-white shadow-md'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                Researchers
              </button>
              <button
                onClick={() => setPartnerActiveTab('students')}
                aria-pressed={partnerActiveTab === 'students'}
                className={`px-4 py-2 rounded-lg text-[11px] font-semibold tracking-wide transition-all ${
                  partnerActiveTab === 'students'
                    ? 'bg-ug-navy text-white shadow-md'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                Students
              </button>
            </div>
          </div>

          {/* Matches lists */}
          <div className={`space-y-3 ${showAllChallenges ? 'max-h-[64rem] overflow-y-auto pr-1' : ''}`}>
            {partnerChallenges.length === 0 ? (
              <div className="py-10 text-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100 p-8">
                <Users size={32} className="text-gray-300 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-ug-navy mb-1.5">Post your first challenge</h4>
                <p className="text-[11px] font-medium text-gray-400 max-w-sm mx-auto leading-relaxed mb-4">
                  Once posted, we scan university profiles to map researchers and students to it.
                </p>
                <button
                  onClick={() => setIsCreateChallengeOpen(true)}
                  className="px-5 py-2.5 bg-ug-navy hover:bg-ug-teal text-white rounded-xl text-[11px] font-semibold tracking-wide transition shadow-md"
                >
                  Post a Challenge
                </button>
              </div>
            ) : (
              <>
                {(() => {
                  const filteredMatches = matchingCandidates;

                  if (filteredMatches.length === 0) {
                    return (
                      <div className="py-10 text-center bg-slate-50 rounded-2xl border border-slate-200 p-6">
                        <AlertCircle size={24} className="text-gray-300 mx-auto mb-2" />
                        <h4 className="text-xs font-bold text-ug-navy">No {partnerActiveTab === 'researchers' ? 'Researchers' : 'Students'} mapped for this challenge.</h4>
                        <p className="text-[11px] font-medium text-gray-400 mt-1">Try broadening the required skills or category parameters.</p>
                      </div>
                    );
                  }

                  return filteredMatches.slice(0, showAllChallenges ? filteredMatches.length : 4).map(match => {
                    const cand = match.candidate;
                    if (!cand) return null;
                    const isExpanded = expandedMatchId === match.id;

                    return (
                      <div 
                        key={match.id}
                         className="min-w-0 p-4 sm:p-5 bg-white border border-slate-200 rounded-2xl hover:border-ug-teal transition-colors space-y-3"
                      >
                         <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                          
                          {/* Profile Details */}
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg shadow-sm border border-gray-100 overflow-hidden bg-ug-navy shrink-0 relative">
                              {cand.avatar_url ? (
                                <ImageWithFallback src={cand.avatar_url} className="w-full h-full object-cover" alt="" />
                              ) : (
                                <UserIcon className="w-full h-full p-3.5 text-white/20" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <MatchScore value={match.totalScore} />
                                <span className="text-[11px] font-semibold text-gray-400 tracking-wide">
                                  {match.recommendedRole || 'Technical Assistant'}
                                </span>
                              </div>
                              <h3 className="mt-1 break-words text-base font-semibold text-ug-navy">{cand.name}</h3>
                              <p className="text-[11px] text-gray-400 font-medium tracking-wide">{cand.department || 'Biomedical Directorate'}</p>
                            </div>
                          </div>

                          {/* Dynamic actions for partner */}
                          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:max-w-md sm:justify-end">
                            
                            {match.status === 'invited' ? (
                              <div className="flex items-center gap-1 px-3 py-2 bg-amber-50 text-amber-700 border border-amber-100 rounded-xl text-[11px] font-semibold tracking-wide">
                                <CheckCircle size={11} /> Invite Sent
                              </div>
                            ) : (
                              <button
                                onClick={() => handleUpdateStatus(match.id, 'invited', 'Candidate invited to apply for challenge.')}
                                disabled={updatingId !== null}
                                className="bg-ug-navy text-white hover:bg-ug-teal px-3.5 py-2 rounded-lg text-[11px] font-semibold tracking-wide transition"
                              >
                                Invite To Apply
                              </button>
                            )}

                            {match.status === 'shortlisted' ? (
                              <div className="flex items-center gap-1 px-3 py-2 bg-purple-50 text-purple-700 border border-purple-100 rounded-xl text-[11px] font-semibold tracking-wide">
                                <Bookmark size={11} /> Shortlisted
                              </div>
                            ) : (
                              <button
                                onClick={() => handleUpdateStatus(match.id, 'shortlisted', 'Candidate added to shortlist.')}
                                disabled={updatingId !== null}
                                className="bg-white border border-gray-200 text-ug-navy hover:text-ug-teal hover:border-ug-teal px-3 py-2 rounded-lg text-[11px] font-semibold tracking-wide transition"
                              >
                                Shortlist
                              </button>
                            )}

                            <button
                              onClick={() => handleOpenChat(match)}
                              disabled={updatingId !== null}
                              className="bg-white border border-gray-200 text-ug-navy hover:text-ug-teal hover:border-ug-teal px-3 py-2 rounded-lg text-[11px] font-semibold tracking-wide transition flex items-center gap-1"
                            >
                              <MessageSquare size={12} /> Chat
                            </button>

                          </div>

                        </div>

                        {/* Expandable score weighting */}
                        <div className="border-t border-gray-50 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <button
                            onClick={() => setExpandedMatchId(isExpanded ? null : match.id)}
                            aria-expanded={isExpanded}
                            aria-controls={`talent-details-${match.id}`}
                            className="flex items-center gap-1 text-sm font-semibold text-ug-teal hover:text-ug-navy"
                          >
                            {isExpanded ? <><ChevronUp size={12} /> Hide breakdown</> : <><ChevronDown size={12} /> View breakdown</>}
                          </button>
                          
                          <div className="flex flex-wrap gap-1.5">
                            {cand.skills?.slice(0, 3).map((sk, idx) => (
                              <span key={idx} className="text-[11px] font-bold text-gray-400 px-2 py-0.5 bg-gray-50 rounded-lg capitalize border border-gray-100">
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              id={`talent-details-${match.id}`}
                              tabIndex={0}
                              role="region"
                              aria-label={`Match details for ${cand.name}`}
                              transition={{ duration: reducedMotion ? 0 : 0.25 }}
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="max-h-[36rem] overflow-y-auto space-y-4 pt-3 border-t border-slate-100"
                            >
                              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-sm text-slate-600 space-y-1">
                                <span className="text-[11px] font-semibold text-ug-navy tracking-wide block mb-1">Academic Profile Highlight</span>
                                <p>{cand.bio || 'No profile summary provided.'}</p>
                              </div>

                              <div className="space-y-2">
                                <h5 className="text-[11px] font-semibold text-gray-400 tracking-wide">Score breakdown</h5>
                                <ScoreBreakdown match={match} />
                              </div>

                              {/* Reasoning */}
                              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-sm text-slate-600 space-y-1.5">
                                <span className="text-sm font-semibold text-ug-navy block mb-1">Why they match</span>
                                <ul className="space-y-1 list-disc list-inside">
                                  {match.matchReasons?.map((r, idx) => (
                                    <li key={idx}>{r}</li>
                                  ))}
                                </ul>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                      </div>
                    );
                  });
                })()}
                {matchingCandidates.length > 4 && <button type="button" onClick={() => setShowAllChallenges(value => !value)} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-ug-teal">{showAllChallenges ? 'Show fewer candidates' : `View all ${matchingCandidates.length} candidates`}</button>}
              </>
            )}
          </div>
        </div>
      )}

      {isProposalModalOpen && selectedMatch && <ProposalDialog title="Submit challenge proposal" recipient={selectedMatch.challenge?.partner_company || 'Industry partner'} subject={proposalSubject} message={proposalText} onSubject={setProposalSubject} onMessage={setProposalText} onSubmit={() => void handleSubmitProposal()} onClose={() => setIsProposalModalOpen(false)} pending={isSubmittingProposal} error={proposalError} />}

    </div>
  );
};
