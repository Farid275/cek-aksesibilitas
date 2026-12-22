import type { FailCode } from '../shared/types.ts'

/** Galat yang alasannya boleh ditunjukkan ke pengguna. */
export class CheckError extends Error {
  readonly code: FailCode
  constructor(code: FailCode) {
    super(code)
    this.code = code
  }
}
