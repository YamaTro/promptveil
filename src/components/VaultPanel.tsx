import type { MaskedPrompt } from '../engine/vault'
import type { EntityType } from '../engine/spanMerger'

const labels: Record<EntityType, string> = {
  PERSON: 'Person',
  ORG: 'Organization',
  LOCATION: 'Location',
  SECRET: 'Secret',
  JWT: 'JWT',
  CARD: 'Card',
  EMAIL: 'Email',
  PHONE: 'Phone',
  IP: 'IP address',
  URL: 'Token URL',
}

interface Props {
  result: MaskedPrompt
  risk: number
  remainingRisk: number
  onToggle: (key: string) => void
  onExport: () => void
}

export function VaultPanel({ result, risk, remainingRisk, onToggle, onExport }: Props) {
  const count = result.entities.length

  return (
    <aside className="panel vault-panel" aria-label="Privacy risk and vault">
      <section className="risk-section" aria-labelledby="risk-heading">
        <h2 id="risk-heading">Privacy risk score</h2>
        <div className="risk-score">
          <strong>{risk}</strong><span>/ 100</span>
        </div>
        <div className="risk-track" role="meter" aria-label="Original prompt risk score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={risk}>
          <span style={{ width: `${risk}%` }} />
        </div>
        <p className={remainingRisk ? 'remaining-risk has-risk' : 'remaining-risk'}>
          {remainingRisk} / 100 after masking
        </p>
      </section>
      <section className="vault-section" aria-labelledby="vault-heading">
        <div className="vault-heading">
          <h2 id="vault-heading">In-memory vault</h2>
          <span>{count} {count === 1 ? 'entity' : 'entities'}</span>
        </div>
        <p className="vault-description">Click to mask or keep an entity. Reloading clears this vault.</p>
        {count > 0 ? (
          <ul className="vault-list">
            {result.entities.map(entity => {
              const entry = result.vault.get(entity.alias)
              const sensitive = ['SECRET', 'CARD', 'JWT', 'URL'].includes(entity.type)
              const name = sensitive ? labels[entity.type] : entry?.original
              return (
                <li key={entity.key}>
                  <button
                    className={`vault-chip entity-${entity.type}`}
                    type="button"
                    onClick={() => onToggle(entity.key)}
                    aria-pressed={entity.masked}
                    aria-label={`${entity.alias} ${name ?? ''}, ${entity.count} ${entity.count === 1 ? 'mention' : 'mentions'}`}
                  >
                    <span className="chip-identity">
                      <span className="chip-alias">{entity.alias}{entity.count > 1 && <small>×{entity.count}</small>}</span>
                      <span className="chip-label">{name}</span>
                    </span>
                    <span className="chip-action">{entity.masked ? 'Mask' : 'Keep'}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : <p className="vault-empty">No entities detected.</p>}
        <button className="secondary-button audit-button" type="button" onClick={onExport}>Export audit JSON</button>
      </section>
    </aside>
  )
}
