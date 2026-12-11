import { Droplets, Leaf, Sun, ThermometerSun, Clock, Wheat, ShieldCheck } from 'lucide-react'
import Badge from './ui/Badge'
import { cn } from '../lib/cn'

type LocalizedText = string | { kn?: string; en?: string } | null | undefined

function label(en: string, kn: string) {
  // Kannada first, then English (as requested)
  return `${kn} / ${en}`
}

function hasAnyText(v: LocalizedText) {
  if (!v) return false
  if (typeof v === 'string') return v.trim().length > 0
  return Boolean(v.kn?.trim() || v.en?.trim())
}

function TextValue({ value }: { value: LocalizedText }) {
  if (!value) return <span className="text-white/45">—</span>
  if (typeof value === 'string') return <span className="text-white/75">{value}</span>
  const kn = value.kn?.trim()
  const en = value.en?.trim()
  if (!kn && !en) return <span className="text-white/45">—</span>
  return (
    <span className="inline-flex flex-col gap-0.5">
      {kn && <span className="text-white/80">{kn}</span>}
      {en && <span className="text-white/55">{en}</span>}
    </span>
  )
}

function getSuitableForChips(plantInfo: any): Array<{ key: string; en: string; kn: string }> {
  const chips = [
    { key: 'homeGardening', en: 'Home gardening', kn: 'ಮನೆ ತೋಟಗಾರಿಕೆ' },
    { key: 'terraceFarming', en: 'Terrace farming', kn: 'ಟೆರಸ್ ಕೃಷಿ' },
    { key: 'polyhouse', en: 'Polyhouse', kn: 'ಪಾಲಿಹೌಸ್' },
    { key: 'largeAgriculture', en: 'Large agriculture', kn: 'ದೊಡ್ಡ ಮಟ್ಟದ ಕೃಷಿ' },
  ]

  const v = plantInfo?.suitableFor
  if (Array.isArray(v)) {
    const set = new Set(v.map((x) => String(x)))
    return chips.filter((c) => set.has(c.key))
  }

  if (v && typeof v === 'object') {
    return chips.filter((c) => Boolean((v as any)[c.key]))
  }

  // Support legacy shapes: booleans directly on plantInfo
  return chips.filter((c) => Boolean(plantInfo?.[c.key]))
}

