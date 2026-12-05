/**
 * Shared application shell.
 *
 * Feature screens (e.g. route selection form, congestion visualizations)
 * live in their own folders under `src/components/` and are wired in here
 * through small, separate pull requests.
 */
export default function App() {
  return (
    <main
      style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '48px 24px',
      }}
    >
      <p
        style={{
          margin: '0 0 6px',
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: 'var(--tp-teal)',
        }}
      >
        Smart Public Transit Congestion Predictor
      </p>
      <h1 style={{ margin: 0, fontSize: 28, letterSpacing: '-0.02em', color: 'var(--tp-navy)' }}>
        TransitPulse
      </h1>
      <p style={{ margin: '8px 0 0', color: 'var(--tp-text-muted)' }}>
        Frontend setup is ready. Feature screens will be added here.
      </p>
    </main>
  );
}
