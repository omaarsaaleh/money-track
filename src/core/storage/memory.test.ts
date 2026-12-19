import { describe } from 'vitest'
import { createMemoryStorage } from './memory'
import { testStorage } from './repository-contract'

describe('memory storage', () => {
  testStorage(() => createMemoryStorage())
})