export default function ProductInfoSections({ product }: { product: any }) {
  const p = product ?? {}
  const plantInfo = p.plantInfo ?? {}

  const climate: LocalizedText = plantInfo.climate ?? plantInfo.environment
  const water: LocalizedText = plantInfo.waterNeeds ?? plantInfo.watering
  const soil: LocalizedText = plantInfo.soil
  const sunlight: LocalizedText = plantInfo.sunlight
  const duration: LocalizedText = plantInfo.growthDuration ?? plantInfo.duration
  const yieldExp: LocalizedText = plantInfo.yield ?? plantInfo.yieldExpectation
  const organic: LocalizedText = plantInfo.organicChemicalInfo ?? plantInfo.organic
  const quality: LocalizedText = plantInfo.quality ?? plantInfo.productQuality

  const suitable = getSuitableForChips(plantInfo)

  const showAnyQuickFacts =
    hasAnyText(climate) || hasAnyText(water) || hasAnyText(soil) || hasAnyText(sunlight) || hasAnyText(duration) || hasAnyText(yieldExp)

  const showQualityTrust = hasAnyText(quality) || hasAnyText(organic) || (p.tags && p.tags.length)

  if (!showAnyQuickFacts && !suitable.length && !showQualityTrust) return null

  return (
    <div className="mt-6 grid gap-4">
      {showAnyQuickFacts && (
        <div className="grid gap-3 rounded-2xl border border-white/10 bg-bg-900/60 p-4">
          <div className="text-sm font-semibold text-white/85">{label('Quick scan', 'ತ್ವರಿತ ಮಾಹಿತಿ')}</div>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <ThermometerSun className="mt-0.5 h-4 w-4 text-neon-cyan" />
              <div className="grid gap-0.5">
                <div className="text-white/55">{label('Climate / environment', 'ಹವಾಮಾನ / ಪರಿಸರ')}</div>
                <TextValue value={climate} />
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Droplets className="mt-0.5 h-4 w-4 text-neon-green" />
              <div className="grid gap-0.5">
                <div className="text-white/55">{label('Water needs', 'ನೀರಿನ ಅಗತ್ಯ')}</div>
                <TextValue value={water} />
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Leaf className="mt-0.5 h-4 w-4 text-neon-violet" />
              <div className="grid gap-0.5">
                <div className="text-white/55">{label('Suitable soil', 'ಸೂಕ್ತ ಮಣ್ಣು')}</div>
                <TextValue value={soil} />
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Sun className="mt-0.5 h-4 w-4 text-neon-cyan" />
              <div className="grid gap-0.5">
                <div className="text-white/55">{label('Sunlight', 'ಸೂರ್ಯಕಿರಣ')}</div>
                <TextValue value={sunlight} />
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 text-neon-green" />
              <div className="grid gap-0.5">
                <div className="text-white/55">{label('Growth duration', 'ಬೆಳೆಯುವ ಅವಧಿ')}</div>
                <TextValue value={duration} />
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Wheat className="mt-0.5 h-4 w-4 text-neon-violet" />
              <div className="grid gap-0.5">
                <div className="text-white/55">{label('Yield expectations', 'ಉತ್ಪಾದನೆ ನಿರೀಕ್ಷೆ')}</div>
                <TextValue value={yieldExp} />
              </div>
            </div>
          </div>
        </div>
      )}

      {!!suitable.length && (
        <div className="grid gap-2 rounded-2xl border border-white/10 bg-bg-900/60 p-4">
          <div className="text-sm font-semibold text-white/85">{label('Suitable for', 'ಸೂಕ್ತವಾಗಿದೆ')}</div>
          <div className="flex flex-wrap gap-2">
            {suitable.map((s) => (
              <Badge key={s.key} className="border-neon-green/25 bg-neon-green/10">
                {`${s.kn} / ${s.en}`}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {showQualityTrust && (
        <div className="grid gap-3 rounded-2xl border border-white/10 bg-bg-900/60 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white/85">
            <ShieldCheck className="h-4 w-4 text-neon-green" />
            {label('Quality & trust', 'ಗುಣಮಟ್ಟ ಮತ್ತು ನಂಬಿಕೆ')}
          </div>

          {hasAnyText(quality) && (
            <div className="grid gap-1 text-sm">
              <div className="text-white/55">{label('Product quality', 'ಉತ್ಪನ್ನ ಗುಣಮಟ್ಟ')}</div>
              <div className="text-white/70">
                <TextValue value={quality} />
              </div>
            </div>
          )}

          {hasAnyText(organic) && (
            <div className="grid gap-1 text-sm">
              <div className="text-white/55">{label('Organic / chemical info', 'ಸಾವಯವ / ರಾಸಾಯನಿಕ ಮಾಹಿತಿ')}</div>
              <div className="text-white/70">
                <TextValue value={organic} />
              </div>
            </div>
          )}

          {!!p.tags?.length && (
            <div className={cn('flex flex-wrap gap-2')}>
              {p.tags.map((t: string) => (
                <Badge key={t} className="border-neon-cyan/25 bg-neon-cyan/10">
                  {t}
                </Badge>
              ))}
            </div>
          )}

          <div className="text-xs text-white/50">
            {label(
              'Always follow local agriculture guidelines and adjust by season & soil test.',
              'ಸ್ಥಳೀಯ ಕೃಷಿ ಮಾರ್ಗಸೂಚಿಗಳನ್ನು ಪಾಲಿಸಿ; ಋತು ಮತ್ತು ಮಣ್ಣು ಪರೀಕ್ಷೆಯ ಆಧಾರದಲ್ಲಿ ಹೊಂದಿಸಿ.'
            )}
          </div>
        </div>
      )}
    </div>
  )
}

