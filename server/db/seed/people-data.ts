export type DemoCategory =
  'student' | 'alumni' | 'alumniMentor' | 'mentor' | 'sponsor' | 'community'

export interface DemoPerson {
  name: string
  category: DemoCategory
}

/* -------------------------------------------------------------------------- */
/*                                  People                                    */
/* -------------------------------------------------------------------------- */

const currentStudents = [
  'Aaron Singh',
  'Adrian Martinez',
  'Amara Johnson',
  'Avery Chen',
  'Caleb Morgan',
  'Chloe Bennett',
  'Daniel Foster',
  'Ethan Brooks',
  'Grace Liu',
  'Isabel Walker',
  'Jordan Kim',
  'Leah Nguyen',
  'Liam Carter',
  'Maya Patel',
  'Noah Garcia',
  'Olivia Robinson',
  'Owen Thompson',
  'Priya Shah',
  'Ryan Cooper',
  'Sofia Ramirez',
  'Tyler Evans',
  'Zoe Parker',
]

const alumni = [
  'Aria Lewis',
  'Camila Wilson',
  'David Allen',
  'Elena Thomas',
  'Isaac Turner',
  'Jasmine Scott',
  'Kevin Hall',
  'Lauren King',
  'Marcus Reed',
  'Natalie Young',
  'Omar Davis',
  'Rachel Green',
  'Samuel Baker',
  'Victoria Adams',
]

const alumniMentors = ['Gabriel Wright', 'Hannah Clark', 'Julian Moore', 'Nina Lopez']

const nonStudentMentors = [
  'Emily Carter',
  'Michael Grant',
  'Sarah Collins',
  'Thomas Rivera',
  'Wendy Brooks',
  'Zachary Lee',
]

const sponsors = [
  'Allison Price',
  'Brian Mitchell',
  'Catherine Ross',
  'Derek Hughes',
  'Felicia Ward',
  'George Peterson',
]

const communityMembers = [
  'Heather Morris',
  'Ian Bell',
  'Julia Sanders',
  'Kyle Bennett',
  'Monica Flores',
  'Nathan Cox',
  'Rebecca Howard',
  'Steven Powell',
]

export const demoPeople: DemoPerson[] = [
  ...currentStudents.map((name) => ({
    name,
    category: 'student' as const,
  })),

  ...alumni.map((name) => ({
    name,
    category: 'alumni' as const,
  })),

  ...alumniMentors.map((name) => ({
    name,
    category: 'alumniMentor' as const,
  })),

  ...nonStudentMentors.map((name) => ({
    name,
    category: 'mentor' as const,
  })),

  ...sponsors.map((name) => ({
    name,
    category: 'sponsor' as const,
  })),

  ...communityMembers.map((name) => ({
    name,
    category: 'community' as const,
  })),
]

/* -------------------------------------------------------------------------- */
/*                            Profile value pools                             */
/* -------------------------------------------------------------------------- */

const majors = [
  'Computer Science',
  'Software Engineering',
  'Computer Engineering',
  'Mechanical Engineering',
  'Electrical Engineering',
  'Biomedical Engineering',
  'Data Science',
  'Information Technology',
]

const alumniCompanies = [
  'Fidelity Investments',
  'Texas Instruments',
  'Raytheon',
  'Lockheed Martin',
  'JPMorgan Chase',
  'Toyota North America',
  'AT&T',
  'Capital One',
  'State Farm',
  'Vector Digital',
]

const alumniJobs = [
  'Software Engineer',
  'Systems Engineer',
  'Data Analyst',
  'Product Engineer',
  'Technical Consultant',
  'UX Designer',
  'Project Manager',
  'Engineering Manager',
  'Business Analyst',
  'Developer',
]

const mentorCompanies = [
  'BrightPath Technologies',
  'Northstar Engineering',
  'MetroWorks',
  'UTDesign EPICS',
  'Crescent Systems',
  'Summit Labs',
]

