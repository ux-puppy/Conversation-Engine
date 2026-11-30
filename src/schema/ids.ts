import { customAlphabet } from 'nanoid'

const nanoid = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 10)

export function newId(prefix: string): string {
  return `${prefix}_${nanoid()}`
}