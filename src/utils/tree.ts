import type {EnrichedIssue} from "./issues.ts";

export type IssueTreeNode = {
    issue?: EnrichedIssue,
    children: IssueTreeNode[]
}

export function buildIssueTree(issues: EnrichedIssue[]): IssueTreeNode {
    const issuesById = new Map(issues.map((issue) => [issue.id, issue]));
    const childrenById = new Map<string, Set<string>>();
    const incomingCounts = new Map<string, number>(issues.map((issue) => [issue.id, 0]));

    const addEdge = (blockerId: string, blockedId: string) => {
        if (blockerId === blockedId) {
            return;
        }

        const blocker = issuesById.get(blockerId);
        const blocked = issuesById.get(blockedId);
        if (!blocker || !blocked) {
            return;
        }

        let children = childrenById.get(blockerId);
        if (!children) {
            children = new Set<string>();
            childrenById.set(blockerId, children);
        }

        if (children.has(blockedId)) {
            return;
        }

        children.add(blockedId);
        incomingCounts.set(blockedId, (incomingCounts.get(blockedId) ?? 0) + 1);
    };

    for (const issue of issues) {
        for (const relation of issue.relations) {
            const relationType = relation.relationType as string;

            if (relationType === "blocks") {
                addEdge(issue.id, relation.id);
            }

            if (relationType === "blockedBy") {
                addEdge(relation.id, issue.id);
            }
        }
    }

    const sortedIssues = [...issues].sort((a, b) => a.id.localeCompare(b.id));
    const rootIds = sortedIssues
        .map((issue) => issue.id)
        .filter((id) => (incomingCounts.get(id) ?? 0) === 0);

    const buildNode = (issueId: string, path = new Set<string>()): IssueTreeNode => {
        const issue = issuesById.get(issueId);
        if (!issue) {
            return {children: []};
        }

        if (path.has(issueId)) {
            return {issue, children: []};
        }

        const nextPath = new Set(path);
        nextPath.add(issueId);

        const childIds = [...(childrenById.get(issueId) ?? new Set<string>())].sort((a, b) => a.localeCompare(b));
        return {
            issue,
            children: childIds.map((childId) => buildNode(childId, nextPath))
        };
    };

    const rootChildren = rootIds.map((issueId) => buildNode(issueId));
    const attachedIds = new Set<string>();
    const markAttached = (node: IssueTreeNode) => {
        if (node.issue) {
            attachedIds.add(node.issue.id);
        }
        node.children.forEach(markAttached);
    };
    rootChildren.forEach(markAttached);

    // Cycles have no zero-incoming node, so attach any remaining issues directly to the empty root.
    for (const issue of sortedIssues) {
        if (!attachedIds.has(issue.id)) {
            rootChildren.push(buildNode(issue.id));
        }
    }

    return {
        children: rootChildren
    };
}
