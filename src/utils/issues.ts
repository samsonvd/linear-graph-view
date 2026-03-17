import type {LinearAdapter} from "./linear.ts";
import {type Issue, IssueRelation, type IssueRelationType, ProjectMilestone} from "@linear/sdk";

export type EnrichedIssue = {
    original: Issue,
    id: string,
    title: string,
    milestone?: ProjectMilestone,
    relations: {
        original: IssueRelation,
        id: string,
        relationType: IssueRelationType,
        title: string
    }[]
}

export async function getEnrichedIssuesForProjectUrl(linear: LinearAdapter, projectUrl: string): Promise<EnrichedIssue[]> {
    const project = await linear.getProjectFromUrl(projectUrl);
    const issues =  await linear.getIssuesForProject(project.id);

    return Promise.all(issues.map(async (issue) => {
        const relationConnection = await issue.relations()
        return {
            original: issue,
            id: issue.identifier,
            title: issue.title,
            milestone: await issue.projectMilestone,
            relations: await Promise.all(relationConnection.nodes.map(async (relation) => {
                const relatedIssue = await relation.relatedIssue!;
                return {
                    original: relation,
                    id: relatedIssue.identifier,
                    relationType: relation.type as IssueRelationType,
                    title: relatedIssue.title,
                }
            }))
        }
    }))
}