import { eq, like } from 'drizzle-orm'

import { announcementSubscription, announcements, notification, user } from '../schema'

import { db } from './context'

type CommunitySeedPost = {
  id: string
  authorName: string
  message: string
  images?: string[]
  notifyCommunity: boolean
}

const DEMO_POST_PREFIX = 'demo-community-post-'
const DEMO_NOTIFICATION_PREFIX = 'demo-community-notification-'

/*
 * Community Feed demo posts
 *
 * The tone here is intentionally community-focused.
 *
 * These should sound like:
 *
 *   "I am part of EPICS and wanted to share this
 *    opportunity with other EPICS members."
 *
 * NOT like formal job-board advertisements.
 */
const demoPosts: CommunitySeedPost[] = [
  /*
   * ------------------------------------------------------------------------
   * ARIA LEWIS
   * Alumni - Fidelity Investments
   * Important announcement
   * ------------------------------------------------------------------------
   */
  {
    id: `${DEMO_POST_PREFIX}aria-fidelity-internship`,

    authorName: 'Aria Lewis',

    notifyCommunity: true,

    message:
      `Hey EPICS friends! I wanted to share something with everyone here.\n\n` +
      `My team at Fidelity Investments just opened applications for a summer software engineering internship. Since I know how much hands-on project experience EPICS students get, I thought this would be a great opportunity to share with the EPICS community first.\n\n` +
      `If you're interested in software engineering, web development, or working on a collaborative development team, definitely take a look. Feel free to reach out to me too if you have any questions about working at Fidelity!`,

    images: ['/images/community-seed/fidelity-logo.png'],
  },

  /*
   * ------------------------------------------------------------------------
   * MAYA PATEL
   * Current Student
   * Normal community post
   * ------------------------------------------------------------------------
   */
  {
    id: `${DEMO_POST_PREFIX}maya-project-update`,

    authorName: 'Maya Patel',

    notifyCommunity: false,

    message:
      `Our EPICS team just hit another project milestone! 🎉\n\n` +
      `We finished one of the bigger parts of our project this week and got some really helpful feedback from our project partner.\n\n` +
      `It's been interesting seeing how much the project changes once you start getting real feedback instead of just building what you originally planned.\n\n` +
      `Still a lot left to do, but we're making progress!`,
  },

  /*
   * ------------------------------------------------------------------------
   * ISAAC TURNER
   * Alumni - JPMorgan Chase
   * Important announcement
   * ------------------------------------------------------------------------
   */
  {
    id: `${DEMO_POST_PREFIX}isaac-jpmc-opportunity`,

    authorName: 'Isaac Turner',

    notifyCommunity: true,

    message:
      `Hey everyone! Just wanted to let the EPICS community know about an opportunity that opened up at JPMorgan Chase.\n\n` +
      `We're starting to look for students and upcoming graduates for several early-career technology roles. I wanted to share it here because EPICS students already have experience working with real project partners, changing requirements, deadlines, and team collaboration — which are all things we deal with in industry too.\n\n` +
      `If you're graduating soon or starting to look for internships and technology roles, this might be worth checking out. I'm also happy to answer questions about my experience here.`,

    images: ['/images/community-seed/jpmorganchase-logo.png'],
  },

  /*
   * ------------------------------------------------------------------------
   * JORDAN KIM
   * Current Student
   * Normal discussion post
   * ------------------------------------------------------------------------
   */
  {
    id: `${DEMO_POST_PREFIX}jordan-community-question`,

    authorName: 'Jordan Kim',

    notifyCommunity: false,

    message:
      `Question for the EPICS alumni and mentors here 👋\n\n` +
      `For those of you who have already graduated or started working, what skill from EPICS ended up being the most useful in your career?\n\n` +
      `Our team has been doing a lot of client communication and project planning this semester, and I'm curious which parts of EPICS ended up helping everyone the most after graduation.`,
  },

  /*
   * ------------------------------------------------------------------------
   * GABRIEL WRIGHT
   * Alumni + Mentor
   * Important EPICS announcement
   * ------------------------------------------------------------------------
   */
  {
    id: `${DEMO_POST_PREFIX}gabriel-mentoring`,

    authorName: 'Gabriel Wright',

    notifyCommunity: true,

    message:
      `Hello EPICS community! We're currently looking for more mentors for upcoming EPICS project teams.\n\n` +
      `If you're an alum or industry professional who would like to stay involved with EPICS, mentoring is a great way to help current students while sharing some of the experience you've gained since being in the program.\n\n` +
      `And for current students graduating soon — if you've enjoyed your EPICS experience and would be interested in coming back as a mentor in a future semester, mentor interest is now open as well.\n\n` +
      `We'd love to have more former students stay connected with the community!`,

    images: ['/images/community-seed/epics-mentoring-position.png'],
  },

  /*
   * ------------------------------------------------------------------------
   * CATHERINE ROSS
   * Sponsor - Capital One
   * Important announcement
   * ------------------------------------------------------------------------
   */
  {
    id: `${DEMO_POST_PREFIX}catherine-capital-one-opportunity`,

    authorName: 'Catherine Ross',

    notifyCommunity: true,

    message:
      `Hi EPICS students and alumni! I wanted to pass along an opportunity from our team at Capital One.\n\n` +
      `We're beginning to open several upcoming technology opportunities for students and recent graduates. Since we've had the chance to work with students who have project-based experience like EPICS, I wanted to make sure this community knew about them too.\n\n` +
      `If you're interested in software engineering, data, product, or other technology roles, keep an eye on the upcoming openings. I'm happy to help point EPICS members in the right direction if you have questions.`,

    images: ['/images/community-seed/capital-one-logo.png'],
  },

  /*
   * ------------------------------------------------------------------------
   * LAUREN KING
   * Alumni - Capital One
   * Normal community post
   * ------------------------------------------------------------------------
   */
  {
    id: `${DEMO_POST_PREFIX}lauren-community-welcome`,

    authorName: 'Lauren King',

    notifyCommunity: false,

    message:
      `Really happy to see the EPICS community all connected here! 👋\n\n` +
      `One of the best things about EPICS is that you meet people from different majors, projects, companies, and graduating classes.\n\n` +
      `Hopefully we can use this space to keep those connections going — whether that's sharing an opportunity at your company, asking for career advice, finding a mentor, or just seeing what current EPICS teams are working on.\n\n` +
      `Looking forward to seeing everyone stay involved!`,
  },

  /*
   * ------------------------------------------------------------------------
   * KEVIN HALL
   * Alumni - AT&T
   * Normal career/community post
   * ------------------------------------------------------------------------
   */
  {
    id: `${DEMO_POST_PREFIX}kevin-att-career-advice`,

    authorName: 'Kevin Hall',

    notifyCommunity: false,

    message:
      `A little advice for the current EPICS students here — don't underestimate the client side of your project.\n\n` +
      `Since starting at AT&T, I've realized that explaining your work, understanding what someone actually needs, and adjusting when requirements change are just as important as the technical work itself.\n\n` +
      `EPICS gave me a lot more practice with that than I realized at the time. Take advantage of it while you're still in the program!`,

    images: ['/images/community-seed/att-logo.png'],
  },
]

