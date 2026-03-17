import {LinearClient} from "@linear/sdk";

export class LinearAdapter {
    readonly client: LinearClient;

    constructor(apiToken: string) {
        this.client = new LinearClient({ apiKey: apiToken})
    }

    async getProjectFromUrl(projectUrl: string) {
        const url = new URL(projectUrl);
        const projectUrlParts = url.pathname.split("-")
        let projectId = projectUrlParts[projectUrlParts.length - 1]!
        if (projectId.includes("/")) {
            projectId = projectId.split("/")[0]!
        }
        // console.debug("Parsed project id", { projectId })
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