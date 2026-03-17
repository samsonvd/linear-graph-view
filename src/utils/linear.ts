import {LinearClient} from "@linear/sdk";

export class LinearAdapter {
    readonly client: LinearClient;

    constructor(apiToken: string) {
        this.client = new LinearClient({ apiKey: apiToken})
    }

    async getProjectFromUrl(projectUrl: string) {
        const projectUrlParts = projectUrl.split("-")
        const projectId = projectUrlParts[projectUrlParts.length - 1]!
        return this.client.project(projectId);
    }

    // https://linear.app/innerworks/project/module-interdependency-for-inference-algorithms-6587472b7c2f
    async getIssuesForProject(projectId: string) {
        const issuesConnection = await this.client.issues({
            filter: {
                project: {
                    id: {
                        eq: projectId
                    }
                }
            }
        })
        const issues = issuesConnection.nodes
        while (issuesConnection.pageInfo.hasNextPage) {
            const moreIssues = await issuesConnection.fetchNext();
            issues.push(...moreIssues.nodes)
        }
        return issues
    }
}