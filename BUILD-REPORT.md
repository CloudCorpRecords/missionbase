# BUILD REPORT — missionbase

Clean-room rebuild of `ai.giljo/hq` vunknown
(remote-only MCP server at `https://app.giljo.ai/mcp`), regenerated
2026-12-15 as a forwarding client for Publish Wave 42 (the
original build tree was deleted by the 2026-11-27 storage
cleanup; this tree was regenerated from the surviving spec
and parity fixture). Package: `@reneturcios/missionbase`
0.1.0, registry name `io.github.CloudCorpRecords/missionbase`.

## Surface built

Kept captured surface: **54 tools built** (the fixture authority; any spec-omitted tools are absent).

| Tool | Required fields as served |
|------|---------------------------|
| `health_check` | — |
| `get_giljo_guide` | — |
| `create_project` | name, description |
| `update_project` | project_id |
| `list_projects` | — |
| `update_project_mission` | project_id, mission |
| `diagnose_project_state` | project_id |
| `stage_project` | project_id |
| `unstage_project` | project_id |
| `get_staging_instructions` | job_id |
| `get_implementation_prompt` | project_id |
| `launch_implementation` | project_id |
| `link_projects` | project_ids |
| `unlink_projects` | run_id |
| `write_project_closeout` | project_id, summary, key_outcomes, decisions_made |
| `create_task` | title, description |
| `update_task` | task_id |
| `promote_task_to_project` | task_id |
| `list_tasks` | — |
| `save_roadmap` | items |
| `remove_roadmap_items` | items |
| `get_roadmap` | — |
| `spawn_job` | agent_display_name, agent_name, project_id |
| `get_job_mission` | job_id |
| `update_job_mission` | job_id, mission |
| `report_progress` | job_id |
| `complete_job` | job_id, result |
| `finalize_job` | job_id |
| `resume_job` | job_id |
| `dismiss_job` | job_id |
| `set_agent_status` | job_id, status |
| `get_agent_result` | job_id |
| `get_workflow_status` | project_id |
| `request_approval` | job_id, project_id, reason, options |
| `decide_approval` | approval_id, option_id |
| `create_thread` | — |
| `join_thread` | thread_id, agent_id |
| `post_to_thread` | thread_id, content |
| `get_my_turn` | agent_id |
| `get_participant_liveness` | thread_id |
| `set_next_actor` | thread_id, to |
| `list_threads` | — |
| `update_thread` | thread_id |
| `get_thread_history` | thread_id |
| `get_context` | categories |
| `search_memory` | query |
| `write_memory_entry` | project_id, summary, key_outcomes, decisions_made |
| `create_product` | name |
| `create_vision_document` | product_id, content |
| `get_vision_document` | product_id |
| `update_product_context` | product_id |
| `apply_context_tuning` | product_id, proposals |
| `giljo_setup` | — |
| `propose_template_change` | target_kind, proposed_text, reason |

Each served tool carries exactly the keys
`description, inputSchema, name`, exactly as captured. The tool literals
were generated programmatically from
`harness/fixtures/giljo-hq-tools-original.json` by
`publish/wave42-work/gen_wave42.py` (parse + re-serialise,
template substitution into `src/forward.ts`) — never
retyped — and a post-generation check (the
registration-integrity test suite, plus the parity
harness) confirmed the served literals deep-equal the
fixture's 54 tool objects, in order. Tools are
registered via the MCP SDK low-level Server API
(`ListToolsRequestSchema` / `CallToolRequestSchema`
handlers), not McpServer+zod.

## Fixture conflicts

**None.** The spec and the fixture agree on the tools'
names, descriptions, required fields and property shapes.

## Labelled reconstructions (from the spec's Wire section)

- Upstream endpoint pinned: `https://app.giljo.ai/mcp`.
- Env override `MISSIONBASE_MCP_URL` — labelled reconstruction.
- The registry record declares NO headers on the remote:
  no auth header is ever sent, under any environment.
  Tests assert that no `Authorization` header (and no
  `X-API-Key` header) is sent with an empty environment,
  with a key-style variable present, and with
  `AUTHORIZATION` / `API_KEY` variables present.
- Error rendering `missionbase error:` text for upstream
  failures — labelled reconstruction.
- Upstream results pass through verbatim, including
  `isError` and extra fields. tools/call is forwarded as
  streamable-HTTP JSON-RPC: initialize (protocolVersion
  `2025-03-26`) → notifications/initialized → tools/call,
  honouring `Mcp-Session-Id` when issued; plain-JSON and
  SSE replies are both parsed. The forwarding core takes
  an injectable fetch; tests stub the upstream — no live
  network calls in tests.

## Deviations

None.

<!-- VERIFICATION: completed by fill_report.py after prep + gates -->
