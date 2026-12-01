import crypto from 'node:crypto'

export const base64url = (input) => Buffer.from(input).toString('base64url')
export const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex')
export const signValue = (value, secret) => crypto.createHmac('sha256', secret).update(value).digest('base64url')

/** Сравнение за постоянное время. Длина считается в байтах: не-ASCII строка роняла timingSafeEqual. */
export const safeEqual = (a, b) => {
  const left = Buffer.from(String(a ?? ''))
  const right = Buffer.from(String(b ?? ''))
  return left.length === right.length && crypto.timingSafeEqual(left, right)
}
