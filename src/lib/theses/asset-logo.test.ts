// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { thesisAssetLogo } from './asset-logo'

vi.mock('@/lib/images', () => ({ allowedImageUrl: (url: string | null) => url }))

const ASSET = {
  id: '00000000-0000-4000-8000-000000000001',
  symbol: 'NVDA',
  name: 'NVIDIA',
  logoUrl: null,
  price: null,
  priceChangePct: null,
  priceUpdatedAt: null,
  priceStale: false,
}

describe('thesisAssetLogo (specs/thesis-ticket TK-04, P-041)', () => {
  it('takes the logo the backend sends', () => {
    expect(thesisAssetLogo({ asset: { ...ASSET, logoUrl: 'https://img/NVDA.png' } })).toBe(
      'https://img/NVDA.png',
    )
  })

  it('has none without a logo or without an asset', () => {
    expect(thesisAssetLogo({ asset: ASSET })).toBeNull()
    expect(thesisAssetLogo({ asset: null })).toBeNull()
  })
})
