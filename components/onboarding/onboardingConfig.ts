import { UserRole } from '../../types';

export type Answers = Record<string, string | string[] | boolean>;
export interface SetupField {
  key: string;
  label: string;
  required?: boolean;
  type?: 'text' | 'email' | 'tel' | 'url' | 'textarea' | 'multi' | 'checkbox';
  options?: ReadonlyArray<{ value: string; label: string }>;
  custom?: boolean;
}
export interface SetupStep { key: string; title: string; fields: SetupField[] }
const options = (values: string[]) => values.map((value) => ({ value, label: value }));
const select = (key: string, label: string, values: Array<[string, string]>): SetupField => ({ key, label, required: true, options: [{ value: '', label: 'Choose an option' }, ...values.map(([value, label]) => ({ value, label }))] });
const multi = (key: string, label: string, values: string[], custom = false): SetupField => ({ key, label, type: 'multi', required: true, options: options(values), custom });

export const setupSteps = (role: UserRole, entity: boolean): SetupStep[] => {
  if (!entity) {
    const intentions = role === UserRole.Researcher ? ['Funding', 'Industry Partner', 'Student Assistants', 'Commercialization']
      : role === UserRole.Student ? ['Internships', 'Mentorship', 'Research Collab', 'Scholarships']
        : role === UserRole.Investor ? ['High-Impact Research', 'Student Startups', 'Patent Portfolios', 'Commercial Ready']
          : ['Skilled Talent', 'Problem Solving', 'Research Funding', 'Joint Ventures'];
    const specific: SetupField[] = role === UserRole.Student ? [
      { key: 'program', label: 'Current academic program / degree', required: true },
      select('availability', 'Availability', [['immediate', 'Immediate'], ['next_month', 'Next month'], ['part_time', 'Part-time'], ['internship_window', 'Specific internship window']]),
    ] : role === UserRole.Researcher ? [
      select('research_stage', 'Research stage', [['conceptual', 'Conceptual / literature review'], ['prototype', 'Active prototyping'], ['validation', 'Clinical / market validation'], ['scaling', 'Ready for commercial scaling']]),
      { key: 'funding_needed', label: 'Seeking external funding', type: 'checkbox' },
    ] : role === UserRole.Investor ? [
      select('funding_range', 'Funding range (USD)', [['seed', 'Seed: $10k–$50k'], ['pre_a', 'Pre-Series A: $50k–$250k'], ['growth', 'Growth: $250k+']]),
      { key: 'investment_focus', label: 'Investment focus', required: true },
    ] : [
      { key: 'sector', label: 'Industry sector', required: true },
      select('collab_type', 'Preferred collaboration', [['internship', 'Internship programs'], ['research', 'Sponsored research'], ['advisory', 'Advisory & mentorship'], ['licensing', 'Technology licensing']]),
    ];
    return [{ key: 'intentions', title: 'Your goals', fields: [{ key: 'expertise', label: 'Primary focus / area of expertise', required: true }, multi('looking_for', 'What are you looking for?', intentions), ...specific] }];
  }
  return [
    { key: 'identity', title: 'Organization profile', fields: [
      { key: 'orgName', label: 'Organization / company name', required: true },
      select('orgType', 'Organization type', options(['Private Company', 'NGO', 'Angel Investment Firm', 'Venture Capitalist (VC)', 'Healthcare Provider', 'Ecosystem Lab', 'Government Agency', 'Other NGO/Firm']).map(({ value, label }) => [value, label])),
      { key: 'location', label: 'Primary office location', required: true }, { key: 'website', label: 'Website URL', type: 'url' },
      { key: 'contactEmail', label: 'Contact email', type: 'email', required: true }, { key: 'contactPhone', label: 'Contact phone number', type: 'tel', required: true },
      { key: 'orgOverview', label: 'Organization overview', type: 'textarea', required: true },
    ] },
    { key: 'focus', title: 'Focus and intentions', fields: [
      multi('sectorVector', 'Focus tracks', ['pharmaceutical', 'drugs', 'diagnostics'], true),
      multi('offerVector', 'What can you offer?', ['Funding & Grants', 'Mentorship & Advisory', 'Lab Equipment & Space', 'Regulatory Guidance', 'Clinical Trial Access', 'Student Internships', 'Technology Licensing'], true),
      multi('needVector', 'What are you looking for?', ['Diagnostic Devices/Prototypes', 'Novel Drug Leads', 'Vaccine Candidates', 'Ecosystem Partners', 'Academic Publications', 'Bioinformatics Databases', 'Biosensor Test Assets'], true),
    ] },
    { key: 'model', title: 'Collaboration model', fields: [
      multi('collaborationVector', 'Preferred collaboration models', ['Sponsored Research Contracts', 'Joint Venture Scaling', 'Technology Licensing Agreement', 'Scientific Advisory Seats', 'Ecosystem Internship Cohort']),
      multi('readinessVector', 'Target maturity stages', ['Stage 1: Concept & Formulation', 'Stage 2: Proof of Concept', 'Stage 3: Prototype Development', 'Stage 4: Validation Stage', 'Stage 5: Commercialization-Ready', 'Stage 6: Market-Ready']),
      ...(role === UserRole.Investor ? [select('investmentRange', 'Investment range', options(['$10k - $50k (Seed Grant)', '$50k - $250k (Pre-Series A)', '$250k - $1M (Growth Capital)', '$1M+ (Institutional VC)']).map(({ value, label }) => [value, label])), multi('fundingStage', 'Active funding stages', ['Pre-Seed', 'Seed Stage', 'Venture Funding', 'Grant/Philanthropy Aid'])] : []),
    ] },
    { key: 'competencies', title: 'Matching competencies', fields: [multi('capabilityVector', 'Competencies you support or value', ['PCR & Molecular Diagnostics', 'Rapid Diagnostic Test (RDT) Development', 'Biosensor Development', 'Drug Discovery Research', 'Drug Formulation & Development', 'Vaccine Research & Development', 'Machine Learning & Healthcare AI', 'Medical Device Engineering', 'Bio-engineering Prototype Fabrication'], true)] },
    { key: 'preferences', title: 'Matching preferences', fields: [
      { key: 'problemStatement', label: 'Which healthcare problems do you want to solve?', type: 'textarea', required: true },
      { key: 'idealCandidate', label: 'Describe your ideal research or student matches', type: 'textarea', required: true },
      { key: 'ecosystemStrength', label: 'What makes your organization a strong research partner?', type: 'textarea', required: true },
    ] },
  ];
};

export const validateSetupStep = (fields: SetupField[], answers: Answers): string[] => fields.filter((field) => {
  const value = answers[field.key];
  if (!field.required && !value) return false;
  if (field.required && (!value || (typeof value === 'string' && !value.trim()) || (Array.isArray(value) && !value.length))) return true;
  if (typeof value !== 'string') return false;
  if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return true;
  if (field.type === 'url' && value) { try { return !['http:', 'https:'].includes(new URL(value).protocol); } catch { return true; } }
  return false;
}).map((field) => field.key);
