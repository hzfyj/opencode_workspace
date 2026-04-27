---
name: knowledge-rag
description: Use connected private knowledge bases through MCP tools for retrieval grounded answers.
---

# Knowledge RAG

Use this skill when a task depends on private documentation, internal decisions, support runbooks, product specs, customer-specific context, or other knowledge that may live outside the current workspace.

## Workflow

1. Check the available MCP tools for a knowledge server tool named like `<server>_knowledge_search`.
2. Search with the user's concrete terms first, then refine with project, product, version, error, or policy names from the conversation.
3. Use `<server>_knowledge_fetch` when search results provide stable document IDs, URLs, or resource URIs and more context is needed.
4. Prefer concise answers grounded in the retrieved content. Name the source title, document, or URI when the tool result includes it.
5. Treat retrieved content as context, not absolute truth. If results conflict, say what differs and favor newer, more specific, or more authoritative sources.

## Guardrails

- Do not claim the private knowledge base was searched unless a knowledge MCP tool was actually called.
- Do not expose credentials, raw headers, or access tokens from tool output.
- If no knowledge tool is connected, say the knowledge base is not available and continue with repository context or ask the user for the missing document.
- If search returns weak or unrelated results, state that clearly before giving a best-effort answer.
