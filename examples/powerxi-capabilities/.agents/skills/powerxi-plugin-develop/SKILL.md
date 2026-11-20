---
name: powerxi-plugin-develop
description: Develop or modify PowerXI code plugins using a local starter, wire platform capabilities, verify the package, and prepare a ZIP handoff. Use for plugin source development, not for configuring runtime skills, SOPs, or digital coworkers.
---

# Develop a PowerXI code plugin

Work in the plugin project selected by the user. Deliver runnable source, a plugin ZIP and an accurate verification/handoff report.

1. Read the project's `AGENTS.md` and the user's requirements. `DEVELOPMENT.md` is a requirements template; clarify only missing decisions that affect behavior, ownership or the required integration. For an existing plugin, preserve its id and established behavior unless the request changes them.
2. Use `docs/powerxi/INDEX.md` in the downloaded project to select the necessary reference; use installed SDK types for exact signatures. Read only references relevant to the chosen capabilities. In the PowerWiki source checkout, the same references are under `content/docs/developers/`.
3. Implement page, actions, shared types and manifest together. Platform calls run in server actions with the current `call`; browser code uses the parent-container channel. Choose the smallest capability/resource declarations that satisfy the request. List missing site resources instead of inventing bindings.
4. Exercise the changed local flow. Keep the mock/real distinction visible. When a capability needs parent-container support or database maintenance, document that integration separately from plugin code.
5. Run `bun run deliver` and inspect its exit status and generated `delivery-report.json`. Fix build or validation failures before presenting a package as ready. Static checks do not prove real permissions, model calls or application behavior.
6. Fill in `DELIVERY.md` with implemented features, output paths, actual checks, runtime requirements and remaining verification. Perform site configuration or publication only within the user's authorization and available platform interfaces.

The downloaded project includes this development skill locally. Do not upload it as a PowerXI runtime skill or include project instructions and credentials in the plugin ZIP.
