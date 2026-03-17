import {Command} from "commander";
import {LinearAdapter} from "../utils/linear.ts";
import {getEnrichedIssuesForProjectUrl} from "../utils/issues.ts";
import {renderEnrichedIssue, renderEnrichedIssueJson} from "../utils/render.ts";

export function loadCommand(prog: Command, linear: LinearAdapter) {
    prog.command("list")
        .description("Show the relations between issues")
        .argument("project-url", "URL of a linear project")
        .action(async (projectUrl) => {
            const options = prog.opts();
            const issues = await getEnrichedIssuesForProjectUrl(linear, projectUrl)

            issues
                .sort((a, b) => a.id.localeCompare(b.id))
                .forEach(issue => {
                if (options.json) {
                    renderEnrichedIssueJson(issue)
                } else {
                    renderEnrichedIssue(issue)
                }
            })
        })
}