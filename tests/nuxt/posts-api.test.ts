// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

import createPost from '../../server/api/posts/index.post'
import listPosts from '../../server/api/posts/index.get'
import getImage from '../../server/api/posts/[id]/image.get'
import deletePost from '../../server/api/posts/[id]/index.delete'
import { SQLiteSyncDialect } from 'drizzle-orm/sqlite-core'

const mocks = vi.hoisted(() => {
  const form = vi.fn()
  const header = vi.fn()
  const setHeader = vi.fn()
  const setStatus = vi.fn()
  const limit = vi.fn()
  const values = vi.fn()
  const returning = vi.fn()
  const insert = vi.fn()
  const select = vi.fn()
  const deleteWhere = vi.fn()
  const deleteReturning = vi.fn()
  const remove = vi.fn()
  vi.stubGlobal('defineEventHandler', (handler: unknown) => handler)
  vi.stubGlobal('createError', (options: { statusCode: number; statusMessage: string }) =>
    Object.assign(new Error(options.statusMessage), options)
  )
  vi.stubGlobal('getHeader', header)
  vi.stubGlobal('readMultipartFormData', form)
  vi.stubGlobal('setHeader', setHeader)
  vi.stubGlobal('setResponseStatus', setStatus)
  vi.stubGlobal('getRouterParam', () => 'post-1')
  return {
    form,
    header,
    setHeader,
    setStatus,
    limit,
    values,
    returning,
    insert,
    select,
    deleteWhere,
    deleteReturning,
    remove,
  }
})

vi.mock('../../server/utils/db', () => {
  const chain = {
    from: () => chain,
    innerJoin: () => chain,
    orderBy: () => chain,
    where: () => chain,
    limit: mocks.limit,
  }
  mocks.select.mockReturnValue(chain)
  mocks.insert.mockReturnValue({ values: mocks.values })
  mocks.values.mockReturnValue({ returning: mocks.returning })
  mocks.remove.mockReturnValue({ where: mocks.deleteWhere })
  mocks.deleteWhere.mockReturnValue({ returning: mocks.deleteReturning })
  return { db: { select: mocks.select, insert: mocks.insert, delete: mocks.remove } }
})

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
  'base64'
)
const signedIn = () => ({ context: { user: { id: 'author-1' } } }) as never
const signedOut = () => ({ context: {} }) as never
const form = (caption = 'Our final project') => [
  { name: 'caption', data: Buffer.from(caption) },
  { name: 'image', data: png, filename: 'board.png', type: 'image/png' },
]

beforeEach(() => {
  vi.clearAllMocks()
  mocks.header.mockReturnValue('1024')
  mocks.form.mockResolvedValue(form())
  mocks.returning.mockResolvedValue([{ id: 'post-1' }])
  mocks.limit.mockResolvedValue([])
  mocks.deleteReturning.mockResolvedValue([{ id: 'post-1' }])
})

