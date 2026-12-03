/** Shared by vitest.config.ts and global setup (which runs outside `test.env`). */
export const TEST_DATABASE_URL =
    process.env.TEST_DATABASE_URL ??
    "postgresql://deski:local_dev_password@localhost:5433/deski_test";
