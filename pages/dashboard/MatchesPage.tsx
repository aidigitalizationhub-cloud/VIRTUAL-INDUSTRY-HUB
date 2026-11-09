import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Globe,
  Loader2,
  MessageSquare,
  Rocket,
  Sparkles,
  Target,
  User as UserIcon,
  Users,
  Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ImageWithFallback from '../../components/ImageWithFallback';
import { IndustryChallengesMatcher } from '../../components/IndustryChallengesMatcher';
import { useToast } from '../../contexts/ToastContext';
import { supabase } from '../../lib/supabase';
import { AIProfileService } from '../../services/aiProfileService';
import { EmbeddingService } from '../../services/embeddingService';
import { MatchingService } from '../../services/matchingService';
import { StorageService } from '../../services/storageService';
import { AIProfile, ProjectStatus, User, UserRole } from '../../types';
import { MatchEmpty, MatchLoading, MatchScore, MatchSearch, ProposalDialog } from '../../components/matches/MatchUi';
import { messagesWorkspacePath } from '../../lib/workspaceLinks';

export const MatchesPage = ({ 
  user, 
  setActiveTab, 
  setLocalInitialThreadId,
  onProfileUpdate,
  autoOpenCreateChallenge,
  onCloseCreateChallenge
}: { 
  user: User | null; 
  setActiveTab?: (tab: 'overview' | 'matches' | 'messages' | 'profile') => void; 
  setLocalInitialThreadId?: (id: string | null) => void; 
  onProfileUpdate?: () => void;
  autoOpenCreateChallenge?: boolean;
  onCloseCreateChallenge?: () => void;
}) => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [activeTabSub, setActiveTabSub] = useState<'challenges' | 'traditional'>('challenges');

  useEffect(() => {
    if (autoOpenCreateChallenge) {
      setActiveTabSub('challenges');
    }
  }, [autoOpenCreateChallenge]);

  const [profileMatches, setProfileMatches] = useState<any[]>([]);
  const [projectMatches, setProjectMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRerunning, setIsRerunning] = useState(false);
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [showAllProfiles, setShowAllProfiles] = useState(false);
  const [search, setSearch] = useState('');
  const [loadError, setLoadError] = useState('');
  const [proposalError, setProposalError] = useState('');
  const [hasMatchProfile, setHasMatchProfile] = useState(Boolean(user?.embedding));
  const matchSequence = useRef(0);

  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);
  const [proposalType, setProposalType] = useState<'collab' | 'interest'>('collab');
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const [subject, setSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [myProjects, setMyProjects] = useState<any[]>([]);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [customProjectTitle, setCustomProjectTitle] = useState('');
  const [isSending, setIsSending] = useState(false);
  const lastTemplate = useRef({ subject: '', body: '' });

  const applyTemplate = (template: { subject: string; body: string }, replace = false) => {
    const previous = lastTemplate.current;
    setSubject(value => replace || value === previous.subject ? template.subject : value);
    setMessageBody(value => replace || value === previous.body ? template.body : value);
    lastTemplate.current = template;
  };

  useEffect(() => {
    if (user?.id) {
      StorageService.getMyProjects(user.id).then(data => {
        setMyProjects(data || []);
        if (data && data.length > 0) {
          setSelectedProject(data[0]);
        }
      }).catch(err => console.warn("Failed to load own projects for proposals:", err));
    }
  }, [user?.id]);

  const generateProposalTemplate = (
    type: 'collab' | 'interest',
    recipient: any,
    sender: User | null,
    proj: any
  ) => {
    const senderName = sender?.name || 'Researcher';
    const senderDept = sender?.department || 'Biomedical & Engineering Science';
    const recipientName = recipient?.name || recipient?.owner_name || 'Ecosystem Partner';
    const projTitle = proj?.title || proj?.project_name || 'Collaborative Research Initiative';
    const researchArea = proj?.research_area || recipient?.research_area || 'Diagnostics Tools & Systems';

    if (type === 'collab') {
      return {
        subject: `Academic Collaboration Proposal: "${projTitle}"`,
        body: `Dear ${recipientName},

My name is ${senderName} from the ${senderDept} at the University of Ghana. I am reaching out to explore a potential collaboration on your active project, "${projTitle}".

Based on our AI Profile recommendations, our technical competencies in ${researchArea} strongly align with your project's roadmap.

Potential Areas of Exchange:
- Co-validation of laboratory datasets / pilot design
- Sharing specialized equipment or analytical resources
- Research assistantships or co-authorship pipelines

Let's set up a quick 10-minute sync at the department or via video call to exchange ideas.`
      };
    } else {
      return {
        subject: `Expression of Interest: "${projTitle}"`,
        body: `Dear ${recipientName},

My name is ${senderName} from the ${senderDept} at the University of Ghana. I recently reviewed your project, "${projTitle}" on the University of Ghana Virtual Industry Hub, and wanted to express our strong interest in exploring potential collaboration.

Based on our research activities, our expertise in ${researchArea} aligns highly with the goals of this project. We believe there is significant potential for tech transfer, funding support, or technical integration.

I would appreciate the chance to discuss how we might work together on this initiative.

Best regards,
${senderName}`
      };
    }
  };

  const handleExpressInterestClick = (project: any) => {
    setProposalError('');
    setProposalType('interest');
    setSelectedMatch(project);
    const template = generateProposalTemplate('interest', project, user, project);
    applyTemplate(template, true);
    setIsProposalModalOpen(true);
  };

  const handleInitiateCollaborationClick = (profile: any) => {
    setProposalError('');
    setCustomProjectTitle('');
    setProposalType('collab');
    setSelectedMatch(profile);
    const defaultProj = myProjects.length > 0 ? myProjects[0] : { title: 'Collaborative Research Initiative', research_area: profile.research_area || 'Diagnostics Tools & Systems' };
    setSelectedProject(myProjects.length > 0 ? myProjects[0] : null);
    const template = generateProposalTemplate('collab', profile, user, defaultProj);
    applyTemplate(template, true);
    setIsProposalModalOpen(true);
  };

  const handleProjectChangeInModal = (projId: string) => {
    if (projId === 'custom') {
      setSelectedProject(null);
      const customProj = { title: customProjectTitle || 'Collaborative Research Initiative', research_area: selectedMatch?.research_area || 'Diagnostics Tools & Systems' };
      const template = generateProposalTemplate(proposalType, selectedMatch, user, customProj);
      applyTemplate(template);
    } else {
      const proj = myProjects.find(p => p.id === projId);
      setSelectedProject(proj);
      const template = generateProposalTemplate(proposalType, selectedMatch, user, proj);
      applyTemplate(template);
    }
  };

  const handleCustomTitleChange = (title: string) => {
    setCustomProjectTitle(title);
    const customProj = { title: title || 'Collaborative Research Initiative', research_area: selectedMatch?.research_area || 'Diagnostics Tools & Systems' };
    const template = generateProposalTemplate(proposalType, selectedMatch, user, customProj);
    applyTemplate(template);
  };

  const handleSendProposal = async () => {
    if (isSending || !subject.trim() || !messageBody.trim()) return;
    if (!user) {
      showToast("Authentication Required: Please sign in to send messages.", "error");
      return;
    }
    setIsSending(true);
    setProposalError('');
    try {
      const tag = proposalType === 'collab' ? '[COLLABORATION_PROPOSAL]' : '[EXPRESSION_OF_INTEREST]';
      const fullText = `${tag}\n\nSubject: ${subject}\n\n${messageBody}`;
      
      const projectId = proposalType === 'interest' 
        ? selectedMatch?.id 
        : (selectedProject?.id || null);
        
      let recipientId = proposalType === 'interest'
        ? selectedMatch?.owner_id
        : selectedMatch?.id;

      if (!recipientId && proposalType === 'interest' && selectedMatch?.id) {
        // Fallback: Fetch project owner_id directly from Supabase if missing from match vectors
        const { data: projData } = await supabase
          .from('projects')
          .select('owner_id')
          .eq('id', selectedMatch.id)
          .maybeSingle();
        if (projData?.owner_id) {
          recipientId = projData.owner_id;
        }
      }

      if (!recipientId) {
        throw new Error("Recipient Error: No target identification found.");
      }

      await StorageService.submitEOI(
        projectId,
        user.name,
        fullText,
        recipientId,
        'requests'
      );

      showToast("Proposal sent successfully!", "success");
      setIsProposalModalOpen(false);
    } catch (err: any) {
      setProposalError(err.message || 'Proposal could not be sent. Your message has been kept.');
      showToast(err.message || "Failed to send proposal.", "error");
    } finally {
      setIsSending(false);
    }
  };

  const fetchMatches = useCallback(async (updated?: User) => {
    const sequence = ++matchSequence.current;
    setLoading(true);
    setLoadError('');
    setIsProcessing(false);
    try {
      let profile = updated || user;
      if (!profile?.embedding && profile?.semantic_summary) profile = await StorageService.getCurrentProfile() || profile;
      if (sequence !== matchSequence.current) return;
      setHasMatchProfile(Boolean(profile?.embedding?.length));
      if (!profile?.id || !profile.embedding?.length) { setProfileMatches([]); setProjectMatches([]); return; }
      // Safety: Ensure embedding is 768 before sending to Postgres
      let currentEmbedding = profile.embedding;
      if (currentEmbedding.length !== 768) {
        currentEmbedding = currentEmbedding.slice(0, 768);
        if (currentEmbedding.length < 768) {
           currentEmbedding = [...currentEmbedding, ...new Array(768 - currentEmbedding.length).fill(0)];
        }
      }
      
      const { profiles, projects } = await StorageService.getMatches(profile.id, currentEmbedding, { throwOnError: true });
      if (sequence !== matchSequence.current) return;
      
      if (profiles.length === 0 && projects.length === 0) {
        setProfileMatches([]);
        setProjectMatches([]);
        setLoading(false);
        return;
      }

      // 1. INSTANT INITIAL DISPLAY (<50ms): Map vector similarity scores directly.
      // Real scores only - never fabricate a score or rationale when data is missing.
      const initialProfiles = profiles.map((p: any) => ({
        ...p,
        ai_score: (typeof p.similarity === 'number' && p.similarity > 0)
          ? Math.round(p.similarity * 100)
          : undefined,
        ai_reasoning: p.ai_reasoning || '',
        ai_label: p.ai_label || ''
      }));

      const initialProjects = projects.map((p: any) => ({
        ...p,
        ai_score: (typeof p.similarity === 'number' && p.similarity > 0)
          ? Math.round(p.similarity * 100)
          : undefined,
        ai_reasoning: p.ai_reasoning || '',
        ai_label: p.ai_label || ''
      }));

      setProfileMatches(initialProfiles);
      setProjectMatches(initialProjects);
      
      // Unblock UI immediately so tab loads instantly
      setLoading(false);

      // 2. BACKGROUND AI RE-RANKING: Asynchronously refine scores with cached or background Gemini ranking
      if (profile.ai_profile) {
        setIsProcessing(true);
        (async () => {
          const [rankedProfiles, rankedProjects] = await Promise.all([
            MatchingService.rankMatches(profile.ai_profile!, profiles), MatchingService.rankMatches(profile.ai_profile!, projects),
          ]);
          if (sequence !== matchSequence.current) return;
          if (rankedProfiles && rankedProfiles.length > 0) setProfileMatches(rankedProfiles);
          if (rankedProjects && rankedProjects.length > 0) setProjectMatches(rankedProjects);
        })().catch((rankError) => {
          console.warn("Background AI Ranking silent fallback:", rankError);
        }).finally(() => {
          if (sequence === matchSequence.current) setIsProcessing(false);
        });
      }
    } catch (error) {
      if (sequence !== matchSequence.current) return;
      console.error("Failed to fetch matches:", error);
      setLoadError('Your project and people matches could not be loaded. Please try again.');
      setIsProcessing(false);
    } finally { if (sequence === matchSequence.current) setLoading(false); }
  }, [user]);

  const handleRerunMatching = async () => {
    if (!user?.id) {
      showToast("Authentication required to rerun matching.", "error");
      return;
    }
    
    setIsRerunning(true);
    MatchingService.clearCache(); // Wipe match cache for fresh rerun
    showToast("Updating your matches...", "info");
    
    try {
      let freshProfile: AIProfile;
      const answers = user.answers || {};
      const userType = user.user_type || (user.role === UserRole.Student || user.role === UserRole.Researcher ? 'individual' : 'entity');
      
      if (userType === 'entity') {
        freshProfile = await AIProfileService.processEntityProfile(answers);
      } else {
        const cvText = user.semantic_summary || user.bio || user.ai_profile?.semantic_summary || user.ai_profile?.summary || "";
        freshProfile = await AIProfileService.processProfile(cvText, {
          ...answers,
          role: user.role,
          user_name: user.name
        });
      }
      
      // Generate Embedding for matching
      let embedding: number[] | null | undefined;
      try {
        if (freshProfile.embedding_text) {
          embedding = await EmbeddingService.getEmbedding(freshProfile.embedding_text);
        } else if (freshProfile.semantic_summary) {
          embedding = await EmbeddingService.getEmbedding(freshProfile.semantic_summary);
        }
      } catch (err: any) {
        console.error("Embedding generation failed during rerun:", err);
      }

      // Save to Database
      await StorageService.updateProfile({
        id: user.id,
        ai_profile: freshProfile,
        bio: freshProfile.semantic_summary || user.bio,
        ...(embedding ? { embedding } : {}),
        semantic_summary: freshProfile.semantic_summary || user.semantic_summary
      });
      
      showToast("Matches updated successfully!", "success");
      
      // If we have parent profile refresh, invoke it
      if (onProfileUpdate) {
        await onProfileUpdate();
      }
      
      // Trigger fetch matches immediately
      await fetchMatches({ ...user, ai_profile: freshProfile, ...(embedding ? { embedding } : {}) });
    } catch (error: any) {
      console.error("Failed to rerun matching:", error);
      showToast(error.message || "Ecosystem re-index failed. Please try again.", "error");
    } finally {
      setIsRerunning(false);
    }
  };

  useEffect(() => { void fetchMatches(); return () => { matchSequence.current += 1; }; }, [fetchMatches]);

  const matchesSearch = (item: any) => [item.title, item.name, item.research_area, item.role, item.ai_reasoning, item.description, item.semantic_summary].filter(Boolean).join(' ').toLowerCase().includes(search.trim().toLowerCase());
  const visibleProjects = projectMatches.filter(matchesSearch);
  const visibleProfiles = profileMatches.filter(matchesSearch);

  return (
    <div className="min-w-0 space-y-4 font-sans text-sm [overflow-wrap:anywhere] [&_button]:min-h-11 dark:[&_.text-ug-teal]:text-teal-300">
      <header className="border-b border-slate-200/80 pb-5">
        <p className="text-xs font-medium text-ug-teal">Discovery workspace</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ug-navy md:text-3xl">Find your next match</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">Explore research challenges, projects, and people aligned with your profile.</p>
      </header>
      
      {/* Sub-navigation tabs */}
      <div role="group" aria-label="Match categories" className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 sm:inline-flex sm:w-auto">
        <button
          type="button"
          onClick={() => setActiveTabSub('challenges')}
          aria-pressed={activeTabSub === 'challenges'}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:min-w-36 sm:text-sm ${
            activeTabSub === 'challenges'
              ? 'bg-white text-ug-navy shadow-sm'
              : 'text-slate-600 hover:text-ug-navy'
          }`}
        >
          <Sparkles size={14} className={activeTabSub === 'challenges' ? 'text-ug-teal' : ''} />
          Challenges
        </button>
        <button
          type="button"
          onClick={() => setActiveTabSub('traditional')}
          aria-pressed={activeTabSub === 'traditional'}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:min-w-36 sm:text-sm ${
            activeTabSub === 'traditional'
              ? 'bg-white text-ug-navy shadow-sm'
              : 'text-slate-600 hover:text-ug-navy'
          }`}
        >
          <Target size={14} />
          Projects & People
        </button>
      </div>

      <div hidden={activeTabSub !== 'challenges'}>
        <IndustryChallengesMatcher 
          user={user} 
          setActiveTab={setActiveTab} 
          setLocalInitialThreadId={setLocalInitialThreadId} 
          autoOpenCreateChallenge={autoOpenCreateChallenge}
          onCloseCreateChallenge={onCloseCreateChallenge}
        />
      </div>
      <div hidden={activeTabSub !== 'traditional'} className="space-y-4">
          <MatchSearch query={search} onQuery={value => { setSearch(value); setShowAllProjects(false); setShowAllProfiles(false); }} label="Search projects and people">
            <button type="button" onClick={() => navigate('/dashboard/profile')} className="min-h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600">Refine profile</button>
          </MatchSearch>
          {loading ? <MatchLoading /> : loadError ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><p>{loadError}</p><button type="button" onClick={() => void fetchMatches()} className="mt-2 min-h-11 font-semibold underline">Retry matches</button></div> : !hasMatchProfile ? <MatchEmpty title="Complete your matching profile" description="Add your research background and interests to get personalised project and people recommendations." action={<button type="button" onClick={() => navigate('/dashboard/profile')} className="min-h-11 rounded-xl bg-ug-navy px-4 py-2 text-sm font-semibold text-white">Update profile</button>} /> : <>
          {isProcessing && <p role="status" className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" aria-hidden="true" />Refining recommendations. You can explore the current matches.</p>}
          <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
           <section aria-label="Project matches" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
         <div className="mb-5 flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
           <div><h2 className="text-lg font-semibold tracking-tight text-ug-navy">Project matches</h2><p className="mt-1 text-xs text-slate-500">Projects where your profile may create value.</p></div>

          {/* Controls: Rerun Matching and Status */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => void handleRerunMatching()}
              disabled={isRerunning || isProcessing}
              className={`group flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all duration-300 ${
                isRerunning
                  ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-white border-ug-teal text-ug-teal hover:bg-ug-teal hover:text-white active:scale-95 cursor-pointer'
              }`}
            >
              {isRerunning ? (
                <>
                  <Loader2 size={13} className="animate-spin text-gray-400" />
                  Rerunning...
                </>
              ) : (
                <>
                  <Zap size={13} className="fill-current text-ug-teal group-hover:text-white transition-colors duration-200" />
                  Refresh matches
                </>
              )}
            </button>
            {(isProcessing || isRerunning) && (
              <div className="flex items-center gap-2 bg-ug-teal/5 border border-ug-teal/20 px-3 py-2 rounded-full">
                <span className="w-2 h-2 bg-ug-teal rounded-full animate-pulse"></span>
              </div>
            )}
          </div>
        </div>



        <div className={`space-y-3 ${showAllProjects ? 'max-h-[48rem] overflow-y-auto pr-1' : ''}`}>
          {(showAllProjects ? visibleProjects : visibleProjects.slice(0, 4)).map((proj) => (
             <article key={proj.id} className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-ug-teal">
              <div className="flex items-start gap-3">
                  <div className="hidden h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-50 text-ug-navy sm:flex">
                  {proj.image_url && proj.image_url.trim() !== '' ?
                    <ImageWithFallback src={proj.image_url.split('|')[0]} fallbackSrc="" className="w-full h-full object-cover" alt="" /> :
                    <Globe size={20} />
                  }
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="min-w-0 text-base font-semibold leading-snug text-ug-navy">{proj.title}</h3>
                    <MatchScore value={proj.ai_score} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                     {proj.research_area && <span className="text-xs font-medium text-slate-500">{proj.research_area}</span>}
                     <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                      proj.status === ProjectStatus.Concept ? 'bg-gray-50 text-gray-600 border-gray-100' :
                      proj.status === ProjectStatus.ProofOfConcept ? 'bg-blue-50 text-blue-700 border-blue-100' :
                      proj.status === ProjectStatus.Prototype ? 'bg-purple-50 text-purple-700 border-purple-100' :
                      proj.status === ProjectStatus.Validation ? 'bg-orange-50 text-orange-700 border-orange-100' :
                      proj.status === ProjectStatus.Commercialization ? 'bg-teal-50 text-teal-700 border-teal-100' :
                      proj.status === ProjectStatus.MarketReady ? 'bg-green-50 text-green-700 border-green-100' :
                      'bg-gray-50 text-gray-600 border-gray-100'
                    }`}>
                      {proj.status || 'Active'}
                    </span>
                  </div>
                    <p className="mt-2 line-clamp-2 text-sm font-normal leading-relaxed text-slate-600">{proj.ai_reasoning || proj.description || 'Profile alignment identified from your matching signals.'}</p>
                </div>
              </div>
               <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:flex-wrap sm:justify-end">
                 <button type="button" onClick={() => navigate(`/projects/${proj.id}`)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600">View project</button>
                 <button type="button" onClick={() => handleExpressInterestClick(proj)} className="rounded-lg bg-ug-navy px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-ug-teal">Express interest</button>
               </div>
            </article>
          ))}
          {visibleProjects.length > 4 && (
            <button 
              onClick={() => setShowAllProjects(value => !value)}
               className="w-full border border-dashed border-slate-200 py-3 text-xs font-semibold text-slate-500 transition-all hover:border-ug-teal hover:text-ug-teal"
            >
              {showAllProjects ? 'Show fewer projects' : `View all ${visibleProjects.length} projects`}
            </button>
          )}

          {visibleProjects.length === 0 && (
            <div className="py-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 p-5">
               <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm text-gray-200">
                  <Rocket size={28} />
               </div>
               <h3 className="text-base font-semibold text-ug-navy mb-2">{search ? 'No projects match your search' : 'No project matches yet'}</h3>
               <p className="text-sm text-slate-500 max-w-xs mx-auto leading-relaxed mb-4">
                 No initiatives align with your profile yet. Try exploring the project directory.
               </p>
               <button
                 onClick={() => navigate('/projects')}
                 className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-[11px] font-semibold tracking-wide hover:border-ug-teal hover:text-ug-teal transition-all"
               >
                 Explore Projects
               </button>
            </div>
          )}
        </div>
      </section>

       <section aria-label="Suggested collaborators" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
         <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
           <Users size={16} className="text-ug-teal" />
           <div><h2 className="text-lg font-semibold tracking-tight text-ug-navy">Suggested collaborators</h2><p className="mt-1 text-xs text-slate-500">People with complementary expertise.</p></div>
        </div>

        <div className={`space-y-3 ${showAllProfiles ? 'max-h-[48rem] overflow-y-auto pr-1' : ''}`}>
           {(showAllProfiles ? visibleProfiles : visibleProfiles.slice(0, 4)).map((collab) => (
             <article key={collab.id} className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-ug-teal">
               <div className="flex items-start gap-3">
                 <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg overflow-hidden bg-ug-navy shrink-0">
                   {collab.avatar_url || collab.image_url ?
                     <ImageWithFallback src={collab.avatar_url || collab.image_url} referrerPolicy="no-referrer" className="w-full h-full object-cover" alt="" /> :
                     <UserIcon className="w-full h-full p-3.5 text-white/20" />
                   }
                 </div>
                 <div className="min-w-0 flex-1">
                   <div className="flex flex-wrap items-start justify-between gap-2">
                     <div className="min-w-0">
                         <h3 className="break-words text-base font-semibold text-ug-navy">{collab.name || 'UG Science Partner'}</h3>
                         <p className="mt-1 text-xs text-slate-500">{collab.role}</p>
                     </div>
                     <MatchScore value={collab.ai_score} />
                   </div>
                   {(collab.ai_reasoning || collab.semantic_summary) && (
                       <p className="mt-2 line-clamp-2 text-sm font-normal leading-relaxed text-slate-600">
                         {collab.ai_reasoning || collab.semantic_summary}
                      </p>
                   )}
                 </div>
               </div>
                  <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                 <button
                   onClick={(e) => {
                     e.stopPropagation();
                      navigate(messagesWorkspacePath({ recipientId: collab.id }));
                   }}
                       className="flex w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-ug-navy sm:w-auto"
                   title="Open direct chat"
                 >
                   <span className="flex items-center gap-1"><MessageSquare size={12} /> Chat</span>
                 </button>
                 <button
                   onClick={(e) => { e.stopPropagation(); handleInitiateCollaborationClick(collab); }}
                      className="w-full rounded-lg bg-ug-navy px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-ug-teal sm:w-auto"
                 >
                   Propose collaboration
                 </button>
               </div>
             </article>
           ))}

            {visibleProfiles.length > 4 && (
               <button
                 onClick={() => setShowAllProfiles(value => !value)}
                  className="w-full border border-dashed border-slate-200 py-3 text-xs font-semibold text-slate-500 transition-all hover:border-ug-teal hover:text-ug-teal"
               >
                 {showAllProfiles ? 'Show fewer people' : `View all ${visibleProfiles.length} people`}
               </button>
             )}

            {visibleProfiles.length === 0 && (
              <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50 p-5">
                 <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm text-gray-200">
                    <Users size={28} />
                 </div>
                 <h3 className="text-base font-semibold text-ug-navy mb-2">{search ? 'No people match your search' : 'No collaborators yet'}</h3>
                 <p className="text-sm text-slate-500 max-w-xs mx-auto leading-relaxed">
                   As more researchers and partners join, matches will appear here. Refine your research summary to improve results.
                 </p>
              </div>
            )}
        </div>
      </section>
      </div>
      </>}

      {/* --- INTERACTIVE PROPOSAL MODAL --- */}
        {isProposalModalOpen && selectedMatch && (
          <ProposalDialog title={proposalType === 'collab' ? 'Collaboration proposal' : 'Express interest'} recipient={selectedMatch.name || selectedMatch.owner_name || 'Ecosystem Partner'} subject={subject} message={messageBody} onSubject={setSubject} onMessage={setMessageBody} onSubmit={() => void handleSendProposal()} onClose={() => setIsProposalModalOpen(false)} pending={isSending} error={proposalError}>
              {/* Project Association and Variables Controls */}
              {proposalType === 'collab' && (
                <div className="space-y-4">
                  <div className="text-left">
                    <label htmlFor="collaboration-project" className="mb-1.5 block text-sm font-medium text-ug-navy">Your project</label>
                    <select
                      id="collaboration-project"
                      value={selectedProject?.id || 'custom'}
                      onChange={(e) => handleProjectChangeInModal(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-ug-navy"
                    >
                      {myProjects.map((proj) => (
                        <option key={proj.id} value={proj.id}>
                          {proj.title} ({proj.research_area || 'Tech Innovation'})
                        </option>
                      ))}
                      <option value="custom">General / Custom Topic</option>
                    </select>
                  </div>

                  {(!selectedProject) && (
                    <div className="text-left">
                      <label htmlFor="collaboration-topic" className="mb-1.5 block text-sm font-medium text-ug-navy">Custom topic</label>
                      <input
                        id="collaboration-topic"
                        type="text"
                        placeholder="e.g. Biomedical Laboratory Device Co-validation"
                        value={customProjectTitle}
                        onChange={(e) => handleCustomTitleChange(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-base text-ug-navy sm:text-sm"
                      />
                    </div>
                  )}
                </div>
              )}

          </ProposalDialog>
        )}
      </div>
    </div>
  );
};
