import { createAgentLoopServer } from "./server.js";

const port = Number(process.env.PORT ?? 5173);
const host = process.env.HOST ?? "127.0.0.1";

const server = createAgentLoopServer();
server.listen(port, host, () => {
  console.log(`AgentLoop Web UI: http://${host}:${port}`);
});
