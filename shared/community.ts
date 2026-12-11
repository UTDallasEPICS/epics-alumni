export interface CommunityPostAuthor {
  id: string
  name: string
  image: string | null
  profileId: string | null
}

export interface CommunityPost {
  id: string
  message: string
  images: string[]
  createdAt: string | number | Date

  /*
   * Calculated by the API using the authenticated user.
   * Never trust the browser to determine ownership.
   */
  isOwner: boolean

  author: CommunityPostAuthor
}

export interface CommunityCurrentUser {
  id: string
  name: string
  image: string | null
}
