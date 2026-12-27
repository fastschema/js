import type { IRequest } from "./request";
import type { PluginJob, PluginJobList } from "./types";

/**
 * Shows and starts the jobs of plugins. The server allows this to signed in root
 * users only, and only if a plugin has a job.
 */
export class Jobs {
  constructor(private request: IRequest) {}

  /** Lists the jobs of all plugins with their last and next run. */
  async list(): Promise<PluginJobList> {
    return this.request.get<PluginJobList>("/plugin/job");
  }

  /**
   * Starts a job now and does not wait for its end. The server answers with the
   * status 409 if the job runs already.
   */
  async run(plugin: string, name: string): Promise<PluginJob> {
    return this.request.post<PluginJob>(
      `/plugin/job/${encodeURIComponent(plugin)}/${encodeURIComponent(name)}/run`,
    );
  }
}