const mentorJobs = [
  'Engineering Manager',
  'Senior Software Engineer',
  'Technical Lead',
  'Program Mentor',
  'Product Manager',
  'Systems Architect',
]

const sponsorCompanies = [
  'Fidelity Investments',
  'Texas Instruments',
  'Capital One',
  'State Farm',
  'North Texas Giving Foundation',
  'Community Impact Partners',
]

const sponsorJobs = [
  'University Relations Manager',
  'Engineering Director',
  'Community Partnerships Lead',
  'Program Manager',
  'Corporate Relations Manager',
  'Operations Director',
]

const communityCompanies = [
  'Dallas Innovation Hub',
  'North Texas Technology Council',
  'Richardson Community Center',
  'UT Dallas',
]

const communityJobs = [
  'Program Coordinator',
  'Volunteer',
  'Community Organizer',
  'Career Advisor',
  'Graduate Researcher',
]

/* -------------------------------------------------------------------------- */
/*                                Utilities                                   */
/* -------------------------------------------------------------------------- */

function slugifyName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
}

export function getGraduationYear(category: DemoCategory, localIndex: number): number | null {
  if (category === 'student') {
    return 2027 + (localIndex % 3)
  }

  if (category === 'alumni' || category === 'alumniMentor') {
    return 2022 + (localIndex % 4)
  }

  return null
}

export function getMajor(category: DemoCategory, localIndex: number): string | null {
  if (category !== 'student' && category !== 'alumni' && category !== 'alumniMentor') {
    return null
  }

  return majors[localIndex % majors.length] ?? 'Computer Science'
}

export function getCompany(category: DemoCategory, localIndex: number): string | null {
  if (category === 'student') {
    if (localIndex % 3 !== 0) {
      return null
    }

    return (
      ['UTDesign EPICS', 'Texas Instruments', 'Capital One'][localIndex % 3] ?? 'UTDesign EPICS'
    )
  }

  if (category === 'alumni') {
    if (localIndex % 6 === 5) {
      return null
    }

    return alumniCompanies[localIndex % alumniCompanies.length] ?? null
  }

  if (category === 'alumniMentor') {
    return mentorCompanies[localIndex % mentorCompanies.length] ?? null
  }

  if (category === 'mentor') {
    if (localIndex === 4) {
      return null
    }

    return mentorCompanies[(localIndex + 2) % mentorCompanies.length] ?? null
  }

  if (category === 'sponsor') {
    return sponsorCompanies[localIndex % sponsorCompanies.length] ?? null
  }

  if (localIndex % 3 === 2) {
    return null
  }

  return communityCompanies[localIndex % communityCompanies.length] ?? null
}

export function getJobTitle(category: DemoCategory, localIndex: number): string | null {
  if (category === 'student') {
    if (localIndex % 3 !== 0) {
      return null
    }

    return (
      ['Student Developer', 'Software Engineering Intern', 'Engineering Intern'][localIndex % 3] ??
      'Student Developer'
    )
  }

  if (category === 'alumni') {
    if (localIndex % 5 === 4) {
      return null
    }

    return alumniJobs[localIndex % alumniJobs.length] ?? null
  }

  if (category === 'alumniMentor') {
    return mentorJobs[localIndex % mentorJobs.length] ?? null
  }

  if (category === 'mentor') {
    if (localIndex === 3) {
      return null
    }

    return mentorJobs[(localIndex + 1) % mentorJobs.length] ?? null
  }

  if (category === 'sponsor') {
    if (localIndex === 2 || localIndex === 5) {
      return null
    }

    return sponsorJobs[localIndex % sponsorJobs.length] ?? null
  }

  if (category === 'community') {
    if (localIndex % 2 === 1) {
      return null
    }

    return communityJobs[localIndex % communityJobs.length] ?? null
  }

  return null
}

export function getConnection(category: DemoCategory): string {
  if (category === 'student') {
    return 'Student'
  }

  if (category === 'alumni') {
    return 'Alumni'
  }

  if (category === 'alumniMentor') {
    return 'Alumni · Mentor'
  }

  if (category === 'mentor') {
    return 'Mentor'
  }

  if (category === 'sponsor') {
    return 'Sponsor'
  }

  return 'Community Member'
}

