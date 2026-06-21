import { universitiesClient } from './dataClient';

export const SEED_UNIVERSITIES = [
  { id: 'mit', name: 'Massachusetts Institute of Technology', shortName: 'MIT', country: 'USA', ranking: 1, acceptanceRate: 4, tuition: 57986, programs: ['Computer Science', 'Electrical Engineering', 'Mechanical Engineering', 'Physics', 'Mathematics', 'Economics'], deadlines: { fall: 'Dec 15', spring: 'N/A' }, gre: { verbal: 163, quant: 167 }, ielts: 7.0, toefl: 90, notes: 'Need strong research background. Apply by Dec 1 for priority.', website: 'https://mit.edu', logo: '🏛️' },
  { id: 'stanford', name: 'Stanford University', shortName: 'Stanford', country: 'USA', ranking: 2, acceptanceRate: 4, tuition: 58416, programs: ['Computer Science', 'Electrical Engineering', 'Business', 'Law', 'Medicine', 'Human-Computer Interaction'], deadlines: { fall: 'Dec 1', spring: 'N/A' }, gre: { verbal: 162, quant: 168 }, ielts: 7.0, toefl: 89, notes: 'Silicon Valley connections. Extraordinary LOR required.', website: 'https://stanford.edu', logo: '🌲' },
  { id: 'harvard', name: 'Harvard University', shortName: 'Harvard', country: 'USA', ranking: 3, acceptanceRate: 3.4, tuition: 54768, programs: ['Business Administration', 'Law', 'Public Policy', 'Computer Science', 'Economics', 'Education'], deadlines: { fall: 'Dec 1', spring: 'N/A' }, gre: { verbal: 165, quant: 165 }, ielts: 7.5, toefl: 92, notes: 'Holistic review. Leadership experience is essential.', website: 'https://harvard.edu', logo: '🏛️' },
  { id: 'caltech', name: 'California Institute of Technology', shortName: 'Caltech', country: 'USA', ranking: 4, acceptanceRate: 3.9, tuition: 60864, programs: ['Physics', 'Chemistry', 'Biology', 'Computer Science', 'Astronomy', 'Engineering'], deadlines: { fall: 'Dec 15', spring: 'N/A' }, gre: { verbal: 160, quant: 170 }, ielts: 7.0, toefl: 100, notes: 'Extremely research-focused. Publications strongly preferred.', website: 'https://caltech.edu', logo: '🔬' },
  { id: 'oxford', name: 'University of Oxford', shortName: 'Oxford', country: 'UK', ranking: 5, acceptanceRate: 17, tuition: 32000, programs: ['PPE', 'Law', 'Computer Science', 'Medicine', 'History', 'Mathematics', 'Physics'], deadlines: { fall: 'Oct 15', spring: 'N/A' }, gre: null, ielts: 7.5, toefl: 110, notes: 'Requires Oxford application via UCAS/direct. No GRE needed.', website: 'https://ox.ac.uk', logo: '🏰' },
  { id: 'cambridge', name: 'University of Cambridge', shortName: 'Cambridge', country: 'UK', ranking: 6, acceptanceRate: 21, tuition: 33000, programs: ['Computer Science', 'Engineering', 'Natural Sciences', 'Mathematics', 'Economics', 'Law'], deadlines: { fall: 'Dec 1', spring: 'N/A' }, gre: null, ielts: 7.5, toefl: 110, notes: 'Apply through Cambridge Applicant Portal. Reference letters crucial.', website: 'https://cam.ac.uk', logo: '🏛️' },
  { id: 'eth', name: 'ETH Zurich', shortName: 'ETH Zürich', country: 'Switzerland', ranking: 7, acceptanceRate: 27, tuition: 730, programs: ['Computer Science', 'Electrical Engineering', 'Architecture', 'Physics', 'Mathematics', 'Data Science'], deadlines: { fall: 'Dec 15', spring: 'May 15' }, gre: null, ielts: 7.0, toefl: 95, notes: 'Very affordable. Taught in German/English. Living costs are high.', website: 'https://ethz.ch', logo: '⚙️' },
  { id: 'cmu', name: 'Carnegie Mellon University', shortName: 'CMU', country: 'USA', ranking: 8, acceptanceRate: 17, tuition: 59864, programs: ['Computer Science', 'Robotics', 'AI/ML', 'Software Engineering', 'HCI', 'Business'], deadlines: { fall: 'Dec 1', spring: 'N/A' }, gre: { verbal: 158, quant: 168 }, ielts: 7.0, toefl: 100, notes: 'Top CS globally. MSCS is highly competitive. Portfolio helps.', website: 'https://cmu.edu', logo: '🤖' },
  { id: 'columbia', name: 'Columbia University', shortName: 'Columbia', country: 'USA', ranking: 9, acceptanceRate: 5.8, tuition: 65524, programs: ['Computer Science', 'Business', 'Journalism', 'Law', 'Public Health', 'Engineering'], deadlines: { fall: 'Dec 15', spring: 'Oct 1' }, gre: { verbal: 161, quant: 166 }, ielts: 7.0, toefl: 100, notes: 'NYC location. Strong alumni network in finance and media.', website: 'https://columbia.edu', logo: '🗽' },
  { id: 'princeton', name: 'Princeton University', shortName: 'Princeton', country: 'USA', ranking: 10, acceptanceRate: 5.5, tuition: 57410, programs: ['Public Policy', 'Computer Science', 'Physics', 'Economics', 'Mathematics', 'Neuroscience'], deadlines: { fall: 'Dec 1', spring: 'N/A' }, gre: { verbal: 163, quant: 167 }, ielts: 7.0, toefl: 100, notes: 'Limited grad programs. No MBA program. Research focus.', website: 'https://princeton.edu', logo: '🦁' },
  { id: 'yale', name: 'Yale University', shortName: 'Yale', country: 'USA', ranking: 11, acceptanceRate: 6.3, tuition: 46900, programs: ['Law', 'Management', 'Public Health', 'Drama', 'Computer Science', 'Environmental Science'], deadlines: { fall: 'Jan 2', spring: 'N/A' }, gre: { verbal: 163, quant: 163 }, ielts: 7.0, toefl: 100, notes: 'Strong law and drama programs. Yale SOM excellent for MBA.', website: 'https://yale.edu', logo: '🏛️' },
  { id: 'ucl', name: 'University College London', shortName: 'UCL', country: 'UK', ranking: 12, acceptanceRate: 63, tuition: 26000, programs: ['Computer Science', 'Medicine', 'Law', 'Architecture', 'Economics', 'Engineering'], deadlines: { fall: 'Mar 31', spring: 'N/A' }, gre: null, ielts: 6.5, toefl: 92, notes: 'London location. Rolling admissions for many programs.', website: 'https://ucl.ac.uk', logo: '🇬🇧' },
  { id: 'nus', name: 'National University of Singapore', shortName: 'NUS', country: 'Singapore', ranking: 13, acceptanceRate: 18, tuition: 17000, programs: ['Computer Science', 'Engineering', 'Business', 'Law', 'Medicine', 'Data Science'], deadlines: { fall: 'Feb 28', spring: 'Oct 15' }, gre: { verbal: 153, quant: 162 }, ielts: 6.5, toefl: 85, notes: 'Excellent value. Gateway to Asia. Strong tech ecosystem.', website: 'https://nus.edu.sg', logo: '🦁' },
  { id: 'gatech', name: 'Georgia Institute of Technology', shortName: 'Georgia Tech', country: 'USA', ranking: 14, acceptanceRate: 21, tuition: 14064, programs: ['Computer Science', 'Aerospace Engineering', 'Industrial Engineering', 'ECE', 'Robotics'], deadlines: { fall: 'Jan 1', spring: 'Jul 1' }, gre: { verbal: 155, quant: 166 }, ielts: 6.5, toefl: 90, notes: 'Excellent ROI. OMSCS is top-ranked online CS degree.', website: 'https://gatech.edu', logo: '🐝' },
  { id: 'cornell', name: 'Cornell University', shortName: 'Cornell', country: 'USA', ranking: 15, acceptanceRate: 10.6, tuition: 59316, programs: ['Computer Science', 'Hotel Administration', 'Agriculture', 'Law', 'Engineering', 'Information Science'], deadlines: { fall: 'Jan 15', spring: 'N/A' }, gre: { verbal: 159, quant: 165 }, ielts: 7.0, toefl: 100, notes: 'Unique programs. Ithaca campus. Strong CS and Hotel programs.', website: 'https://cornell.edu', logo: '🐻' },
  { id: 'toronto', name: 'University of Toronto', shortName: 'UofT', country: 'Canada', ranking: 16, acceptanceRate: 43, tuition: 20000, programs: ['Computer Science', 'Engineering', 'Business', 'Medicine', 'Law', 'Data Science'], deadlines: { fall: 'Jan 15', spring: 'Oct 1' }, gre: null, ielts: 6.5, toefl: 93, notes: 'Top Canadian university. Excellent AI research (Hinton\'s home).', website: 'https://utoronto.ca', logo: '🍁' },
  { id: 'tum', name: 'Technical University of Munich', shortName: 'TUM', country: 'Germany', ranking: 17, acceptanceRate: 8, tuition: 144, programs: ['Computer Science', 'Engineering', 'Robotics', 'Data Science', 'Physics', 'Management'], deadlines: { fall: 'May 31', spring: 'Nov 30' }, gre: null, ielts: 6.5, toefl: 88, notes: 'Nearly free tuition. English programs available. Strong industry ties.', website: 'https://tum.de', logo: '🇩🇪' },
  { id: 'epfl', name: 'École Polytechnique Fédérale de Lausanne', shortName: 'EPFL', country: 'Switzerland', ranking: 18, acceptanceRate: 20, tuition: 700, programs: ['Computer Science', 'Life Sciences', 'Engineering', 'Architecture', 'Physics', 'Data Science'], deadlines: { fall: 'Jan 15', spring: 'Jun 15' }, gre: null, ielts: 7.0, toefl: 100, notes: 'Lake Geneva. Bilingual French/English. Low fees, high living costs.', website: 'https://epfl.ch', logo: '🇨🇭' },
  { id: 'ucsd', name: 'UC San Diego', shortName: 'UCSD', country: 'USA', ranking: 19, acceptanceRate: 34, tuition: 17000, programs: ['Computer Science', 'Cognitive Science', 'Biology', 'Neuroscience', 'Data Science', 'Engineering'], deadlines: { fall: 'Dec 15', spring: 'N/A' }, gre: { verbal: 153, quant: 163 }, ielts: 7.0, toefl: 85, notes: 'San Diego climate. Strong biotech and tech industry proximity.', website: 'https://ucsd.edu', logo: '🌊' },
  { id: 'uiuc', name: 'University of Illinois Urbana-Champaign', shortName: 'UIUC', country: 'USA', ranking: 20, acceptanceRate: 62, tuition: 22000, programs: ['Computer Science', 'Electrical Engineering', 'Accounting', 'Architecture', 'Agricultural Science'], deadlines: { fall: 'Dec 15', spring: 'Sep 15' }, gre: { verbal: 153, quant: 165 }, ielts: 6.5, toefl: 79, notes: 'Top CS programs. Strong alumni in Silicon Valley. Affordable.', website: 'https://illinois.edu', logo: '🦡' },
];

export async function getUniversities() {
  const stored = await universitiesClient.get();
  if (stored && stored.length > 0) return stored;
  // First time — seed the database
  await universitiesClient.save(SEED_UNIVERSITIES);
  return SEED_UNIVERSITIES;
}

export async function saveUniversities(universities) {
  await universitiesClient.save(universities);
}

export async function addUniversity(uni) {
  const all = await getUniversities();
  const newUni = { ...uni, id: uni.id || `custom_${Date.now()}` };
  const updated = [...all, newUni];
  await saveUniversities(updated);
  return updated;
}

export async function updateUniversity(id, updates) {
  const all = await getUniversities();
  const updated = all.map(u => u.id === id ? { ...u, ...updates } : u);
  await saveUniversities(updated);
  return updated;
}

export async function deleteUniversity(id) {
  const all = await getUniversities();
  const updated = all.filter(u => u.id !== id);
  await saveUniversities(updated);
  return updated;
}
