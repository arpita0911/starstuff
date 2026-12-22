// Starts the embedded PostgreSQL 17 cluster once and builds the migrated template database.
import { buildTemplate, startCluster, stopCluster } from '../../scripts/dev/local-db.ts';

export async function setup(): Promise<void> {
  await startCluster();
  await buildTemplate();
}

export async function teardown(): Promise<void> {
  await stopCluster();
}
