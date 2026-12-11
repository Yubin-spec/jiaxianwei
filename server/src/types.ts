export type Role = 'user' | 'merchant' | 'admin'

export interface AuthUser {
  id: string
  openid: string
  role: Role
  merchantId?: string
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser
    }
  }
}

export {}
