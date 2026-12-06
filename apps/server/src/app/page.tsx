export default function Home() {
  return (
    <main style={{ padding: 48 }}>
      <h1 style={{ color: '#04a65e' }}>WalletWiz API</h1>
      <p>
        This server backs the WalletWiz mobile app. Health check:{' '}
        <a href="/api/trpc/health">/api/trpc/health</a>
      </p>
    </main>
  );
}