describe('community posts', () => {
  it('requires login to publish, list, and view pictures', async () => {
    for (const handler of [createPost, listPosts, getImage, deletePost]) {
      await expect(handler(signedOut())).rejects.toMatchObject({ statusCode: 401 })
    }
    expect(mocks.insert).not.toHaveBeenCalled()
    expect(mocks.select).not.toHaveBeenCalled()
    expect(mocks.remove).not.toHaveBeenCalled()
  })

  it('publishes the picture with the session author and trimmed caption', async () => {
    mocks.form.mockResolvedValue([
      ...form('  Our final project  '),
      { name: 'authorId', data: Buffer.from('someone-else') },
    ])
    await expect(createPost(signedIn())).resolves.toEqual({ id: 'post-1' })
    expect(mocks.values).toHaveBeenCalledWith({
      authorId: 'author-1',
      caption: 'Our final project',
      imageBase64: png.toString('base64'),
      imageMime: 'image/png',
    })
  })

  it.each(['', '   ', 'x'.repeat(501)])('rejects an invalid caption', async (caption) => {
    mocks.form.mockResolvedValue(form(caption))
    await expect(createPost(signedIn())).rejects.toMatchObject({ statusCode: 400 })
    expect(mocks.insert).not.toHaveBeenCalled()
  })

  it('rejects a missing picture', async () => {
    mocks.form.mockResolvedValue(form().slice(0, 1))
    await expect(createPost(signedIn())).rejects.toMatchObject({ statusCode: 400 })
  })

  it('rejects a file that only pretends to be an image', async () => {
    mocks.form.mockResolvedValue([
      form()[0],
      { name: 'image', data: Buffer.from('<svg></svg>'), type: 'image/png' },
    ])
    await expect(createPost(signedIn())).rejects.toMatchObject({ statusCode: 415 })
    expect(mocks.insert).not.toHaveBeenCalled()
  })

  it('rejects oversized requests before parsing the upload', async () => {
    mocks.header.mockReturnValue(String(3 * 1024 * 1024))
    await expect(createPost(signedIn())).rejects.toMatchObject({ statusCode: 413 })
    expect(mocks.form).not.toHaveBeenCalled()
  })

  it('rejects images larger than 2 MB', async () => {
    mocks.form.mockResolvedValue([
      form()[0],
      { name: 'image', data: Buffer.alloc(2 * 1024 * 1024 + 1) },
    ])
    await expect(createPost(signedIn())).rejects.toMatchObject({ statusCode: 413 })
    expect(mocks.insert).not.toHaveBeenCalled()
  })

  it('rejects an unbounded request', async () => {
    mocks.header.mockReturnValue(undefined)
    await expect(createPost(signedIn())).rejects.toMatchObject({ statusCode: 411 })
    expect(mocks.form).not.toHaveBeenCalled()
  })

  it('lists shared posts for another signed-in account without embedding image data', async () => {
    mocks.limit.mockResolvedValue([
      {
        id: 'post-1',
        caption: 'Our final project',
        authorName: 'Student',
        authorId: 'author-1',
        createdAt: new Date('2026-12-06T12:00:00Z'),
      },
    ])
    const result = await listPosts({ context: { user: { id: 'another-student' } } } as never)
    expect(result).toEqual([
      {
        id: 'post-1',
        caption: 'Our final project',
        authorName: 'Student',
        createdAt: '2026-12-06T12:00:00.000Z',
        imageUrl: '/api/posts/post-1/image',
        canDelete: false,
      },
    ])
    expect(mocks.limit).toHaveBeenCalledWith(50)
  })

  it('returns stored image bytes with the correct content type', async () => {
    mocks.limit.mockResolvedValue([{ imageBase64: png.toString('base64'), imageMime: 'image/png' }])
    await expect(getImage(signedIn())).resolves.toEqual(png)
    expect(mocks.setHeader).toHaveBeenCalledWith(expect.anything(), 'Content-Type', 'image/png')
  })

  it('returns 404 for a missing picture', async () => {
    await expect(getImage(signedIn())).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('post deletion', () => {
  it('only deletes the post belonging to the session user', async () => {
    await expect(deletePost(signedIn())).resolves.toEqual({ id: 'post-1' })
    const condition = mocks.deleteWhere.mock.calls[0]![0]
    const query = new SQLiteSyncDialect().sqlToQuery(condition)
    expect(query.sql).toContain('"posts"."id" = ?')
    expect(query.sql).toContain('"posts"."authorId" = ?')
    expect(query.params).toEqual(['post-1', 'author-1'])
  })

  it('rejects deletion when ownership does not match or the post is missing', async () => {
    mocks.deleteReturning.mockResolvedValue([])
    await expect(deletePost(signedIn())).rejects.toMatchObject({ statusCode: 404 })
  })

  it('marks a post as deletable only for its author', async () => {
    mocks.limit.mockResolvedValue([
      {
        id: 'post-1',
        authorId: 'author-1',
        caption: 'Our project',
        authorName: 'Student',
        createdAt: new Date(),
      },
    ])
    const result = await listPosts(signedIn())
    expect(result[0]?.canDelete).toBe(true)
    expect(result[0]).not.toHaveProperty('authorId')
  })
})
