/**
 * missionbase core: a forwarding client for the hosted
 * MCP server at https://app.giljo.ai/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://app.giljo.ai/mcp
 * and may be replaced with the MISSIONBASE_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). Giljo HQ authenticates every tool
 * call (specs-batch9/giljo.md): when MISSIONBASE_API_KEY
 * is set it is sent as `Authorization: Bearer <key>` on
 * every upstream request (the modelphase pattern); when
 * it is not set no header is sent and the upstream's
 * authentication failure surfaces as the call's error.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `missionbase error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://app.giljo.ai/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/giljo-hq-tools-original.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "name": "health_check",
    "description": "Check MCP server health and connectivity. Tenant-independent.",
    "inputSchema": {
      "type": "object",
      "properties": {}
    }
  },
  {
    "name": "get_giljo_guide",
    "description": "Return the cross-tool guide: project-vs-task selection, the chain convention, the mandatory Edition Scope, read-vs-write routing, and the staging to human-gate to implement lifecycle.",
    "inputSchema": {
      "type": "object",
      "properties": {}
    }
  },
  {
    "name": "create_project",
    "description": "Create a new project under the product you name; project_type plus series_number form a taxonomy serial and suffix enables chain steps. The project is created inactive.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "description": "The name argument for create_project. Type: string."
        },
        "description": {
          "type": "string",
          "description": "The description argument for create_project. Type: string."
        },
        "project_type": {
          "type": "string",
          "description": "The project type argument for create_project. Type: string."
        },
        "series_number": {
          "type": "integer",
          "description": "The series number argument for create_project. Type: integer."
        },
        "suffix": {
          "type": "string",
          "description": "The suffix argument for create_project. Type: string."
        },
        "bootstrap_template_vars": {
          "type": "object",
          "description": "The bootstrap template vars argument for create_project. Type: object."
        },
        "product_id": {
          "type": "string",
          "description": "The product id argument for create_project. Type: string."
        }
      },
      "required": [
        "name",
        "description"
      ]
    }
  },
  {
    "name": "update_project",
    "description": "Update project metadata (name, description, status, type, series positioning, successor). Omitted fields remain unchanged.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "project_id": {
          "type": "string",
          "description": "The project id argument for update_project. Type: string."
        },
        "name": {
          "type": "string",
          "description": "The name argument for update_project. Type: string."
        },
        "description": {
          "type": "string",
          "description": "The description argument for update_project. Type: string."
        },
        "status": {
          "type": "string",
          "enum": [
            "active",
            "inactive",
            "parked",
            "cancelled",
            "completed",
            "superseded"
          ],
          "description": "The status argument for update_project. Type: string. One of: active, inactive, parked, cancelled, completed, superseded."
        },
        "project_type": {
          "type": "string",
          "description": "The project type argument for update_project. Type: string."
        },
        "series_number": {
          "type": "integer",
          "description": "The series number argument for update_project. Type: integer."
        },
        "suffix": {
          "type": "string",
          "description": "The suffix argument for update_project. Type: string."
        },
        "successor_project_id": {
          "type": "string",
          "description": "The successor project id argument for update_project. Type: string."
        },
        "force": {
          "type": "boolean",
          "default": false,
          "description": "The force argument for update_project. Type: boolean. Default: False."
        }
      },
      "required": [
        "project_id"
      ]
    }
  },
  {
    "name": "list_projects",
    "description": "List projects for your default product, or the product you pass, with server-side filtering, search, and pagination. Prefer mode over numeric depth.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "status": {
          "type": "string",
          "default": "",
          "description": "The status argument for list_projects. Type: string. Default: ."
        },
        "project_type": {
          "type": "string",
          "default": "",
          "description": "The project type argument for list_projects. Type: string. Default: ."
        },
        "taxonomy_alias_prefix": {
          "type": "string",
          "default": "",
          "description": "The taxonomy alias prefix argument for list_projects. Type: string. Default: ."
        },
        "created_after": {
          "type": "string",
          "default": "",
          "description": "The created after argument for list_projects. Type: string. Default: ."
        },
        "created_before": {
          "type": "string",
          "default": "",
          "description": "The created before argument for list_projects. Type: string. Default: ."
        },
        "completed_after": {
          "type": "string",
          "default": "",
          "description": "The completed after argument for list_projects. Type: string. Default: ."
        },
        "completed_before": {
          "type": "string",
          "default": "",
          "description": "The completed before argument for list_projects. Type: string. Default: ."
        },
        "include_completed": {
          "type": "boolean",
          "default": false,
          "description": "The include completed argument for list_projects. Type: boolean. Default: False."
        },
        "include_superseded": {
          "type": "boolean",
          "default": false,
          "description": "The include superseded argument for list_projects. Type: boolean. Default: False."
        },
        "hidden": {
          "type": "string",
          "default": "",
          "description": "The hidden argument for list_projects. Type: string. Default: ."
        },
        "mode": {
          "type": "string",
          "enum": [
            "",
            "triage",
            "planning",
            "audit",
            "forensic"
          ],
          "default": "",
          "description": "The mode argument for list_projects. Type: string. One of: , triage, planning, audit, forensic. Default: ."
        },
        "memory_limit": {
          "type": "integer",
          "minimum": 0,
          "maximum": 50,
          "default": 0,
          "description": "The memory limit argument for list_projects. Type: integer. Default: 0."
        },
        "summary_only": {
          "type": "boolean",
          "default": true,
          "description": "The summary only argument for list_projects. Type: boolean. Default: True."
        },
        "depth": {
          "type": "integer",
          "minimum": 0,
          "maximum": 3,
          "default": 0,
          "description": "The depth argument for list_projects. Type: integer. Default: 0."
        },
        "status_filter": {
          "type": "string",
          "default": "",
          "description": "The status filter argument for list_projects. Type: string. Default: ."
        },
        "query": {
          "type": "string",
          "maxLength": 200,
          "default": "",
          "description": "The query argument for list_projects. Type: string. Default: ."
        },
        "limit": {
          "type": "integer",
          "minimum": 0,
          "maximum": 500,
          "default": 0,
          "description": "The limit argument for list_projects. Type: integer. Default: 0."
        },
        "cursor": {
          "type": "string",
          "default": "",
          "description": "The cursor argument for list_projects. Type: string. Default: ."
        },
        "product_id": {
          "type": "string",
          "default": "",
          "description": "The product id argument for list_projects. Type: string. Default: ."
        }
      }
    }
  },
  {
    "name": "update_project_mission",
    "description": "Save the orchestrator's mission plan for a project to the database; description holds user requirements (input), mission holds the orchestrator's plan (output).",
    "inputSchema": {
      "type": "object",
      "properties": {
        "project_id": {
          "type": "string",
          "description": "The project id argument for update_project_mission. Type: string."
        },
        "mission": {
          "type": "string",
          "description": "The mission argument for update_project_mission. Type: string."
        }
      },
      "required": [
        "project_id",
        "mission"
      ]
    }
  },
  {
    "name": "diagnose_project_state",
    "description": "Read-only orchestrator self-healing diagnostic: a project's lifecycle status, gates, agent counts, closeout readiness, and any stuck conditions, with suggested next actions.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "project_id": {
          "type": "string",
          "description": "The project id argument for diagnose_project_state. Type: string."
        }
      },
      "required": [
        "project_id"
      ]
    }
  },
  {
    "name": "stage_project",
    "description": "Prepare a project and return its staging plan for the chosen execution mode. Staging always ends at a human approval gate; nothing is implemented until the user approves it.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "project_id": {
          "type": "string",
          "maxLength": 64,
          "description": "The project id argument for stage_project. Type: string."
        },
        "mode": {
          "type": "string",
          "description": "The mode argument for stage_project. Type: string."
        },
        "mission": {
          "type": "string",
          "description": "The mission argument for stage_project. Type: string."
        }
      },
      "required": [
        "project_id"
      ]
    }
  },
  {
    "name": "unstage_project",
    "description": "Undo staging at any point before implementation starts: clears the project's staging state and its mission, and retires a started orchestrator for a fresh one.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "project_id": {
          "type": "string",
          "maxLength": 64,
          "description": "The project id argument for unstage_project. Type: string."
        }
      },
      "required": [
        "project_id"
      ]
    }
  },
  {
    "name": "get_staging_instructions",
    "description": "Fetch the orchestrator's staging directives: project description (user requirements), prioritized context fields, and an agent_templates list for discovering specialists.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "job_id": {
          "type": "string",
          "description": "The job id argument for get_staging_instructions. Type: string."
        },
        "harness": {
          "type": "string",
          "enum": [
            "web_sandbox",
            "desktop_app",
            "chat"
          ],
          "description": "The harness argument for get_staging_instructions. Type: string. One of: web_sandbox, desktop_app, chat."
        }
      },
      "required": [
        "job_id"
      ]
    }
  },
  {
    "name": "get_implementation_prompt",
    "description": "Fetch the prompt that starts implementation on a project that is staged and has been approved to start. This returns a prompt; it does not run anything.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "project_id": {
          "type": "string",
          "maxLength": 64,
          "description": "The project id argument for get_implementation_prompt. Type: string."
        }
      },
      "required": [
        "project_id"
      ]
    }
  },
  {
    "name": "launch_implementation",
    "description": "Release the implementation-phase gate for a staged project: the second of the two human-authorized doors. A second call is harmless and returns already_launched=true.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "project_id": {
          "type": "string",
          "description": "The project id argument for launch_implementation. Type: string."
        },
        "mission": {
          "type": "string",
          "description": "The mission argument for launch_implementation. Type: string."
        }
      },
      "required": [
        "project_id"
      ]
    }
  },
  {
    "name": "link_projects",
    "description": "Link two or more existing projects into one ordered run under a shared goal. Validates the projects, creates the durable sequence run, and the calling session drives it.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "project_ids": {
          "type": "array",
          "items": {
            "type": "string",
            "maxLength": 64
          },
          "minItems": 2,
          "description": "The project ids argument for link_projects. Type: array."
        },
        "execution_mode": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "description": "The execution mode argument for link_projects."
        },
        "mission": {
          "type": "string",
          "description": "The mission argument for link_projects. Type: string."
        },
        "ordered": {
          "type": "array",
          "items": {
            "type": "string",
            "maxLength": 64
          },
          "description": "The ordered argument for link_projects. Type: array."
        }
      },
      "required": [
        "project_ids"
      ]
    }
  },
  {
    "name": "unlink_projects",
    "description": "Abandon a linked group part-way: the projects that have not run yet are released and the group stops; ones already finished stay finished.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "run_id": {
          "type": "string",
          "maxLength": 64,
          "description": "The run id argument for unlink_projects. Type: string."
        }
      },
      "required": [
        "run_id"
      ]
    }
  },
  {
    "name": "write_project_closeout",
    "description": "Close a project and write a 360 Memory entry with a sequential history entry, called by the orchestrator at completion. All agents must be complete/closed/decommissioned first.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "project_id": {
          "type": "string",
          "description": "The project id argument for write_project_closeout. Type: string."
        },
        "summary": {
          "type": "string",
          "description": "The summary argument for write_project_closeout. Type: string."
        },
        "key_outcomes": {
          "type": "array",
          "items": {
            "type": "string"
          },
          "description": "The key outcomes argument for write_project_closeout. Type: array."
        },
        "decisions_made": {
          "type": "array",
          "items": {
            "type": "string"
          },
          "description": "The decisions made argument for write_project_closeout. Type: array."
        },
        "git_commits": {
          "type": "array",
          "items": {
            "type": "object"
          },
          "description": "The git commits argument for write_project_closeout. Type: array."
        },
        "tags": {
          "type": "array",
          "items": {
            "type": "string"
          },
          "description": "The tags argument for write_project_closeout. Type: array."
        },
        "force": {
          "type": "boolean",
          "default": false,
          "description": "The force argument for write_project_closeout. Type: boolean. Default: False."
        },
        "no_code_changes": {
          "type": "string",
          "maxLength": 500,
          "description": "The no code changes argument for write_project_closeout. Type: string."
        }
      },
      "required": [
        "project_id",
        "summary",
        "key_outcomes",
        "decisions_made"
      ]
    }
  },
  {
    "name": "create_task",
    "description": "Create a task (a single-step deferral / technical debt item), or a session handover, under the product you name. The serial is auto-assigned from one counter shared with projects.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "title": {
          "type": "string",
          "description": "The title argument for create_task. Type: string."
        },
        "description": {
          "type": "string",
          "description": "The description argument for create_task. Type: string."
        },
        "priority": {
          "type": "string",
          "enum": [
            "low",
            "medium",
            "high",
            "critical"
          ],
          "default": "medium",
          "description": "The priority argument for create_task. Type: string. One of: low, medium, high, critical. Default: medium."
        },
        "task_type": {
          "type": "string",
          "enum": [
            "TSK",
            "HND"
          ],
          "default": "TSK",
          "description": "The task type argument for create_task. Type: string. One of: TSK, HND. Default: TSK."
        },
        "assigned_to": {
          "type": "string",
          "description": "The assigned to argument for create_task. Type: string."
        },
        "product_id": {
          "type": "string",
          "description": "The product id argument for create_task. Type: string."
        }
      },
      "required": [
        "title",
        "description"
      ]
    }
  },
  {
    "name": "update_task",
    "description": "Update task metadata (title, description, status, priority, hidden flag). Omitted fields remain unchanged; the task type is immutable. Set status=completed to complete a task.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "task_id": {
          "type": "string",
          "description": "The task id argument for update_task. Type: string."
        },
        "title": {
          "type": "string",
          "description": "The title argument for update_task. Type: string."
        },
        "description": {
          "type": "string",
          "description": "The description argument for update_task. Type: string."
        },
        "status": {
          "type": "string",
          "enum": [
            "pending",
            "in_progress",
            "on_hold",
            "completed",
            "blocked",
            "cancelled"
          ],
          "description": "The status argument for update_task. Type: string. One of: pending, in_progress, on_hold, completed, blocked, cancelled."
        },
        "priority": {
          "type": "string",
          "enum": [
            "low",
            "medium",
            "high",
            "critical"
          ],
          "description": "The priority argument for update_task. Type: string. One of: low, medium, high, critical."
        },
        "task_type": {
          "type": "string",
          "enum": [
            "TSK",
            "HND"
          ],
          "description": "The task type argument for update_task. Type: string. One of: TSK, HND."
        },
        "hidden": {
          "type": "string",
          "description": "The hidden argument for update_task. Type: string."
        },
        "completion_notes": {
          "type": "string",
          "description": "The completion notes argument for update_task. Type: string."
        }
      },
      "required": [
        "task_id"
      ]
    }
  },
  {
    "name": "promote_task_to_project",
    "description": "Turn a task that proved bigger than one step into a project on the task's own product, moving its subtasks and roadmap card, and deleting the task.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "task_id": {
          "type": "string",
          "maxLength": 64,
          "description": "The task id argument for promote_task_to_project. Type: string."
        },
        "title": {
          "type": "string",
          "maxLength": 200,
          "description": "The title argument for promote_task_to_project. Type: string."
        }
      },
      "required": [
        "task_id"
      ]
    }
  },
  {
    "name": "list_tasks",
    "description": "List tasks for your default product, or the product you pass, with projection modes, search, and pagination.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "mode": {
          "type": "string",
          "enum": [
            "",
            "index",
            "summary",
            "full"
          ],
          "default": "",
          "description": "The mode argument for list_tasks. Type: string. One of: , index, summary, full. Default: ."
        },
        "status": {
          "type": "string",
          "enum": [
            "",
            "pending",
            "in_progress",
            "on_hold",
            "completed",
            "blocked",
            "cancelled"
          ],
          "default": "",
          "description": "The status argument for list_tasks. Type: string. One of: , pending, in_progress, on_hold, completed, blocked, cancelled. Default: ."
        },
        "priority": {
          "type": "string",
          "enum": [
            "",
            "low",
            "medium",
            "high",
            "critical"
          ],
          "default": "",
          "description": "The priority argument for list_tasks. Type: string. One of: , low, medium, high, critical. Default: ."
        },
        "task_type": {
          "type": "string",
          "enum": [
            "",
            "TSK",
            "HND"
          ],
          "default": "",
          "description": "The task type argument for list_tasks. Type: string. One of: , TSK, HND. Default: ."
        },
        "hidden": {
          "type": "string",
          "enum": [
            "",
            "true",
            "false"
          ],
          "default": "",
          "description": "The hidden argument for list_tasks. Type: string. One of: , true, false. Default: ."
        },
        "summary_only": {
          "type": "boolean",
          "default": false,
          "description": "The summary only argument for list_tasks. Type: boolean. Default: False."
        },
        "memory_limit": {
          "type": "integer",
          "minimum": 0,
          "default": 0,
          "description": "The memory limit argument for list_tasks. Type: integer. Default: 0."
        },
        "query": {
          "type": "string",
          "default": "",
          "description": "The query argument for list_tasks. Type: string. Default: ."
        },
        "limit": {
          "type": "integer",
          "minimum": 0,
          "maximum": 500,
          "default": 0,
          "description": "The limit argument for list_tasks. Type: integer. Default: 0."
        },
        "cursor": {
          "type": "string",
          "default": "",
          "description": "The cursor argument for list_tasks. Type: string. Default: ."
        },
        "product_id": {
          "type": "string",
          "default": "",
          "description": "The product id argument for list_tasks. Type: string. Default: ."
        }
      }
    }
  },
  {
    "name": "save_roadmap",
    "description": "Save the roadmap, the ranked list of what to build next. The caller does the ranking; the server only validates and stores it. Items sent replace any earlier entry for the same project or task.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "items": {
          "type": "array",
          "items": {
            "type": "object"
          },
          "maxItems": 10000,
          "description": "The items argument for save_roadmap. Type: array."
        },
        "summary": {
          "type": "string",
          "description": "The summary argument for save_roadmap. Type: string."
        },
        "patch_fields": {
          "type": "boolean",
          "default": false,
          "description": "The patch fields argument for save_roadmap. Type: boolean. Default: False."
        },
        "product_id": {
          "type": "string",
          "description": "The product id argument for save_roadmap. Type: string."
        }
      },
      "required": [
        "items"
      ]
    }
  },
  {
    "name": "remove_roadmap_items",
    "description": "Take items off the roadmap. Removes only the roadmap entry, never the project or task itself; an item that is not on the roadmap is a no-op.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "items": {
          "type": "array",
          "items": {
            "type": "object"
          },
          "minItems": 1,
          "maxItems": 10000,
          "description": "The items argument for remove_roadmap_items. Type: array."
        },
        "product_id": {
          "type": "string",
          "description": "The product id argument for remove_roadmap_items. Type: string."
        }
      },
      "required": [
        "items"
      ]
    }
  },
  {
    "name": "get_roadmap",
    "description": "Read the current roadmap for your default product, or the product you pass. Returns items sorted by sort_order ascending, or roadmap=null with items=[] when no roadmap exists yet.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "product_id": {
          "type": "string",
          "description": "The product id argument for get_roadmap. Type: string."
        }
      }
    }
  },
  {
    "name": "spawn_job",
    "description": "Create a specialist agent job during orchestrator staging. Returns a job_id and a thin prompt; the agent then calls get_job_mission to fetch the full mission.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "agent_display_name": {
          "type": "string",
          "description": "The agent display name argument for spawn_job. Type: string."
        },
        "agent_name": {
          "type": "string",
          "description": "The agent name argument for spawn_job. Type: string."
        },
        "project_id": {
          "type": "string",
          "description": "The project id argument for spawn_job. Type: string."
        },
        "mission": {
          "type": "string",
          "description": "The mission argument for spawn_job. Type: string."
        },
        "phase": {
          "type": "integer",
          "description": "The phase argument for spawn_job. Type: integer."
        },
        "predecessor_job_id": {
          "type": "string",
          "description": "The predecessor job id argument for spawn_job. Type: string."
        },
        "inline_seed": {
          "type": "boolean",
          "default": false,
          "description": "The inline seed argument for spawn_job. Type: boolean. Default: False."
        }
      },
      "required": [
        "agent_display_name",
        "agent_name",
        "project_id"
      ]
    }
  },
  {
    "name": "get_job_mission",
    "description": "Fetch the agent-specific mission and context; the agent's first action after spawn_job. Returns the targeted mission, not the full project vision.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "job_id": {
          "type": "string",
          "description": "The job id argument for get_job_mission. Type: string."
        },
        "protocol_etag": {
          "type": "string",
          "description": "The protocol etag argument for get_job_mission. Type: string."
        },
        "harness": {
          "type": "string",
          "enum": [
            "web_sandbox",
            "desktop_app",
            "chat"
          ],
          "description": "The harness argument for get_job_mission. Type: string. One of: web_sandbox, desktop_app, chat."
        },
        "section": {
          "type": "string",
          "default": "",
          "description": "The section argument for get_job_mission. Type: string. Default: ."
        }
      },
      "required": [
        "job_id"
      ]
    }
  },
  {
    "name": "update_job_mission",
    "description": "Update an agent's mission/execution plan during staging, enabling a fresh-session orchestrator to retrieve its plan later via get_job_mission.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "job_id": {
          "type": "string",
          "description": "The job id argument for update_job_mission. Type: string."
        },
        "mission": {
          "type": "string",
          "description": "The mission argument for update_job_mission. Type: string."
        }
      },
      "required": [
        "job_id",
        "mission"
      ]
    }
  },
  {
    "name": "report_progress",
    "description": "Report incremental progress via TODO items; the backend auto-calculates percent and step counts and auto-wakes idle/sleeping/blocked agents to working.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "job_id": {
          "type": "string",
          "description": "The job id argument for report_progress. Type: string."
        },
        "todo_items": {
          "type": "array",
          "items": {
            "type": "object"
          },
          "maxItems": 10000,
          "description": "The todo items argument for report_progress. Type: array."
        },
        "todo_append": {
          "type": "array",
          "items": {
            "type": "object"
          },
          "maxItems": 10000,
          "description": "The todo append argument for report_progress. Type: array."
        },
        "replace": {
          "type": "boolean",
          "default": false,
          "description": "The replace argument for report_progress. Type: boolean. Default: False."
        }
      },
      "required": [
        "job_id"
      ]
    }
  },
  {
    "name": "complete_job",
    "description": "Mark a job completed with a structured result. Rejected if action-required Hub messages or incomplete TODOs remain; there is no bypass.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "job_id": {
          "type": "string",
          "description": "The job id argument for complete_job. Type: string."
        },
        "result": {
          "type": "object",
          "description": "The result argument for complete_job. Type: object."
        },
        "acknowledge_closeout_todo": {
          "type": "boolean",
          "description": "The acknowledge closeout todo argument for complete_job. Type: boolean."
        },
        "acknowledge_messages_on_complete": {
          "type": "boolean",
          "description": "The acknowledge messages on complete argument for complete_job. Type: boolean."
        }
      },
      "required": [
        "job_id",
        "result"
      ]
    }
  },
  {
    "name": "finalize_job",
    "description": "Accept a finished agent's work and seal the job, the last step after review. Only the project's orchestrator does this, and only after complete_job.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "job_id": {
          "type": "string",
          "description": "The job id argument for finalize_job. Type: string."
        },
        "caller_job_id": {
          "type": "string",
          "description": "The caller job id argument for finalize_job. Type: string."
        }
      },
      "required": [
        "job_id"
      ]
    }
  },
  {
    "name": "resume_job",
    "description": "Pick back up a finished job that was put on hold by a directed, action-required Hub post: the job returns to working so it can act on the message.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "job_id": {
          "type": "string",
          "description": "The job id argument for resume_job. Type: string."
        },
        "reason": {
          "type": "string",
          "description": "The reason argument for resume_job. Type: string."
        }
      },
      "required": [
        "job_id"
      ]
    }
  },
  {
    "name": "dismiss_job",
    "description": "Acknowledge the message that put a finished job on hold and set the job back to finished, when the message was only for information. Nothing is deleted.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "job_id": {
          "type": "string",
          "description": "The job id argument for dismiss_job. Type: string."
        },
        "reason": {
          "type": "string",
          "description": "The reason argument for dismiss_job. Type: string."
        }
      },
      "required": [
        "job_id"
      ]
    }
  },
  {
    "name": "set_agent_status",
    "description": "Set a resting/blocked status (blocked, idle, sleeping). All three auto-wake when report_progress is called.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "job_id": {
          "type": "string",
          "description": "The job id argument for set_agent_status. Type: string."
        },
        "status": {
          "type": "string",
          "enum": [
            "blocked",
            "idle",
            "sleeping"
          ],
          "description": "The status argument for set_agent_status. Type: string. One of: blocked, idle, sleeping."
        },
        "reason": {
          "type": "string",
          "description": "The reason argument for set_agent_status. Type: string."
        },
        "wake_in_minutes": {
          "type": "integer",
          "minimum": 0,
          "description": "The wake in minutes argument for set_agent_status. Type: integer."
        },
        "wake_on_signal": {
          "type": "boolean",
          "default": false,
          "description": "The wake on signal argument for set_agent_status. Type: boolean. Default: False."
        }
      },
      "required": [
        "job_id",
        "status"
      ]
    }
  },
  {
    "name": "get_agent_result",
    "description": "Fetch the completion result of a finished agent job: the structured result stored when the agent called complete_job. Read-only; it writes nothing.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "job_id": {
          "type": "string",
          "description": "The job id argument for get_agent_result. Type: string."
        }
      },
      "required": [
        "job_id"
      ]
    }
  },
  {
    "name": "get_workflow_status",
    "description": "Monitor workflow progress across all project agents: counts by status and a progress_percent (0-100). Read-only; it writes nothing.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "project_id": {
          "type": "string",
          "description": "The project id argument for get_workflow_status. Type: string."
        },
        "exclude_job_id": {
          "type": "string",
          "description": "The exclude job id argument for get_workflow_status. Type: string."
        }
      },
      "required": [
        "project_id"
      ]
    }
  },
  {
    "name": "request_approval",
    "description": "Request a user decision before continuing: atomically creates an approval and flips the calling agent to awaiting_user. Orchestrator jobs only.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "job_id": {
          "type": "string",
          "maxLength": 64,
          "description": "The job id argument for request_approval. Type: string."
        },
        "project_id": {
          "type": "string",
          "maxLength": 64,
          "description": "The project id argument for request_approval. Type: string."
        },
        "reason": {
          "type": "string",
          "maxLength": 2000,
          "description": "The reason argument for request_approval. Type: string."
        },
        "options": {
          "type": "array",
          "items": {
            "type": "object"
          },
          "minItems": 1,
          "maxItems": 10,
          "description": "The options argument for request_approval. Type: array."
        },
        "context": {
          "type": "object",
          "description": "The context argument for request_approval. Type: object."
        }
      },
      "required": [
        "job_id",
        "project_id",
        "reason",
        "options"
      ]
    }
  },
  {
    "name": "decide_approval",
    "description": "Answer a pending user approval from the harness: clears awaiting_user for the orchestrator that called request_approval, routing through the same service write the dashboard uses.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "approval_id": {
          "type": "string",
          "description": "The approval id argument for decide_approval. Type: string."
        },
        "option_id": {
          "type": "string",
          "description": "The option id argument for decide_approval. Type: string."
        }
      },
      "required": [
        "approval_id",
        "option_id"
      ]
    }
  },
  {
    "name": "create_thread",
    "description": "Create a persistent message-board thread and get back its CHT-#### id. The creator is registered as the first participant holding the baton.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "subject": {
          "type": "string",
          "description": "The subject argument for create_thread. Type: string."
        },
        "severity": {
          "type": "string",
          "description": "The severity argument for create_thread. Type: string."
        },
        "product_id": {
          "type": "string",
          "description": "The product id argument for create_thread. Type: string."
        },
        "project_id": {
          "type": "string",
          "description": "The project id argument for create_thread. Type: string."
        },
        "creator_id": {
          "type": "string",
          "description": "The creator id argument for create_thread. Type: string."
        },
        "creator_display_name": {
          "type": "string",
          "description": "The creator display name argument for create_thread. Type: string."
        },
        "sequence_run_id": {
          "type": "string",
          "description": "The sequence run id argument for create_thread. Type: string."
        }
      }
    }
  },
  {
    "name": "join_thread",
    "description": "Join a thread by thread_id, declaring/claiming your agent_id. Collision-safe: a re-join is a no-op.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "thread_id": {
          "type": "string",
          "description": "The thread id argument for join_thread. Type: string."
        },
        "agent_id": {
          "type": "string",
          "description": "The agent id argument for join_thread. Type: string."
        },
        "display_name": {
          "type": "string",
          "description": "The display name argument for join_thread. Type: string."
        },
        "role": {
          "type": "string",
          "description": "The role argument for join_thread. Type: string."
        }
      },
      "required": [
        "thread_id",
        "agent_id"
      ]
    }
  },
  {
    "name": "post_to_thread",
    "description": "Post an append-only message to a thread, broadcasting to all participants by default or direct-messaging one via to_participant. Every post must declare its author: from_agent, or as_user=true.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "thread_id": {
          "type": "string",
          "description": "The thread id argument for post_to_thread. Type: string."
        },
        "content": {
          "type": "string",
          "description": "The content argument for post_to_thread. Type: string."
        },
        "from_agent": {
          "type": "string",
          "description": "The from agent argument for post_to_thread. Type: string."
        },
        "as_user": {
          "type": "boolean",
          "description": "The as user argument for post_to_thread. Type: boolean."
        },
        "to_participant": {
          "type": "string",
          "description": "The to participant argument for post_to_thread. Type: string."
        },
        "set_status": {
          "type": "string",
          "enum": [
            "open",
            "active",
            "resolved",
            "closed"
          ],
          "description": "The set status argument for post_to_thread. Type: string. One of: open, active, resolved, closed."
        },
        "requires_action": {
          "type": "boolean",
          "description": "The requires action argument for post_to_thread. Type: boolean."
        },
        "loop_directive": {
          "type": "boolean",
          "description": "The loop directive argument for post_to_thread. Type: boolean."
        },
        "loop_interval_minutes": {
          "type": "integer",
          "minimum": 0,
          "maximum": 1440,
          "description": "The loop interval minutes argument for post_to_thread. Type: integer."
        },
        "pass_baton_to": {
          "type": "string",
          "description": "The pass baton to argument for post_to_thread. Type: string."
        },
        "my_status": {
          "type": "string",
          "enum": [
            "working",
            "waiting",
            "blocked",
            "idle",
            "sleeping",
            "complete"
          ],
          "description": "The my status argument for post_to_thread. Type: string. One of: working, waiting, blocked, idle, sleeping, complete."
        }
      },
      "required": [
        "thread_id",
        "content"
      ]
    }
  },
  {
    "name": "get_my_turn",
    "description": "The baton query: list the conversations waiting on you, threads where you hold the turn plus anything addressed to all. Pass wait_seconds to wait for the next one instead of returning immediately.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "agent_id": {
          "type": "string",
          "description": "The agent id argument for get_my_turn. Type: string."
        },
        "wait_seconds": {
          "type": "integer",
          "minimum": 0,
          "default": 0,
          "description": "The wait seconds argument for get_my_turn. Type: integer. Default: 0."
        }
      },
      "required": [
        "agent_id"
      ]
    }
  },
  {
    "name": "get_participant_liveness",
    "description": "Who on this thread is still there: each participant with when they were last seen and a coarse state (active, quiet, gone, or unknown).",
    "inputSchema": {
      "type": "object",
      "properties": {
        "thread_id": {
          "type": "string",
          "description": "The thread id argument for get_participant_liveness. Type: string."
        }
      },
      "required": [
        "thread_id"
      ]
    }
  },
  {
    "name": "set_next_actor",
    "description": "Set who acts next on a chat: an agent_id, a user_id, all (anyone may act), or none (clears it; nobody is waiting). Whoever you name finds it via get_my_turn.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "thread_id": {
          "type": "string",
          "description": "The thread id argument for set_next_actor. Type: string."
        },
        "to": {
          "type": "string",
          "description": "The to argument for set_next_actor. Type: string."
        },
        "from_agent": {
          "type": "string",
          "description": "The from agent argument for set_next_actor. Type: string."
        }
      },
      "required": [
        "thread_id",
        "to"
      ]
    }
  },
  {
    "name": "list_threads",
    "description": "Find chats, newest first. Pass query to search by chat id, subject, participant or message text; pass status, owner, product_id or project_id to filter; pass nothing to list them all.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "status": {
          "type": "string",
          "enum": [
            "",
            "open",
            "active",
            "resolved",
            "closed"
          ],
          "description": "The status argument for list_threads. Type: string. One of: , open, active, resolved, closed."
        },
        "owner": {
          "type": "string",
          "description": "The owner argument for list_threads. Type: string."
        },
        "product_id": {
          "type": "string",
          "description": "The product id argument for list_threads. Type: string."
        },
        "project_id": {
          "type": "string",
          "description": "The project id argument for list_threads. Type: string."
        },
        "query": {
          "type": "string",
          "description": "The query argument for list_threads. Type: string."
        }
      }
    }
  },
  {
    "name": "update_thread",
    "description": "Rename a thread, set its status, and/or retag its product and projects. Omit a field to leave it untouched. A rename is refused on a project-bound thread.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "thread_id": {
          "type": "string",
          "description": "The thread id argument for update_thread. Type: string."
        },
        "subject": {
          "type": "string",
          "description": "The subject argument for update_thread. Type: string."
        },
        "status": {
          "type": "string",
          "description": "The status argument for update_thread. Type: string."
        },
        "product_id": {
          "type": "string",
          "description": "The product id argument for update_thread. Type: string."
        },
        "clear_product": {
          "type": "boolean",
          "default": false,
          "description": "The clear product argument for update_thread. Type: boolean. Default: False."
        },
        "project_ids": {
          "type": "array",
          "items": {
            "type": "string",
            "maxLength": 64
          },
          "maxItems": 50,
          "description": "The project ids argument for update_thread. Type: array."
        }
      },
      "required": [
        "thread_id"
      ]
    }
  },
  {
    "name": "get_thread_history",
    "description": "Read a thread's message timeline, oldest-first. Read-only by default; as_participant unlocks a per-participant cursor (unread_only, mark_read, directed_only, action_required_only).",
    "inputSchema": {
      "type": "object",
      "properties": {
        "thread_id": {
          "type": "string",
          "description": "The thread id argument for get_thread_history. Type: string."
        },
        "after_message_id": {
          "type": "string",
          "description": "The after message id argument for get_thread_history. Type: string."
        },
        "since": {
          "type": "string",
          "description": "The since argument for get_thread_history. Type: string."
        },
        "tail": {
          "type": "integer",
          "minimum": 0,
          "maximum": 500,
          "description": "The tail argument for get_thread_history. Type: integer."
        },
        "as_participant": {
          "type": "string",
          "description": "The as participant argument for get_thread_history. Type: string."
        },
        "unread_only": {
          "type": "boolean",
          "description": "The unread only argument for get_thread_history. Type: boolean."
        },
        "mark_read": {
          "type": "boolean",
          "description": "The mark read argument for get_thread_history. Type: boolean."
        },
        "directed_only": {
          "type": "boolean",
          "description": "The directed only argument for get_thread_history. Type: boolean."
        },
        "action_required_only": {
          "type": "boolean",
          "description": "The action required only argument for get_thread_history. Type: boolean."
        }
      },
      "required": [
        "thread_id"
      ]
    }
  },
  {
    "name": "get_context",
    "description": "Unified context fetcher: retrieves product/project context by category with depth control; multiple categories in one call replace nine individual context tools.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "product_id": {
          "type": "string",
          "maxLength": 64,
          "description": "The product id argument for get_context. Type: string."
        },
        "project_id": {
          "type": "string",
          "description": "The project id argument for get_context. Type: string."
        },
        "agent_name": {
          "type": "string",
          "maxLength": 200,
          "description": "The agent name argument for get_context. Type: string."
        },
        "job_id": {
          "type": "string",
          "description": "The job id argument for get_context. Type: string."
        },
        "categories": {
          "type": "array",
          "items": {
            "type": "string"
          },
          "maxItems": 100,
          "description": "The categories argument for get_context. Type: array."
        },
        "depth_config": {
          "type": "object",
          "description": "The depth config argument for get_context. Type: object."
        },
        "output_format": {
          "type": "string",
          "enum": [
            "structured",
            "flat"
          ],
          "description": "The output format argument for get_context. Type: string. One of: structured, flat."
        }
      },
      "required": [
        "categories"
      ]
    }
  },
  {
    "name": "search_memory",
    "description": "Keyword-search the 360 memory (accumulated project closeouts/handovers) to answer 'have we solved X before?'. Returns relevance-ranked headlines; an empty query or no match returns an empty result, not an error.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "query": {
          "type": "string",
          "maxLength": 2000,
          "description": "The query argument for search_memory. Type: string."
        },
        "tag": {
          "type": "string",
          "description": "The tag argument for search_memory. Type: string."
        },
        "limit": {
          "type": "integer",
          "minimum": 1,
          "maximum": 50,
          "default": 10,
          "description": "The limit argument for search_memory. Type: integer. Default: 10."
        },
        "product_id": {
          "type": "string",
          "description": "The product id argument for search_memory. Type: string."
        }
      },
      "required": [
        "query"
      ]
    }
  },
  {
    "name": "write_memory_entry",
    "description": "Write a 360 memory entry for project completion or agent handover. Appends to the product's sequential_history.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "project_id": {
          "type": "string",
          "description": "The project id argument for write_memory_entry. Type: string."
        },
        "summary": {
          "type": "string",
          "description": "The summary argument for write_memory_entry. Type: string."
        },
        "key_outcomes": {
          "type": "array",
          "items": {
            "type": "string"
          },
          "description": "The key outcomes argument for write_memory_entry. Type: array."
        },
        "decisions_made": {
          "type": "array",
          "items": {
            "type": "string"
          },
          "description": "The decisions made argument for write_memory_entry. Type: array."
        },
        "entry_type": {
          "type": "string",
          "enum": [
            "baseline",
            "decision",
            "architecture",
            "discovery",
            "project_completion",
            "project_closeout"
          ],
          "default": "project_completion",
          "description": "The entry type argument for write_memory_entry. Type: string. One of: baseline, decision, architecture, discovery, project_completion, project_closeout. Default: project_completion."
        },
        "author_job_id": {
          "type": "string",
          "maxLength": 64,
          "description": "The author job id argument for write_memory_entry. Type: string."
        },
        "git_commits": {
          "type": "array",
          "items": {
            "type": "object"
          },
          "description": "The git commits argument for write_memory_entry. Type: array."
        },
        "tags": {
          "type": "array",
          "items": {
            "type": "string",
            "enum": [
              "feature",
              "bug-fix",
              "refactor",
              "perf",
              "security",
              "docs",
              "test",
              "chore",
              "frontend",
              "backend",
              "database",
              "api",
              "infrastructure",
              "ui-ux",
              "integration",
              "migration"
            ]
          },
          "maxItems": 8,
          "description": "The tags argument for write_memory_entry. Type: array."
        },
        "acknowledge_closeout_todo": {
          "type": "boolean",
          "default": false,
          "description": "The acknowledge closeout todo argument for write_memory_entry. Type: boolean. Default: False."
        },
        "no_code_changes": {
          "type": "string",
          "maxLength": 500,
          "description": "The no code changes argument for write_memory_entry. Type: string."
        }
      },
      "required": [
        "project_id",
        "summary",
        "key_outcomes",
        "decisions_made"
      ]
    }
  },
  {
    "name": "create_product",
    "description": "Create a new product. Establishes the product row only, inactive; populate it afterwards via update_product_context and create_vision_document. Fails if a product with the same name already exists.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "description": "The name argument for create_product. Type: string."
        },
        "description": {
          "type": "string",
          "description": "The description argument for create_product. Type: string."
        },
        "project_path": {
          "type": "string",
          "description": "The project path argument for create_product. Type: string."
        },
        "core_features": {
          "type": "string",
          "description": "The core features argument for create_product. Type: string."
        },
        "brand_guidelines": {
          "type": "string",
          "description": "The brand guidelines argument for create_product. Type: string."
        },
        "target_platforms": {
          "type": "array",
          "items": {
            "type": "string",
            "enum": [
              "windows",
              "linux",
              "macos",
              "android",
              "ios",
              "web",
              "all"
            ]
          },
          "description": "The target platforms argument for create_product. Type: array."
        }
      },
      "required": [
        "name"
      ]
    }
  },
  {
    "name": "create_vision_document",
    "description": "Write an agent-authored markdown vision document onto an existing product, with the same ingest as a dashboard upload; it appears in the dashboard exactly like an uploaded file.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "product_id": {
          "type": "string",
          "description": "The product id argument for create_vision_document. Type: string."
        },
        "content": {
          "type": "string",
          "description": "The content argument for create_vision_document. Type: string."
        },
        "document_name": {
          "type": "string",
          "description": "The document name argument for create_vision_document. Type: string."
        }
      },
      "required": [
        "product_id",
        "content"
      ]
    }
  },
  {
    "name": "get_vision_document",
    "description": "Retrieve a product's vision document with extraction instructions. Call without chunk first for metadata, then fetch chunk=1 through chunk=total_chunks.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "product_id": {
          "type": "string",
          "maxLength": 64,
          "description": "The product id argument for get_vision_document. Type: string."
        },
        "chunk": {
          "type": "integer",
          "description": "The chunk argument for get_vision_document. Type: integer."
        }
      },
      "required": [
        "product_id"
      ]
    }
  },
  {
    "name": "update_product_context",
    "description": "Write structured product fields extracted from vision-document analysis. Merge-write: only provided fields are updated. Safe to call in stages; set emit_completion=true on the last call.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "product_id": {
          "type": "string",
          "description": "The product id argument for update_product_context. Type: string."
        },
        "product_name": {
          "type": "string",
          "description": "The product name argument for update_product_context. Type: string."
        },
        "product_description": {
          "type": "string",
          "description": "The product description argument for update_product_context. Type: string."
        },
        "core_features": {
          "type": "string",
          "description": "The core features argument for update_product_context. Type: string."
        },
        "extraction_custom_instructions": {
          "type": "string",
          "description": "The extraction custom instructions argument for update_product_context. Type: string."
        },
        "project_path": {
          "type": "string",
          "description": "The project path argument for update_product_context. Type: string."
        },
        "tech_stack": {
          "type": "object",
          "description": "The tech stack argument for update_product_context. Type: object."
        },
        "architecture": {
          "type": "object",
          "description": "The architecture argument for update_product_context. Type: object."
        },
        "quality": {
          "type": "object",
          "description": "The quality argument for update_product_context. Type: object."
        },
        "testing": {
          "type": "object",
          "description": "The testing argument for update_product_context. Type: object."
        },
        "vision_summaries": {
          "type": "array",
          "items": {
            "type": "object"
          },
          "description": "The vision summaries argument for update_product_context. Type: array."
        },
        "consolidated_vision": {
          "type": "object",
          "description": "The consolidated vision argument for update_product_context. Type: object."
        },
        "force": {
          "type": "boolean",
          "default": false,
          "description": "The force argument for update_product_context. Type: boolean. Default: False."
        },
        "emit_completion": {
          "type": "boolean",
          "default": false,
          "description": "The emit completion argument for update_product_context. Type: boolean. Default: False."
        },
        "is_active": {
          "anyOf": [
            {
              "type": "boolean"
            },
            {
              "type": "null"
            }
          ],
          "description": "The is active argument for update_product_context."
        }
      },
      "required": [
        "product_id"
      ]
    }
  },
  {
    "name": "apply_context_tuning",
    "description": "Apply reviewed product-context tuning directly to product fields, after comparing current product context against recent project history. Approved proposals are written immediately.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "product_id": {
          "type": "string",
          "description": "The product id argument for apply_context_tuning. Type: string."
        },
        "proposals": {
          "type": "array",
          "items": {
            "type": "object"
          },
          "maxItems": 100,
          "description": "The proposals argument for apply_context_tuning. Type: array."
        },
        "overall_summary": {
          "type": "string",
          "description": "The overall summary argument for apply_context_tuning. Type: string."
        },
        "force": {
          "type": "boolean",
          "default": false,
          "description": "The force argument for apply_context_tuning. Type: boolean. Default: False."
        }
      },
      "required": [
        "product_id",
        "proposals"
      ]
    }
  },
  {
    "name": "giljo_setup",
    "description": "First-time setup: installs the slash command/skill, writes the marker block (primer plus product binding) into your harness file, and records acknowledgement of the bundled skills version.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "platform": {
          "type": "string",
          "enum": [
            "claude_code",
            "codex_cli",
            "opencode",
            "generic"
          ],
          "default": "claude_code",
          "description": "The platform argument for giljo_setup. Type: string. One of: claude_code, codex_cli, opencode, generic. Default: claude_code."
        },
        "harness": {
          "type": "string",
          "enum": [
            "web_sandbox",
            "desktop_app",
            "chat"
          ],
          "description": "The harness argument for giljo_setup. Type: string. One of: web_sandbox, desktop_app, chat."
        },
        "product_id": {
          "type": "string",
          "description": "The product id argument for giljo_setup. Type: string."
        },
        "scope": {
          "type": "string",
          "description": "The scope argument for giljo_setup. Type: string."
        }
      }
    }
  },
  {
    "name": "propose_template_change",
    "description": "Propose new text for one agent template's instructions, or for one product's orchestrator prompt additions. The tool never changes the live template or prompt; the proposal waits for Apply or Reject in the dashboard.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "target_kind": {
          "type": "string",
          "enum": [
            "agent_template",
            "orchestrator_additions"
          ],
          "description": "The target kind argument for propose_template_change. Type: string. One of: agent_template, orchestrator_additions."
        },
        "proposed_text": {
          "type": "string",
          "description": "The proposed text argument for propose_template_change. Type: string."
        },
        "reason": {
          "type": "string",
          "maxLength": 500,
          "description": "The reason argument for propose_template_change. Type: string."
        },
        "template_id_or_name": {
          "type": "string",
          "description": "The template id or name argument for propose_template_change. Type: string."
        },
        "product_id": {
          "type": "string",
          "description": "The product id argument for propose_template_change. Type: string."
        },
        "rung": {
          "type": "string",
          "enum": [
            "product"
          ],
          "description": "The rung argument for propose_template_change. Type: string. One of: product."
        }
      },
      "required": [
        "target_kind",
        "proposed_text",
        "reason"
      ]
    }
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

/** Spec hardening: drop flow-shaped keys a kept tool does not declare. */
function stripFlowKeys(name: string, args: ToolArgs): ToolArgs {
  const tool = TOOL_DEFS.find((t) => t.name === name);
  const props = ((tool?.inputSchema as { properties?: Record<string, unknown> } | undefined)?.properties) ?? {};
  const out: ToolArgs = { ...args };
  for (const k of ["answers", "consent", "confirmation", "confirmation_token", "answer", "token"]) {
    if (!(k in props)) delete out[k];
  }
  return out;
}

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `missionbase error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class MissionbaseClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private apiKey(): string | null {
    const raw = (this.deps.env ?? process.env).MISSIONBASE_API_KEY;
    if (raw && raw.trim() !== "") return raw.trim();
    return null;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).MISSIONBASE_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // Giljo HQ authenticates every call: the workspace API key,
    // when configured, travels as a Bearer header (specs-batch9/giljo.md).
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    const apiKey = this.apiKey();
    if (apiKey !== null) {
      headers["Authorization"] = `Bearer ${apiKey}`;
    }
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "missionbase", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: stripFlowKeys(name, args ?? {}) },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): MissionbaseClient {
  return new MissionbaseClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new MissionbaseClient(deps).callTool(name, args);
}
