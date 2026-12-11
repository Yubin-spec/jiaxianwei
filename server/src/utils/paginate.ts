// 分页工具:从 query 解析 page/pageSize,并包装统一返回结构
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100

export function parsePage(query: any): { page: number; pageSize: number; skip: number; limit: number } {
  const page = Math.max(1, Number(query.page) || 1)
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(query.pageSize) || DEFAULT_PAGE_SIZE))
  return { page, pageSize, skip: (page - 1) * pageSize, limit: pageSize }
}

export function toPage<T>(list: T[], total: number, page: number, pageSize: number): PageResult<T> {
  return { list, total, page, pageSize, hasMore: page * pageSize < total }
}
