import {Command} from "commander";
import {LinearAdapter} from "../utils/linear.ts";
import {getEnrichedIssuesForProjectUrl} from "../utils/issues.ts";
import {renderIssueTree, renderIssueTreeAscii, renderIssueTreeJson, renderIssueTreeMermaid} from "../utils/render.ts";
import {buildIssueTree} from "../utils/tree.ts";

const SUPPORTED_OUTPUTS = ["text", "mermaid", "ascii"];

export function loadCommand(prog: Command, linear: LinearAdapter) {
    prog.command("graph")
        .description("Print the graph between issues in a project")
        .argument("project-url", "URL of a linear project")
        .option("-D, --skip-done", "Skip issues that are done")
        .option("-M, --skip-done-milestone", "Skip milestones that are marked as done")
        .option("-o, --output-as <type>", `The output type of the graph. Ignored if used with --json. Options: ${SUPPORTED_OUTPUTS}`, "text")
        .action(async (projectUrl, { outputAs, skipDone, skipDoneMilestone }) => {
            const { json } = prog.opts()
            if (outputAs !== false && !SUPPORTED_OUTPUTS.includes(outputAs)) {
                prog.error(`--output-as must be one of the supported outputs: ${SUPPORTED_OUTPUTS}`)
            }

            const issues = await getEnrichedIssuesForProjectUrl(linear, projectUrl)

            let filteredIssues = issues;
            if (skipDone) {
                filteredIssues = filteredIssues.filter((issue) => issue.original.completedAt === undefined)
            }
            if (skipDoneMilestone) {
                filteredIssues = filteredIssues.filter(({milestone}) => milestone === undefined || milestone.status !== "done")
            }

            const tree = buildIssueTree(filteredIssues);
            if (json) {
                renderIssueTreeJson(tree)
                return
            }
            switch (outputAs) {
                case "ascii":
                    renderIssueTreeAscii(tree);
                    break;
                case "mermaid":
                    renderIssueTreeMermaid(tree);
                    break;
                case "text":
                default:
                    renderIssueTree(tree)
                    break;
            }
        });
}
