import type { PluginContext } from './plugin-context';

/** A SmartCal plugin contributes its behavior when installed on an engine. */
export interface SmartCalPlugin {
  /** Unique identifier used to deduplicate installed plugins. */
  readonly name: string;
  /**
   * Called EXACTLY ONCE during engine.use(plugin).
   * The plugin uses ctx to register its contributions.
   */
  install(ctx: PluginContext): void;
}