export function getBiography(person: DemoPerson, localIndex: number): string | null {
  if (person.category === 'student') {
    if (localIndex % 5 === 4) {
      return null
    }

    return (
      `${person.name} is a current EPICS student interested in collaborative ` +
      `engineering projects, professional development, and applying classroom ` +
      `experience to community-focused work.`
    )
  }

  if (person.category === 'alumni') {
    if (localIndex % 4 === 3) {
      return null
    }

    return (
      `${person.name} is a former EPICS student who continues to stay connected ` +
      `with the program and is interested in networking with current students ` +
      `and other alumni.`
    )
  }

  if (person.category === 'alumniMentor') {
    return (
      `${person.name} previously participated in EPICS as a student and later ` +
      `returned to support another project as a mentor.`
    )
  }

  if (person.category === 'mentor') {
    if (localIndex === 5) {
      return null
    }

    return (
      `${person.name} supports EPICS teams as a project mentor and provides ` +
      `professional guidance, technical feedback, and industry perspective.`
    )
  }

  if (person.category === 'sponsor') {
    if (localIndex % 2 === 1) {
      return null
    }

    return (
      `${person.name} works with an organization connected to UTDesign EPICS ` +
      `and supports student teams through community and industry partnership.`
    )
  }

  if (localIndex % 3 === 1) {
    return null
  }

  return (
    `${person.name} is a member of the broader EPICS community and is interested ` +
    `in staying connected with students, alumni, mentors, and program partners.`
  )
}

/* -------------------------------------------------------------------------- */
/*                              Contact fields                                */
/* -------------------------------------------------------------------------- */

export function getContactFields(name: string, globalIndex: number) {
  const slug = slugifyName(name)

  const pattern = globalIndex % 7

  if (pattern === 0) {
    return {
      contactEmail: `${slug}@example.test`,

      phoneNumber: `972-555-${String(1000 + globalIndex).slice(-4)}`,

      discord: slug.replace(/\./g, '_'),

      linkedinUrl: `https://www.linkedin.com/in/${slug.replace(/\./g, '-')}`,

      githubUrl: `https://github.com/${slug.replace(/\./g, '-')}`,

      websiteUrl: `https://${slug.replace(/\./g, '-')}.example.com`,
    }
  }

  if (pattern === 1) {
    return {
      contactEmail: `${slug}@example.test`,
      phoneNumber: null,
      discord: null,
      linkedinUrl: null,
      githubUrl: null,
      websiteUrl: null,
    }
  }

  if (pattern === 2) {
    return {
      contactEmail: `${slug}@example.test`,
      phoneNumber: null,
      discord: null,

      linkedinUrl: `https://www.linkedin.com/in/${slug.replace(/\./g, '-')}`,

      githubUrl: null,
      websiteUrl: null,
    }
  }

  if (pattern === 3) {
    return {
      contactEmail: null,

      phoneNumber: `214-555-${String(2000 + globalIndex).slice(-4)}`,

      discord: null,
      linkedinUrl: null,
      githubUrl: null,

      websiteUrl: `https://${slug.replace(/\./g, '-')}.example.com`,
    }
  }

  if (pattern === 4) {
    return {
      contactEmail: null,
      phoneNumber: null,

      discord: slug.replace(/\./g, '_'),

      linkedinUrl: null,

      githubUrl: `https://github.com/${slug.replace(/\./g, '-')}`,

      websiteUrl: null,
    }
  }

  if (pattern === 5) {
    return {
      contactEmail: null,
      phoneNumber: null,
      discord: null,

      linkedinUrl: `https://www.linkedin.com/in/${slug.replace(/\./g, '-')}`,

      githubUrl: null,
      websiteUrl: null,
    }
  }

  return {
    contactEmail: null,
    phoneNumber: null,
    discord: null,
    linkedinUrl: null,
    githubUrl: null,
    websiteUrl: null,
  }
}
