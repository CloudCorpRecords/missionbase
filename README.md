# missionbase

Giljo HQ project platform: projects, tasks, roadmaps and agent jobs for your workspace. missionbase is a local forwarding client for the hosted MCP service at app.giljo.ai: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back.

## The tools

- **`health_check`** — Check MCP server health and connectivity.
- **`get_giljo_guide`** — Return the cross-tool guide: project-vs-task selection, the chain convention, the mandatory Edition Scope, read-vs-write routing, and the staging to human-gate to implement lifecycle.
- **`create_project`** — Create a new project under the product you name; project_type plus series_number form a taxonomy serial and suffix enables chain steps. Required: `name`, `description`.
- **`update_project`** — Update project metadata (name, description, status, type, series positioning, successor). Required: `project_id`.
- **`list_projects`** — List projects for your default product, or the product you pass, with server-side filtering, search, and pagination.
- **`update_project_mission`** — Save the orchestrator's mission plan for a project to the database; description holds user requirements (input), mission holds the orchestrator's plan (output). Required: `project_id`, `mission`.
- **`diagnose_project_state`** — Read-only orchestrator self-healing diagnostic: a project's lifecycle status, gates, agent counts, closeout readiness, and any stuck conditions, with suggested next actions. Required: `project_id`.
- **`stage_project`** — Prepare a project and return its staging plan for the chosen execution mode. Required: `project_id`.
- **`unstage_project`** — Undo staging at any point before implementation starts: clears the project's staging state and its mission, and retires a started orchestrator for a fresh one. Required: `project_id`.
- **`get_staging_instructions`** — Fetch the orchestrator's staging directives: project description (user requirements), prioritized context fields, and an agent_templates list for discovering specialists. Required: `job_id`.
- **`get_implementation_prompt`** — Fetch the prompt that starts implementation on a project that is staged and has been approved to start. Required: `project_id`.
- **`launch_implementation`** — Release the implementation-phase gate for a staged project: the second of the two human-authorized doors. Required: `project_id`.
- **`link_projects`** — Link two or more existing projects into one ordered run under a shared goal. Required: `project_ids`.
- **`unlink_projects`** — Abandon a linked group part-way: the projects that have not run yet are released and the group stops; ones already finished stay finished. Required: `run_id`.
- **`write_project_closeout`** — Close a project and write a 360 Memory entry with a sequential history entry, called by the orchestrator at completion. Required: `project_id`, `summary`, `key_outcomes`, `decisions_made`.
- **`create_task`** — Create a task (a single-step deferral / technical debt item), or a session handover, under the product you name. Required: `title`, `description`.
- **`update_task`** — Update task metadata (title, description, status, priority, hidden flag). Required: `task_id`.
- **`promote_task_to_project`** — Turn a task that proved bigger than one step into a project on the task's own product, moving its subtasks and roadmap card, and deleting the task. Required: `task_id`.
- **`list_tasks`** — List tasks for your default product, or the product you pass, with projection modes, search, and pagination.
- **`save_roadmap`** — Save the roadmap, the ranked list of what to build next. Required: `items`.
- **`remove_roadmap_items`** — Take items off the roadmap. Required: `items`.
- **`get_roadmap`** — Read the current roadmap for your default product, or the product you pass.
- **`spawn_job`** — Create a specialist agent job during orchestrator staging. Required: `agent_display_name`, `agent_name`, `project_id`.
- **`get_job_mission`** — Fetch the agent-specific mission and context; the agent's first action after spawn_job. Required: `job_id`.
- **`update_job_mission`** — Update an agent's mission/execution plan during staging, enabling a fresh-session orchestrator to retrieve its plan later via get_job_mission. Required: `job_id`, `mission`.
- **`report_progress`** — Report incremental progress via TODO items; the backend auto-calculates percent and step counts and auto-wakes idle/sleeping/blocked agents to working. Required: `job_id`.
- **`complete_job`** — Mark a job completed with a structured result. Required: `job_id`, `result`.
- **`finalize_job`** — Accept a finished agent's work and seal the job, the last step after review. Required: `job_id`.
- **`resume_job`** — Pick back up a finished job that was put on hold by a directed, action-required Hub post: the job returns to working so it can act on the message. Required: `job_id`.
- **`dismiss_job`** — Acknowledge the message that put a finished job on hold and set the job back to finished, when the message was only for information. Required: `job_id`.
- **`set_agent_status`** — Set a resting/blocked status (blocked, idle, sleeping). Required: `job_id`, `status`.
- **`get_agent_result`** — Fetch the completion result of a finished agent job: the structured result stored when the agent called complete_job. Required: `job_id`.
- **`get_workflow_status`** — Monitor workflow progress across all project agents: counts by status and a progress_percent (0-100). Required: `project_id`.
- **`request_approval`** — Request a user decision before continuing: atomically creates an approval and flips the calling agent to awaiting_user. Required: `job_id`, `project_id`, `reason`, `options`.
- **`decide_approval`** — Answer a pending user approval from the harness: clears awaiting_user for the orchestrator that called request_approval, routing through the same service write the dashboard uses. Required: `approval_id`, `option_id`.
- **`create_thread`** — Create a persistent message-board thread and get back its CHT-#### id.
- **`join_thread`** — Join a thread by thread_id, declaring/claiming your agent_id. Required: `thread_id`, `agent_id`.
- **`post_to_thread`** — Post an append-only message to a thread, broadcasting to all participants by default or direct-messaging one via to_participant. Required: `thread_id`, `content`.
- **`get_my_turn`** — The baton query: list the conversations waiting on you, threads where you hold the turn plus anything addressed to all. Required: `agent_id`.
- **`get_participant_liveness`** — Who on this thread is still there: each participant with when they were last seen and a coarse state (active, quiet, gone, or unknown). Required: `thread_id`.
- **`set_next_actor`** — Set who acts next on a chat: an agent_id, a user_id, all (anyone may act), or none (clears it; nobody is waiting). Required: `thread_id`, `to`.
- **`list_threads`** — Find chats, newest first.
- **`update_thread`** — Rename a thread, set its status, and/or retag its product and projects. Required: `thread_id`.
- **`get_thread_history`** — Read a thread's message timeline, oldest-first. Required: `thread_id`.
- **`get_context`** — Unified context fetcher: retrieves product/project context by category with depth control; multiple categories in one call replace nine individual context tools. Required: `categories`.
- **`search_memory`** — Keyword-search the 360 memory (accumulated project closeouts/handovers) to answer 'have we solved X before?'. Required: `query`.
- **`write_memory_entry`** — Write a 360 memory entry for project completion or agent handover. Required: `project_id`, `summary`, `key_outcomes`, `decisions_made`.
- **`create_product`** — Create a new product. Required: `name`.
- **`create_vision_document`** — Write an agent-authored markdown vision document onto an existing product, with the same ingest as a dashboard upload; it appears in the dashboard exactly like an uploaded file. Required: `product_id`, `content`.
- **`get_vision_document`** — Retrieve a product's vision document with extraction instructions. Required: `product_id`.
- **`update_product_context`** — Write structured product fields extracted from vision-document analysis. Required: `product_id`.
- **`apply_context_tuning`** — Apply reviewed product-context tuning directly to product fields, after comparing current product context against recent project history. Required: `product_id`, `proposals`.
- **`giljo_setup`** — First-time setup: installs the slash command/skill, writes the marker block (primer plus product binding) into your harness file, and records acknowledgement of the bundled skills version.
- **`propose_template_change`** — Propose new text for one agent template's instructions, or for one product's orchestrator prompt additions. Required: `target_kind`, `proposed_text`, `reason`.

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/missionbase mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "missionbase": {
      "command": "npx",
      "args": ["-y", "@reneturcios/missionbase", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/missionbase
docker run --rm ghcr.io/cloudcorprecords/missionbase health_check '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
missionbase health_check '{}'
missionbase get_giljo_guide '{}'
missionbase --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `MISSIONBASE_MCP_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://app.giljo.ai/mcp`. (The override variable is a reconstruction added by this rebuild.)
- `MISSIONBASE_API_KEY` — Your Giljo HQ API key (from your instance's Connect tab). Giljo HQ authenticates every tool call: when this variable is set, missionbase sends it as `Authorization: Bearer <key>` on every upstream request; when it is not set, no header is sent and the upstream's authentication failure surfaces as the call's error.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `missionbase error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The kept captured surface is 54 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
