import {renderMermaidASCII} from "beautiful-mermaid";
import type {EnrichedIssue} from "./issues.ts";
import type {IssueTreeNode} from "./tree.ts";
import type {ProjectMilestone} from "@linear/sdk";

function formatIssueJson(issue: EnrichedIssue) {
    const {id, title, milestone, relations} = issue;
    return {
        id,
        title,
        milestone: milestone ? {
            name: milestone?.name,
            status: milestone?.status,
            sortOrder: milestone?.sortOrder,
        } : undefined,
        relations: relations.map(({id, relationType, title}) => ({
            id, relationType, title
        }))
    };
}

function formatIssue(issue: EnrichedIssue): string {
    const baseLabel = issue.milestone
        ? `${issue.id}: ${issue.title} (${issue.milestone.name} / ${issue.milestone.status})`
        : `${issue.id}: ${issue.title}`;

    if (issue.original.completedAt === undefined) {
        // done
        return `${baseLabel} [X]`;
    }

    return baseLabel;
}


type RenderedIssueTreeNodeJson = {
    issue?: ReturnType<typeof formatIssueJson>,
    children: RenderedIssueTreeNodeJson[]
}

type MermaidNode = {
    id: string,
    label: string,
    milestoneId?: string,
    milestoneLabel?: string
}

type MermaidMilestone = {
    id: string,
    label: string,
    sortOrder?: number,
    nodeIds: string[]
}

export function renderEnrichedIssue(issue: EnrichedIssue) {
    const {relations} = issue;
    console.log(formatIssue(issue))
    relations.forEach(({id, title, relationType}) => {
        console.log(`└─ [${relationType}] ${id}: ${title}`)
    })
    console.log()
}

export function renderEnrichedIssueJson(issue: EnrichedIssue) {
    console.log(formatIssueJson(issue))
}

export function renderIssueTree(tree: IssueTreeNode) {
    const renderNode = (node: IssueTreeNode, prefix: string, isLast: boolean) => {
        if (!node.issue) {
            node.children.forEach((child, index) => {
                renderNode(child, "", index === node.children.length - 1);
            });
            return;
        }

        const branch = isLast ? "└─ " : "├─ ";
        console.log(`${prefix}${branch}${formatIssue(node.issue)}`);

        const childPrefix = `${prefix}${isLast ? "   " : "│  "}`;
        node.children.forEach((child, index) => {
            renderNode(child, childPrefix, index === node.children.length - 1);
        });
    };

    renderNode(tree, "", true);
}

export function renderIssueTreeJson(tree: IssueTreeNode) {
    const formatNode = (node: IssueTreeNode): RenderedIssueTreeNodeJson => ({
        issue: node.issue ? formatIssueJson(node.issue) : undefined,
        children: node.children.map(formatNode)
    });

    console.log(JSON.stringify(formatNode(tree), null, 2));
}

function formatIssueTreeMermaid(
    tree: IssueTreeNode,
    formatLabel: (issue: EnrichedIssue) => string,
    formatMilestoneLabel: (milestone: EnrichedIssue) => string | undefined
): string {
    const rootId = "root";
    const lines = ["flowchart LR"];
    const nodesById = new Map<string, MermaidNode>();
    const milestonesById = new Map<string, MermaidMilestone>();
    const nonMilestoneNodeIds: string[] = [];
    const edgeKeys = new Set<string>();
    const edgeLines: string[] = [];

    const visit = (node: IssueTreeNode, parentMermaidId = rootId) => {
        if (!node.issue) {
            node.children.forEach((child) => visit(child, rootId));
            return;
        }

        const nodeId = `issue_${toMermaidId(node.issue.id)}`;
        if (!nodesById.has(nodeId)) {
            const milestoneId = node.issue.milestone ? `milestone_${toMermaidId(node.issue.milestone.id)}` : undefined;
            const milestoneLabel = formatMilestoneLabel(node.issue);
            nodesById.set(nodeId, {
                id: nodeId,
                label: formatLabel(node.issue),
                milestoneId,
                milestoneLabel
            });

            if (milestoneId && milestoneLabel) {
                const milestone = milestonesById.get(milestoneId) ?? {
                    id: milestoneId,
                    label: milestoneLabel,
                    sortOrder: node.issue.milestone?.sortOrder,
                    nodeIds: []
                };
                milestone.nodeIds.push(nodeId);
                milestonesById.set(milestoneId, milestone);
            } else {
                nonMilestoneNodeIds.push(nodeId);
            }
        }

        const edgeKey = `${parentMermaidId}->${nodeId}`;
        if (!edgeKeys.has(edgeKey)) {
            edgeKeys.add(edgeKey);
            if (parentMermaidId !== rootId) {
                edgeLines.push(`    ${parentMermaidId} --> ${nodeId}`);
            }
        }

        node.children.forEach((child) => visit(child, nodeId));
    };

    visit(tree);

    const sortedMilestones = [...milestonesById.values()].sort((a, b) => {
        const left = a.sortOrder ?? Number.MAX_SAFE_INTEGER;
        const right = b.sortOrder ?? Number.MAX_SAFE_INTEGER;
        if (left !== right) {
            return left - right;
        }

        return a.label.localeCompare(b.label);
    });

    for (const [index, milestone] of sortedMilestones.entries()) {
        const milestoneNumber = index + 1;
        const milestoneTitle = `${milestoneNumber}. ${milestone.label}`;
        lines.push(`    subgraph ${milestone.id}["${milestoneTitle}"]`);
        for (const nodeId of milestone.nodeIds) {
            const node = nodesById.get(nodeId);
            if (node) {
                lines.push(`        ${node.id}["${node.label}"]`);
            }
        }
        lines.push("    end");
    }

    for (const nodeId of nonMilestoneNodeIds) {
        const node = nodesById.get(nodeId);
        if (node) {
            lines.push(`    ${node.id}["${node.label}"]`);
        }
    }

    lines.push(...edgeLines);
    return lines.join("\n");
}
function formatAsciiLabel(issue: EnrichedIssue) {
    if (issue.original.completedAt !== undefined) {
        return `${issue.id} [X]`
    }
    return issue.id
}

export function renderIssueTreeAscii(tree: IssueTreeNode) {
    const mermaidOutput = formatIssueTreeMermaid(
        tree,
        formatAsciiLabel,
        formatMilestoneMermaidLabel,
    )
    process.stdout.write(`${renderMermaidASCII(mermaidOutput, {useAscii: true})}\n`);
}

function formatIssueMermaidLabel(issue: EnrichedIssue): string {
    const baseLabel = `${issue.id}: ${issue.title}`;
    if (issue.original.completedAt === undefined) {
        return `<i>${baseLabel}</i>`.replaceAll('"', '\\"');
    }

    return baseLabel.replaceAll('"', '\\"');
}

function formatMilestoneMermaidLabel(issue: EnrichedIssue): string | undefined {
    if (!issue.milestone) {
        return undefined;
    }

    return `${issue.milestone.name} (${issue.milestone.status})`.replaceAll('"', '\\"');
}

function toMermaidId(value: string): string {
    return value.replaceAll(/[^a-zA-Z0-9_]/g, "_");
}

export function renderIssueTreeMermaid(tree: IssueTreeNode) {
    console.log(formatIssueTreeMermaid(tree, formatIssueMermaidLabel, formatMilestoneMermaidLabel));
}