async function findUserByName(name: string) {
  return db
    .select({
      id: user.id,
      name: user.name,
    })
    .from(user)
    .where(eq(user.name, name))
    .limit(1)
    .get()
}

/*
 * A missing announcement_subscription row means
 * the user is subscribed by default.
 *
 * Only an explicit false preference opts them out.
 */
async function getAnnouncementRecipients() {
  const users = await db
    .select({
      id: user.id,
    })
    .from(user)
    .all()

  const preferences = await db
    .select({
      userId: announcementSubscription.userId,
      subscribed: announcementSubscription.subscribed,
    })
    .from(announcementSubscription)
    .all()

  const preferenceMap = new Map(
    preferences.map((preference) => [preference.userId, preference.subscribed])
  )

  return users.filter((candidate) => {
    const preference = preferenceMap.get(candidate.id)

    return preference !== false
  })
}

async function cleanOldCommunitySeed() {
  console.log('Cleaning previous seeded community posts...')

  /*
   * notification.announcementId uses
   * ON DELETE CASCADE.
   *
   * Therefore deleting seeded posts also removes
   * their notification rows.
   */
  await db.delete(announcements).where(like(announcements.id, `${DEMO_POST_PREFIX}%`))

  /*
   * Safety cleanup in case older seed versions
   * left notification rows behind.
   */
  await db.delete(notification).where(like(notification.id, `${DEMO_NOTIFICATION_PREFIX}%`))
}

export async function seedCommunityData() {
  console.log('')
  console.log('Starting community feed seed...')

  await cleanOldCommunitySeed()

  const recipients = await getAnnouncementRecipients()

  let postCount = 0
  let announcementCount = 0
  let notificationCount = 0

  const now = Date.now()

  for (let index = 0; index < demoPosts.length; index++) {
    const post = demoPosts[index]!

    const author = await findUserByName(post.authorName)

    if (!author) {
      console.warn(
        `Skipping community post "${post.id}": author "${post.authorName}" was not found.`
      )

      continue
    }

    /*
     * Give the seeded posts different timestamps.
     *
     * 1h, 3h, 5h, 7h...
     */
    const createdAt = new Date(now - (index * 2 + 1) * 60 * 60 * 1000)

    /*
     * Create the Community Feed post.
     */
    await db.insert(announcements).values({
      id: post.id,

      createdBy: author.id,

      message: post.message,

      image: post.images && post.images.length > 0 ? JSON.stringify(post.images) : null,

      createdAt,

      updatedAt: createdAt,
    })

    postCount++

    /*
     * Normal community post:
     * feed only.
     */
    if (!post.notifyCommunity) {
      continue
    }

    announcementCount++

    /*
     * Important announcement:
     *
     * notify every currently subscribed user.
     */
    for (const recipient of recipients) {
      await db.insert(notification).values({
        id: `${DEMO_NOTIFICATION_PREFIX}` + `${post.id}-` + `${recipient.id}`,

        recipientUserId: recipient.id,

        announcementId: post.id,

        /*
         * Leave unseen so the navbar red dot
         * appears after a fresh seed.
         */
        seenAt: null,

        createdAt,
      })

      notificationCount++
    }
  }

  console.log('')
  console.log('Community feed seed complete.')

  console.log(`  Posts created: ${postCount}`)

  console.log(`  Announcement posts: ${announcementCount}`)

  console.log(`  Normal feed-only posts: ${postCount - announcementCount}`)

  console.log(`  Notification rows created: ${notificationCount}`)

  console.log('')
  console.log('Community demo mix:')

  console.log('  Aria Lewis - Fidelity internship announcement')

  console.log('  Maya Patel - student project update')

  console.log('  Isaac Turner - JPMorgan Chase opportunity announcement')

  console.log('  Jordan Kim - student/alumni discussion')

  console.log('  Gabriel Wright - EPICS mentor announcement')

  console.log('  Catherine Ross - Capital One sponsor announcement')

  console.log('  Lauren King - alumni community post')

  console.log('  Kevin Hall - AT&T alumni advice')
}
