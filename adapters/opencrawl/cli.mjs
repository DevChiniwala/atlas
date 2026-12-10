import { connect } from './client.mjs';
const endpoint = process.argv[2];
if (!endpoint) {
  console.error('usage: node adapters/opencrawl/cli.mjs ENDPOINT [QUERY]');
  process.exitCode = 2;
} else {
  try {
    const c = await connect(endpoint, { token: process.env.ATLAS_OPENCRAWL_TOKEN });
    try {
      if (process.argv[3]) {
        console.log(JSON.stringify(await c.search(process.argv[3])));
      } else {
        const tools = c.capabilities.map((t) => t.name);
        const hasPost = ['opencrawl_post_v1', 'opencrawl_post', 'post'].some((n) =>
          tools.includes(n),
        );
        console.log(
          JSON.stringify({
            capabilities: c.capabilities,
            capture_enabled: false,
            board_posting_enabled: false,
            board_posting_available: hasPost,
            search_enrichment_enabled: true,
          }),
        );
      }
    } finally {
      await c.close();
    }
  } catch (e) {
    console.error(e.message);
    process.exitCode = 4;
  }
}
