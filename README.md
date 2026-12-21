# Fast Anything + Neon branching

Test a faster Postgres report on a [Neon](https://neon.com) branch with [Fast Anything](https://github.com/EL4CTEO/fast-anything).

You have a report that reads from Postgres. Someone opens a pull request that makes it faster. Is it really faster, and does it still print the same numbers?

This example answers both questions on every pull request:

1. GitHub Actions creates a [Neon branch](https://neon.com/docs/introduction/branching), a copy of your test database that is ready in moments.
2. Fast Anything runs the old and the new `report.mjs` on that branch, taking turns. Both read the same rows.
3. The check passes if the output is identical and the new version is not slower. The timings go in the job summary.
4. The Neon branch is deleted, even when the check fails.

## Set it up

1. Fork this repository, or copy its files into yours.
2. Create a [Neon project](https://console.neon.tech) for test data only. A US East region is close to GitHub's runners and gives steadier timings.
3. In the Neon Console open **Integrations**, find **GitHub** and connect the project to your repository. This adds the `NEON_API_KEY` secret and the `NEON_PROJECT_ID` variable for you.
4. Open the **SQL Editor** in Neon, paste [`seed.sql`](seed.sql) and run it once. Every new branch starts with this data. The script replaces only its own `shop_example` schema.

The workflow is in [`.github/workflows/compare.yml`](.github/workflows/compare.yml).

## See it work

`report.mjs` asks the database for the orders of 150 customers, one customer at a time. `candidate/report.mjs` gets the same report with one query.

Two pull requests in this repository show both outcomes:

| Pull request | Before | After | Speedup | Check |
|---|---:|---:|---:|---|
| [#1: one query, same report](https://github.com/EL4CTEO/fast-anything-neon-example/pull/1) | 2,351 ms | 202 ms | 11.62× (95% interval 10.26× to 12.87×) | Passes |
| [#2: one query, refunded orders counted too](https://github.com/EL4CTEO/fast-anything-neon-example/pull/2) | | | | Fails: the output differs |

Measured on 21 December 2026 with a Neon project in AWS US East 2 and a GitHub-hosted runner. The gain is this large because the old report waits for the network 151 times.

To try it in your copy, open a pull request after this change:

```sh
cp candidate/report.mjs report.mjs
```

## Run it on your computer

You need Node 24.14 or newer.

```sh
npm ci
npm install -g @el4cteo/fast-anything
DATABASE_URL='postgresql://…' npm run compare
```

Use a Neon branch here too, not a database people rely on.

## Read the result

| Result | Check |
|---|---|
| Faster, with the same output | Passes |
| No clear difference | Passes |
| Output differs, slower, or over the memory limit | Fails |

The time includes starting Node, connecting and the network, because that is what running the report costs. The first query on an idle Neon branch also wakes it up, so one run happens before timing starts. Limits are in [`fast.toml`](fast.toml).

Pull requests from forks are skipped, because GitHub does not give them your secrets.

## License

[MIT](LICENSE)
